"use server";

export type ConnectionStatus = "unchecked" | "healthy" | "unavailable";

export async function checkBackend(): Promise<ConnectionStatus> {
  const backendUrl = process.env.BACKEND_URL || "http://127.0.0.1:8080";

  try {
    const response = await fetch(new URL("/actuator/health", backendUrl), {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) {
      return "unavailable";
    }

    const health: { status?: string } = await response.json();
    return health.status === "UP" ? "healthy" : "unavailable";
  } catch {
    return "unavailable";
  }
}
