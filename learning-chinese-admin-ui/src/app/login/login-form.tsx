"use client";

import { Alert, Button, Form, Input } from "antd";
import { useState } from "react";
import { adminUnavailableMessage, submitAdminAuth } from "../../lib/auth-client";

type Credentials = { username: string; password: string };

export function LoginForm() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function signIn({ username, password }: Credentials) {
    setPending(true);
    setError("");
    try {
      const response = await submitAdminAuth("login", new URLSearchParams({ username: username.trim(), password }));
      if (response.ok) {
        window.location.replace("/");
        return;
      }
      setError(response.status === 401 ? "Tên đăng nhập hoặc mật khẩu không đúng." : adminUnavailableMessage);
    } catch {
      setError(adminUnavailableMessage);
    }
    setPending(false);
  }

  return (
    <Form<Credentials> layout="vertical" size="large" onFinish={signIn} requiredMark={false} disabled={pending}>
      <Form.Item name="username" label="Tên đăng nhập" rules={[
        { required: true, max: 254, transform: (value?: string) => value?.trim(), message: "Nhập tên đăng nhập quản trị hợp lệ." },
      ]}>
        <Input autoComplete="username" autoCapitalize="none" spellCheck={false} />
      </Form.Item>
      <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, message: "Nhập mật khẩu." }]}>
        <Input.Password autoComplete="current-password" />
      </Form.Item>
      {error && <Alert className="mb-4" title={error} type="error" showIcon />}
      <Button type="primary" htmlType="submit" block loading={pending}>Đăng nhập</Button>
    </Form>
  );
}
