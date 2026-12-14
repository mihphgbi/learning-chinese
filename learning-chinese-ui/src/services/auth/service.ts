import { AUTH_REQUEST_TIMEOUT_MS } from "@/constants/auth";
import { jsonPost, request } from "../http/client";
import { UnauthorizedError } from "./errors";
import { endSession, startSession } from "./session";
import type { Credentials, Registration, UserTokens } from "./types";

async function postUser(path: string, body: object) {
  const response = await request(path, {
    ...jsonPost(body),
    signal: AbortSignal.timeout(AUTH_REQUEST_TIMEOUT_MS),
  });
  const error = await UnauthorizedError.fromResponse(response);
  if (error) throw error;
  return response;
}

async function readTokens(response: Response): Promise<UserTokens> {
  const { accessToken, refreshToken, profile } = await response.json();
  const userId = profile?.id;
  if ([accessToken, refreshToken, userId].some((value) => typeof value !== "string" || !value)) {
    throw new Error("Invalid token response");
  }
  return { accessToken, refreshToken, userId };
}

export function registerLearner(payload: Registration) {
  return postUser("/api/users/register", payload);
}

export function signInLearner(credentials: Credentials) {
  return startSession(async () => {
    const response = await postUser("/api/users/login", credentials);
    return { response, tokens: response.ok ? await readTokens(response.clone()) : null };
  });
}

export async function renewLearnerToken(refreshToken: string) {
  const response = await postUser("/api/users/refresh", { refreshToken });
  if (!response.ok) throw new Error("Could not refresh the learner access token");
  return readTokens(response);
}

export function signOutLearner() {
  return endSession((refreshToken) => postUser("/api/users/logout", { refreshToken }));
}
