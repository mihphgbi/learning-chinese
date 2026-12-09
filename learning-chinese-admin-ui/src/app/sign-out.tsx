"use client";

import { Alert, Button } from "antd";
import { useState } from "react";
import { adminUnavailableMessage, submitAdminAuth } from "../lib/auth-client";

export function SignOut() {
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);

  async function signOut() {
    setError(false);
    setPending(true);
    try {
      const response = await submitAdminAuth("logout");
      if (response.ok) {
        window.location.replace("/login");
        return;
      }
    } catch {
      // A failed request keeps the current session available for a retry.
    }
    setError(true);
    setPending(false);
  }

  return (
    <div className="grid justify-items-start gap-3">
      {error && <Alert title={adminUnavailableMessage} type="error" showIcon />}
      <Button onClick={signOut} loading={pending}>Đăng xuất</Button>
    </div>
  );
}
