"use client";

import { Alert, Button, Form, Input } from "antd";
import { useState } from "react";
import { adminUnavailableMessage, submitAdminAuth } from "../../lib/auth-client";

type Credentials = { email: string; password: string };

export function LoginForm() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function signIn({ email, password }: Credentials) {
    setPending(true);
    setError("");
    try {
      const response = await submitAdminAuth("login", new URLSearchParams({ email: email.trim(), password }));
      if (response.ok) {
        window.location.replace("/");
        return;
      }
      setError(response.status === 401 ? "Email hoặc mật khẩu không đúng." : adminUnavailableMessage);
    } catch {
      setError(adminUnavailableMessage);
    }
    setPending(false);
  }

  return (
    <Form<Credentials> layout="vertical" size="large" onFinish={signIn} requiredMark={false} disabled={pending}>
      <Form.Item name="email" label="Email" rules={[
        { required: true, message: "Nhập email quản trị." },
        { type: "email", max: 254, transform: (value?: string) => value?.trim(), message: "Nhập địa chỉ email hợp lệ." },
      ]}>
        <Input type="email" autoComplete="username" />
      </Form.Item>
      <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, message: "Nhập mật khẩu." }]}>
        <Input.Password autoComplete="current-password" />
      </Form.Item>
      {error && <Alert className="mb-4" title={error} type="error" showIcon />}
      <Button type="primary" htmlType="submit" block loading={pending}>Đăng nhập</Button>
    </Form>
  );
}
