const authPath = "/api/admin/auth";

export const adminUnavailableMessage = "Không thể kết nối dịch vụ quản trị. Vui lòng thử lại.";

export async function submitAdminAuth(action: "login" | "logout", body?: URLSearchParams) {
  const csrf = await fetch(`${authPath}/csrf`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!csrf.ok) throw new Error("CSRF token unavailable");

  const { token, headerName } = await csrf.json();
  return fetch(`${authPath}/${action}`, {
    method: "POST",
    headers: { [headerName]: token },
    body,
    signal: AbortSignal.timeout(8000),
  });
}
