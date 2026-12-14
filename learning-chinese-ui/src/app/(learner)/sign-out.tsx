"use client";

import { LogoutOutlined } from "@ant-design/icons";
import { useState } from "react";
import { IconButton } from "@/components/common/button/icon-button";
import { IconTextButton } from "@/components/common/button/icon-text-button";
import { useToast } from "@/hooks/use-toast";
import { signOutLearner } from "@/services/auth/service";

export function SignOut() {
  const showToast = useToast();
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    try {
      const signedOut = await signOutLearner().catch(() => false);
      if (!signedOut) {
        showToast({ type: "error", title: "Chưa đăng xuất được. Vui lòng thử lại.", key: "learner-sign-out" });
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <IconButton
        aria-label="Đăng xuất"
        icon={<LogoutOutlined />}
        variant="text"
        className="size-10! text-app-muted! lg:hidden!"
        onClick={signOut}
        loading={pending}
        disabled={pending}
      />
      <IconTextButton
        label="Đăng xuất"
        icon={<LogoutOutlined />}
        variant="text"
        className="hidden! min-h-11 w-full justify-start! text-caption! text-app-muted! lg:inline-flex!"
        onClick={signOut}
        loading={pending}
        disabled={pending}
      />
    </>
  );
}
