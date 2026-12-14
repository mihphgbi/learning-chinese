export function jsonPost(body: object): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export function request(url: string, init: RequestInit = {}, accessToken?: string) {
  const headers = new Headers(init.headers);
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  return fetch(url, {
    ...init,
    headers,
    cache: "no-store",
    mode: "same-origin",
    redirect: "error",
    credentials: "omit",
  });
}
