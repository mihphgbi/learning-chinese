import { cookies } from "next/headers";

type AdminProfile = { id: string; displayName: string; username: string };

type AdminSession =
  | { status: "authenticated"; profile: AdminProfile }
  | { status: "anonymous" }
  | { status: "unavailable" };

export async function fetchAdmin(path: string) {
  const session = (await cookies()).get("LC_ADMIN_SESSION");
  if (!session) return null;
  const backend = process.env.ADMIN_BACKEND_URL || "http://127.0.0.1:8081";
  return fetch(new URL(`/api/admin/${path}`, backend), {
    headers: { Cookie: `LC_ADMIN_SESSION=${encodeURIComponent(session.value)}` },
    cache: "no-store",
    signal: AbortSignal.timeout(4000),
  });
}

export async function getAdminSession(): Promise<AdminSession> {
  try {
    const response = await fetchAdmin("auth/me");
    if (!response || response.status === 401) return { status: "anonymous" };
    if (response.ok) return { status: "authenticated", profile: await response.json() };
  } catch {
    return { status: "unavailable" };
  }
  return { status: "unavailable" };
}
