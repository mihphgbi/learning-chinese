"use client";

import Apple from "@mui/icons-material/Apple";
import EmailOutlined from "@mui/icons-material/EmailOutlined";
import LockOutlined from "@mui/icons-material/LockOutlined";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import { Alert, Button, Divider, IconButton, InputAdornment, TextField, Typography, type TextFieldProps } from "@mui/material";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { postAuth } from "../../lib/auth";
import { useHydrated } from "./use-hydrated";

const providers = [
  {
    id: "google",
    name: "Google",
    icon: (
      <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 18 18">
        <path fill="#4285F4" d="M17.64 9.205c0-.638-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.258h2.909c1.702-1.567 2.683-3.874 2.683-6.614Z" />
        <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.957-2.181l-2.909-2.258c-.806.54-1.837.859-3.048.859-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A9 9 0 0 0 9 18Z" />
        <path fill="#FBBC05" d="M3.964 10.709a5.406 5.406 0 0 1 0-3.418V4.959H.957a9 9 0 0 0 0 8.082l3.007-2.332Z" />
        <path fill="#EA4335" d="M9 3.58c1.321 0 2.507.454 3.441 1.346l2.582-2.581C13.463.891 11.426 0 9 0A9 9 0 0 0 .957 4.959l3.007 2.332C4.672 5.164 6.656 3.58 9 3.58Z" />
      </svg>
    ),
  },
  {
    id: "facebook",
    name: "Facebook",
    icon: (
      <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="12" fill="#0866FF" />
        <path fill="#FFFFFF" d="M16.671 15.563l.532-3.49h-3.328V9.812c0-.955.465-1.887 1.956-1.887h1.513V4.952s-1.373-.236-2.686-.236c-2.741 0-4.533 1.671-4.533 4.697v2.66H7.078v3.49h3.047v8.291C10.736 23.95 11.362 24 12 24s1.264-.05 1.875-.146v-8.291h2.796Z" />
      </svg>
    ),
  },
  {
    id: "apple",
    name: "Apple",
    icon: <Apple aria-hidden="true" className="text-(--app-apple-logo)" />,
  },
] as const;

type Field = "displayName" | "email" | "password";
type FieldErrors = Partial<Record<Field, string>>;

function RegistrationField({ id, label, message, maxLength, ...props }: {
  id: string;
  label: string;
  message?: string;
  maxLength: number;
} & Pick<TextFieldProps, "name" | "type" | "autoComplete" | "disabled" | "onChange">) {
  const messageId = `${id}-message`;

  return (
    <div className="grid min-w-0 gap-0.5">
      <div className="grid grid-cols-[auto_1fr] items-baseline gap-x-2 text-caption">
        <label htmlFor={id} className="font-medium">{label}</label>
        <Typography component="span" variant="body2" color="error" id={messageId} aria-live="polite" className="text-end">
          {message}
        </Typography>
      </div>
      <TextField
        {...props}
        id={id}
        size="small"
        error={Boolean(message)}
        slotProps={{ htmlInput: { maxLength, "aria-required": true, "aria-describedby": message ? messageId : undefined } }}
      />
    </div>
  );
}

function validateField(field: Field, value: string, registering: boolean) {
  switch (field) {
    case "displayName":
      return !value.trim() ? "Nhập tên hiển thị." : undefined;
    case "email": {
      const email = value.trim();
      if (!email) return "Nhập email.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Nhập email hợp lệ.";
      return undefined;
    }
    case "password":
      if (!value.trim()) return "Nhập mật khẩu.";
      if (registering && value.length < 8) return "Mật khẩu cần ít nhất 8 ký tự.";
      return undefined;
  }
}

