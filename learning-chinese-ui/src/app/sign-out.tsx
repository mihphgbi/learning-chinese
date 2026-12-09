"use client";

import LogoutRounded from "@mui/icons-material/LogoutRounded";
import { Alert, Button } from "@mui/material";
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
    <div className="grid max-w-full justify-items-start gap-2 sm:max-w-xs sm:justify-items-end">
      <Button variant="outlined" className="min-h-10 px-3 sm:min-h-8" startIcon={<LogoutRounded />} onClick={signOut} loading={pending}>Đăng xuất</Button>
      {error && <Alert severity="error">Chưa đăng xuất được. Vui lòng thử lại.</Alert>}
    </div>
  );
}
