import { AuthErrorCode, LEARNER_SESSION_KEY } from "@/constants/auth";
import { UnauthorizedError } from "./errors";
import type { UserTokens } from "./types";

type Session = { refreshToken: string; login: symbol } | ActiveSession;
type ActiveSession = UserTokens & { login: symbol };
type RenewSession = (refreshToken: string) => Promise<UserTokens>;

let session: Session | null | undefined;
let signingIn = false;
let pendingRefresh: Promise<ActiveSession | null> | undefined;
let sessionQueue = Promise.resolve();
const listeners = new Set<() => void>();

export function subscribeToLearner(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const hasLearnerSession = () => session === undefined ? undefined : session !== null;
export const getLearnerSigningIn = () => signingIn;

function notifyListeners() {
  for (const listener of listeners) listener();
}

function setSessionState(value: Session | null) {
  session = value;
  notifyListeners();
}

function saveSession(value: UserTokens | null, login = Symbol()) {
  if (!value) {
    sessionStorage.removeItem(LEARNER_SESSION_KEY);
    setSessionState(null);
    return null;
  }
  sessionStorage.setItem(LEARNER_SESSION_KEY, JSON.stringify({ refreshToken: value.refreshToken }));
  const active = { ...value, login };
  setSessionState(active);
  return active;
}

function readSavedRefreshToken(): string | null {
  const data = sessionStorage.getItem(LEARNER_SESSION_KEY);
  if (!data) return null;
  try {
    const { refreshToken } = JSON.parse(data);
    if (typeof refreshToken === "string" && refreshToken) return refreshToken;
  } catch {
    // Discard an unreadable session.
  }
  sessionStorage.removeItem(LEARNER_SESSION_KEY);
  return null;
}

export function loadLearnerSession() {
  if (session !== undefined) return;
  const refreshToken = readSavedRefreshToken();
  setSessionState(refreshToken ? { refreshToken, login: Symbol() } : null);
}

function withSessionLock<T>(callback: () => Promise<T>): Promise<T> {
  const result = sessionQueue.then(callback);
  sessionQueue = result.then(() => undefined, () => undefined);
  return result;
}

export async function startSession(
  signIn: () => Promise<{ response: Response; tokens: UserTokens | null }>,
) {
  if (signingIn) return null;
  signingIn = true;
  notifyListeners();
  try {
    return await withSessionLock(async () => {
      const result = await signIn();
      if (result.tokens) saveSession(result.tokens);
      return result.response;
    });
  } finally {
    signingIn = false;
    notifyListeners();
  }
}

export function endSession(signOut: (token: string) => Promise<Response>) {
  return withSessionLock(async () => {
    if (session && !(await signOut(session.refreshToken)).ok) return false;
    saveSession(null);
    return true;
  });
}

function refreshSession(expected: Session, renew: RenewSession): Promise<ActiveSession | null> {
  if (session !== expected) return Promise.resolve(currentAccessSession(expected.login));
  if (pendingRefresh) return pendingRefresh;

  pendingRefresh = withSessionLock(async () => {
    if (session !== expected) return currentAccessSession(expected.login);
    try {
      const next = await renew(expected.refreshToken);
      if (session !== expected) return currentAccessSession(expected.login);
      if ("userId" in expected && next.userId !== expected.userId) throw new UnauthorizedError();
      return saveSession(next, expected.login);
    } catch (error) {
      if (error instanceof UnauthorizedError && session === expected) saveSession(null);
      throw error;
    }
  }).finally(() => { pendingRefresh = undefined; });
  return pendingRefresh;
}

function currentAccessSession(login: symbol): ActiveSession | null {
  return session?.login === login && "accessToken" in session ? session : null;
}

export async function withLearnerAccess(
  send: (token: string) => Promise<Response>,
  renew: RenewSession,
  signal?: AbortSignal | null,
) {
  const original = session;
  if (!original) throw new UnauthorizedError();
  signal?.throwIfAborted();

  let active = "accessToken" in original ? original : await refreshSession(original, renew);
  if (!active || active !== session || active.login !== original.login) throw new UnauthorizedError();
  signal?.throwIfAborted();
  let response = await send(active.accessToken);
  let error = await UnauthorizedError.fromResponse(response);
  if (error?.code === AuthErrorCode.ACCESS_TOKEN_EXPIRED) {
    signal?.throwIfAborted();
    active = await refreshSession(active, renew);
    if (!active || active !== session || active.login !== original.login) throw error;
    signal?.throwIfAborted();
    response = await send(active.accessToken);
    error = await UnauthorizedError.fromResponse(response);
  }
  if (error) {
    if (active === session) saveSession(null);
    throw error;
  }
  return response;
}