export function AuthForm({ mode, enabledProviders, oauthError = false }: {
  mode: "login" | "register";
  enabledProviders: string[];
  oauthError?: boolean;
}) {
  const registering = mode === "register";
  const heading = registering ? "Tạo tài khoản" : "Đăng nhập";
  const [error, setError] = useState(oauthError ? "Đăng nhập bằng tài khoản ngoài chưa thành công. Vui lòng thử lại." : "");
  const hydrated = useHydrated();
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const form = formRef.current;
    const container = form?.parentElement;
    const viewport = window.visualViewport;
    if (!registering || !form || !container || !viewport) return;

    let frame = 0;
    const updateViewport = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const inset = viewport.scale === 1 ? Math.max(0, window.innerHeight - viewport.height) : 0;
        container.style.paddingBottom = inset ? `${inset}px` : "";

        const activeInput = form.querySelector("input:focus");
        if (!inset || !activeInput) return;

        const input = activeInput.getBoundingClientRect();
        const submit = submitRef.current?.getBoundingClientRect();
        const top = viewport.offsetTop + 8;
        const bottom = viewport.offsetTop + viewport.height - 8;
        const lastEdge = submit && submit.bottom - input.top <= bottom - top ? submit.bottom : input.bottom;
        const scrollBy = input.top < top ? input.top - top : Math.max(0, lastEdge - bottom);
        if (scrollBy) window.scrollBy({ top: scrollBy, behavior: "instant" });
      });
    };

    viewport.addEventListener("resize", updateViewport);
    form.addEventListener("focusin", updateViewport);
    return () => {
      viewport.removeEventListener("resize", updateViewport);
      form.removeEventListener("focusin", updateViewport);
      cancelAnimationFrame(frame);
      container.style.paddingBottom = "";
    };
  }, [registering]);

  function revalidateRegistrationField(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const field = event.target.name as Field;
    if (!fieldErrors[field]) return;

    const message = validateField(field, event.target.value, true);
    if (message !== fieldErrors[field]) {
      setFieldErrors((current) => ({ ...current, [field]: message }));
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || pending) return;

    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const displayName = String(data.get("displayName") ?? "");
    const errors = {
      displayName: registering ? validateField("displayName", displayName, registering) : undefined,
      email: validateField("email", email, registering),
      password: validateField("password", password, registering),
    };
    setFieldErrors(errors);
    const firstInvalidField = Object.entries(errors).find(([, message]) => message)?.[0];
    if (firstInvalidField) {
      const input = event.currentTarget.elements.namedItem(firstInvalidField);
      if (input instanceof HTMLInputElement) input.focus();
      return;
    }

    setPending(true);
    setError("");
    try {
      const response = await postAuth(mode, registering ? { email, password, displayName } : { email, password });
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
    <div className="min-w-0">
      <div className="mb-3 space-y-0.5">
        <Typography id="auth-heading" variant="h1" className="text-section tracking-tight">{heading}</Typography>
        {!registering && <Typography variant="body2" color="text.secondary">Chào mừng bạn quay lại học tiếng Trung.</Typography>}
      </div>
      {!registering && error && <Alert className="mb-3" severity="error">{error}</Alert>}
      <form ref={formRef} method="post" noValidate onSubmit={submit} className="grid gap-2" aria-busy={!hydrated || pending}>
        {registering ? (
          <>
            <RegistrationField
              id="auth-display-name"
              name="displayName"
              label="Tên hiển thị"
              autoComplete="name"
              disabled={pending}
              onChange={revalidateRegistrationField}
              message={fieldErrors.displayName}
              maxLength={100}
            />
            <RegistrationField
              id="auth-email"
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
              disabled={pending}
              onChange={revalidateRegistrationField}
              message={fieldErrors.email}
              maxLength={254}
            />
            <RegistrationField
              id="auth-password"
              name="password"
              label="Mật khẩu"
              type="password"
              autoComplete="new-password"
              disabled={pending}
              onChange={revalidateRegistrationField}
              message={fieldErrors.password}
              maxLength={128}
            />
          </>
        ) : (
          <>
            <TextField
              id="auth-email"
              name="email"
              label="Email"
              type="email"
              size="small"
              autoComplete="email"
              disabled={pending}
              error={Boolean(fieldErrors.email)}
              helperText={fieldErrors.email}
              slotProps={{ htmlInput: { maxLength: 254, inputMode: "email", "aria-required": true }, input: { startAdornment: <InputAdornment position="start"><EmailOutlined fontSize="small" /></InputAdornment> } }}
            />
            <TextField
              id="auth-password"
              name="password"
              label="Mật khẩu"
              type={showPassword ? "text" : "password"}
              size="small"
              autoComplete="current-password"
              disabled={pending}
              error={Boolean(fieldErrors.password)}
              helperText={fieldErrors.password}
              slotProps={{
                htmlInput: { maxLength: 128, "aria-required": true },
                input: {
                  startAdornment: <InputAdornment position="start"><LockOutlined fontSize="small" /></InputAdornment>,
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        type="button"
                        size="small"
                        edge="end"
                        disabled={pending}
                        aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                        aria-controls="auth-password"
                        onClick={() => setShowPassword((visible) => !visible)}
                        onMouseDown={(event) => event.preventDefault()}
                      >
                        {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />
          </>
        )}
        <Button ref={submitRef} className="min-h-10 px-3 sm:min-h-9" variant="contained" type="submit" fullWidth disabled={!hydrated} loading={pending}>{heading}</Button>
      </form>
      {registering && error && <Alert className="mt-2" severity="error">{error}</Alert>}
      <Divider className="my-2 text-caption text-app-muted">Hoặc tiếp tục với</Divider>
      <div className="grid gap-1 @min-[16.5rem]:grid-cols-3">
        {providers.map(({ id, name, icon }) => {
          const enabled = enabledProviders.includes(id);
          return (
            <Button
              key={id}
              className="min-h-10 min-w-0 gap-1 px-1 text-caption sm:min-h-9"
              fullWidth
              variant="outlined"
              href={enabled ? `/api/auth/oauth2/${id}` : undefined}
              disabled={!enabled}
            >
              <span className="grid shrink-0 place-items-center [&>svg]:size-[1em]">{icon}</span>
              <span>{name}</span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
