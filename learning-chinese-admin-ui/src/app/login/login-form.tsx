"use client";

import { Alert, Form } from "antd";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { TextButton } from "../../components/common/button/text-button";
import { TextInput } from "../../components/common/input/text-input";
import { adminUnavailableMessage } from "../../constants/backend";
import type { AdminCredentials } from "../../services/auth/types";
import { useAdminToken } from "../../hooks/use-admin-token";
import { signInAdmin } from "../../services/auth/service";

export function LoginForm() {
  const router = useRouter();
  const token = useAdminToken();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (token) router.replace("/");
  }, [router, token]);

  async function signIn({ username, password }: AdminCredentials) {
    setPending(true);
    setError("");
    try {
      const response = await signInAdmin({ username, password });
      if (response.ok) return;
      setError(response.status === 401 ? "Tên đăng nhập hoặc mật khẩu không đúng." : adminUnavailableMessage);
    } catch {
      setError(adminUnavailableMessage);
    }
    setPending(false);
  }

  if (token) return null;
  return (
    <Form<AdminCredentials> layout="vertical" size="large" onFinish={signIn} requiredMark={false} disabled={pending}>
      <Form.Item name="username" label="Tên đăng nhập" rules={[
        { required: true, max: 254, transform: (value?: string) => value?.trim(), message: "Nhập tên đăng nhập quản trị hợp lệ." },
      ]}>
        <TextInput autoComplete="username" autoCapitalize="none" spellCheck={false} />
      </Form.Item>
      <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, message: "Nhập mật khẩu." }]}>
        <TextInput type="password" autoComplete="current-password" showPasswordToggle />
      </Form.Item>
      {error && <Alert className="mb-4" title={error} type="error" showIcon />}
      <TextButton label="Đăng nhập" variant="primary" buttonType="submit" fullWidth loading={pending} />
    </Form>
  );
}
