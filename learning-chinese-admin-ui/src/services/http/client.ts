import { ADMIN_REQUEST_TIMEOUT_MS } from "../../constants/backend";
import { getAdminToken, setAdminToken } from "../auth/session";
import type { AdminApiPath } from "./types";

export function request(path: AdminApiPath, init: RequestInit = {}, timeout = ADMIN_REQUEST_TIMEOUT_MS) {
  const signal = AbortSignal.timeout(timeout);
  return fetch(path, {
    ...init, cache: "no-store", credentials: "omit",
    signal: init.signal ? AbortSignal.any([init.signal, signal]) : signal,
  });
}

export async function requestAdmin(path: AdminApiPath, init: RequestInit = {}, timeout?: number) {
  const token = getAdminToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await request(path, { ...init, headers }, timeout);
  if (response.status === 401 && token === getAdminToken()) setAdminToken(null);
  return response;
}

export async function readAdminData<T>(path: AdminApiPath, signal: AbortSignal): Promise<T | null> {
  const response = await requestAdmin(path, { signal });
  return response.ok ? await response.json() : null;
}
