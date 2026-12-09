export async function postAuth(action: "login" | "register" | "logout" | "me/level", payload?: object) {
  const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store" });
  if (!csrfResponse.ok) {
    throw new Error("Không lấy được mã xác thực biểu mẫu.");
  }

  const csrf: { headerName: string; token: string } = await csrfResponse.json();
  return fetch(`/api/auth/${action}`, {
    method: "POST",
    headers: {
      [csrf.headerName]: csrf.token,
      ...(payload && { "Content-Type": "application/json" }),
    },
    body: payload && JSON.stringify(payload),
  });
}
