"use client";

import { Alert, Button, Card, Divider, Form, Input } from "antd";
import Link from "next/link";
import { useState } from "react";
import { postAuth } from "../../lib/auth";

const providers = [
  { id: "google", name: "Google" },
  { id: "facebook", name: "Facebook" },
  { id: "apple", name: "Apple" },
] as const;

type FormValues = { email: string; password: string; displayName?: string };

export function AuthForm({ mode, enabledProviders, oauthError = false }: {
  mode: "login" | "register";
  enabledProviders: string[];
  oauthError?: boolean;
}) {
  const registering = mode === "register";
  const heading = registering ? "Tạo tài khoản" : "Đăng nhập";
  const [error, setError] = useState(oauthError ? "Đăng nhập bằng tài khoản ngoài chưa thành công. Vui lòng thử lại." : "");
  const [pending, setPending] = useState(false);

  async function submit(values: FormValues) {
    setPending(true);
    setError("");
    try {
      const response = await postAuth(mode, { ...values, email: values.email.trim() });
      if (response.ok) {
        window.location.assign("/");
        return;
      }

      if (response.status === 409) {
        setError("Email này đã được đăng ký. Bạn có thể dùng email đó để đăng nhập.");
      } else if (response.status === 401) {
        setError("Email hoặc mật khẩu chưa đúng.");
      } else if (response.status === 400) {
        setError("Vui lòng kiểm tra thông tin đã nhập.");
      } else {
        setError("Yêu cầu chưa hoàn tất. Vui lòng thử lại.");
      }
    } catch {
      setError("Không kết nối được với máy chủ. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-lg shadow-sm">
      <div className="mb-6 space-y-2">
        <h1 className="text-title font-semibold tracking-tight">{heading}</h1>
        <p className="text-app-muted">
          {registering ? "Tạo tài khoản để bắt đầu học tiếng Trung." : "Đăng nhập để vào tài khoản học tiếng Trung của bạn."}
        </p>
      </div>
      {error && <Alert className="mb-5" type="error" showIcon title={error} />}
      <Form<FormValues> layout="vertical" requiredMark={false} onFinish={submit} disabled={pending} size="large">
        {registering && (
          <Form.Item name="displayName" label="Tên hiển thị" rules={[{ required: true, whitespace: true, message: "Nhập tên hiển thị." }]}>
            <Input autoComplete="name" maxLength={100} />
          </Form.Item>
        )}
        <Form.Item name="email" label="Email" rules={[
          { required: true, message: "Nhập email." },
          { type: "email", transform: (value: string) => value?.trim(), message: "Nhập email hợp lệ." },
        ]}>
          <Input autoComplete="email" inputMode="email" maxLength={254} />
        </Form.Item>
        <Form.Item name="password" label="Mật khẩu" rules={[
          { required: true, whitespace: true, message: "Nhập mật khẩu." },
          ...(registering ? [{ min: 8, message: "Mật khẩu cần ít nhất 8 ký tự." }] : []),
        ]}>
          <Input.Password autoComplete={registering ? "new-password" : "current-password"} maxLength={128} />
        </Form.Item>
        <Button type="primary" htmlType="submit" block loading={pending}>{heading}</Button>
      </Form>
      <Divider plain>Hoặc tiếp tục với</Divider>
      <div className="grid gap-2 sm:grid-cols-3">
        {providers.map(({ id, name }) => {
          const enabled = enabledProviders.includes(id);
          return <Button key={id} href={enabled ? `/api/auth/oauth2/${id}` : undefined} disabled={!enabled}>{name}</Button>;
        })}
      </div>
      {enabledProviders.length < providers.length && (
        <p className="mt-3 text-center text-caption text-app-muted">Các nút bị mờ cần được cấu hình để sử dụng.</p>
      )}
      <p className="mt-6 text-center text-caption text-app-muted">
        {registering ? "Đã có tài khoản? " : "Chưa có tài khoản? "}
        <Link className="font-semibold text-app-primary underline underline-offset-4" href={registering ? "/login" : "/register"}>
          {registering ? "Đăng nhập" : "Đăng ký"}
        </Link>
      </p>
    </Card>
  );
}
