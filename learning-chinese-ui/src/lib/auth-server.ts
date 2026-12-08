import { cookies } from "next/headers";

type Profile = { id: string; displayName: string };

async function readAuth<T>(path: "providers" | "me", cookie?: string): Promise<T | null> {
  const backendUrl = process.env.BACKEND_URL || "http://127.0.0.1:8080";
  try {
    const response = await fetch(new URL(`/api/auth/${path}`, backendUrl), {
      cache: "no-store",
      headers: cookie ? { Cookie: cookie } : undefined,
      signal: AbortSignal.timeout(4000),
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export async function getEnabledProviders() {
  return (await readAuth<string[]>("providers")) ?? [];
}

export async function getCurrentProfile() {
  const session = (await cookies()).get("LC_SESSION");
  return session ? readAuth<Profile>("me", `LC_SESSION=${session.value}`) : null;
}
