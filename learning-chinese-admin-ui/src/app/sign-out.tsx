"use client";

import { TextButton } from "../components/common/button/text-button";
import { useRouter } from "next/navigation";
import { setAdminToken } from "../services/auth/session";

export function SignOut() {
  const router = useRouter();
  function signOut() {
    setAdminToken(null);
    router.replace("/login");
  }

  return (
    <div className="grid justify-items-start gap-3">
      <TextButton label="Đăng xuất" onClick={signOut} />
    </div>
  );
}
