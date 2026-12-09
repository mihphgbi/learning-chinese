import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { UserLevel } from "./user-level";

type Profile = { id: string; displayName: string; level: UserLevel | null };

type CurrentProfile =
  | { status: "authenticated"; profile: Profile }
  | { status: "anonymous" }
  | { status: "unavailable" };

function fetchAuth(path: "providers" | "me" | "levels", cookie?: string) {
  const backendUrl = process.env.BACKEND_URL || "http://127.0.0.1:8080";
  return fetch(new URL(`/api/auth/${path}`, backendUrl), {
    cache: "no-store",
    headers: cookie ? { Cookie: cookie } : undefined,
    signal: AbortSignal.timeout(4000),
  });
}

export async function getUserLevels(): Promise<UserLevel[] | null> {
  const session = (await cookies()).get("LC_SESSION");
  if (!session) redirect("/login");

  const response = await fetchAuth("levels", `LC_SESSION=${session.value}`).catch(() => null);
  if (response?.status === 401) redirect("/login");
  return response?.ok ? await response.json() : null;
}

export async function getPracticeLevel(): Promise<UserLevel | null> {
  const session = await getCurrentProfile();
  if (session.status === "anonymous") redirect("/login");
  if (session.status === "unavailable") return null;
  if (!session.profile.level) redirect("/");
  return session.profile.level;
}

export async function getEnabledProviders(): Promise<string[]> {
  try {
    const response = await fetchAuth("providers");
    return response.ok ? await response.json() : [];
  } catch {
    return [];
  }
}

export async function getCurrentProfile(): Promise<CurrentProfile> {
  const session = (await cookies()).get("LC_SESSION");
  if (!session) return { status: "anonymous" };

  try {
    const response = await fetchAuth("me", `LC_SESSION=${session.value}`);
    if (response.status === 401) return { status: "anonymous" };
    if (response.ok) return { status: "authenticated", profile: await response.json() };
  } catch {
    return { status: "unavailable" };
  }

  return { status: "unavailable" };
}
