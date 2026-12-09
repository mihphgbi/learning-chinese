import { cookies } from "next/headers";

type AdminProfile = { id: string; displayName: string; email: string };

type AdminSession =
  | { status: "authenticated"; profile: AdminProfile }
  | { status: "anonymous" }
  | { status: "unavailable" };

export async function getAdminSession(): Promise<AdminSession> {
  const session = (await cookies()).get("LC_ADMIN_SESSION");
  if (!session) return { status: "anonymous" };

  try {
    const backend = process.env.ADMIN_BACKEND_URL || "http://127.0.0.1:8081";
    const response = await fetch(new URL("/api/admin/auth/me", backend), {
      headers: { Cookie: `LC_ADMIN_SESSION=${encodeURIComponent(session.value)}` },
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (response.status === 401) return { status: "anonymous" };
    if (response.ok) return { status: "authenticated", profile: await response.json() };
  } catch {
    return { status: "unavailable" };
  }
  return { status: "unavailable" };
}
