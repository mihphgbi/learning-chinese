const adminPath = "/api/admin";

export const adminUnavailableMessage = "Không thể kết nối dịch vụ quản trị. Vui lòng thử lại.";

export function submitAdminAuth(action: "login" | "logout", body?: URLSearchParams) {
  return postAdmin(`auth/${action}`, body);
}

export function postAdmin(path: string, body?: URLSearchParams | FormData, timeout = 8000) {
  return writeAdmin(path, { method: "POST", body }, timeout);
}

export function putAdminJson(path: string, body: object) {
  return writeAdmin(path, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }, 8000);
}

async function writeAdmin(path: string, init: RequestInit, timeout: number) {
  const csrf = await fetch(`${adminPath}/auth/csrf`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!csrf.ok) throw new Error("CSRF token unavailable");

  const { token, headerName } = await csrf.json();
  const headers = new Headers(init.headers);
  headers.set(headerName, token);
  return fetch(`${adminPath}/${path}`, {
    ...init,
    headers,
    signal: AbortSignal.timeout(timeout),
  });
}
