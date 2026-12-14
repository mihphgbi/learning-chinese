import { readAdminData, request } from "../http/client";
import { setAdminToken } from "./session";
import type { AdminCredentials, AdminProfile } from "./types";

export async function signInAdmin({ username, password }: AdminCredentials) {
  const response = await request("/api/admin/auth/login", {
    method: "POST",
    body: new URLSearchParams({ username: username.trim(), password }),
  });
  if (response.ok) {
    const { accessToken } = await response.json();
    if (typeof accessToken !== "string" || !accessToken) throw new Error("Missing access token");
    setAdminToken(accessToken);
  }
  return response;
}

export function getAdminProfile(signal: AbortSignal) {
  return readAdminData<AdminProfile>("/api/admin/auth/me", signal);
}
