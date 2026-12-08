"use client";

import { Alert, Button } from "antd";
import { useState } from "react";
import { postAuth } from "../lib/auth";

export function SignOut() {
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    setError(false);
    try {
      const response = await postAuth("logout");
      if (response.ok) {
        window.location.assign("/login");
        return;
      }
      setError(true);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid justify-items-start gap-3">
      <Button onClick={signOut} loading={pending}>Đăng xuất</Button>
      {error && <Alert type="error" showIcon title="Chưa đăng xuất được. Vui lòng thử lại." />}
    </div>
  );
}
