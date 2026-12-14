"use client";

import { ArrowRightOutlined, ExclamationCircleOutlined, EyeInvisibleOutlined, EyeOutlined, LockOutlined, MailOutlined, UserOutlined } from "@ant-design/icons";
import { Alert, type AlertProps } from "antd";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { AUTH_FIELD_LIMITS, AuthErrorCode, REGISTRATION_SIGN_IN_ERROR } from "@/constants/auth";
import { HttpStatus } from "@/constants/http-status";
import type { AuthField, AuthFieldErrors } from "@/services/auth/types";
import { useLearnerSigningIn } from "@/hooks/use-learner-session";
import { UnauthorizedError } from "@/services/auth/errors";
import { registerLearner, signInLearner } from "@/services/auth/service";
import { IconButton } from "../button/icon-button";
import { IconTextButton } from "../button/icon-text-button";
import { TextInput, type TextInputProps } from "../input/text-input";
import { useHydrated } from "@/hooks/use-hydrated";

const authAlertStyles: AlertProps["styles"] = {
  root: {
    alignItems: "flex-start",
    padding: "6px 16px",
    borderRadius: "var(--app-control-radius)",
    background: "var(--app-error-surface)",
    borderColor: "var(--app-error-border)",
    color: "var(--app-error-text)",
    fontSize: "var(--app-type-caption)",
    lineHeight: "var(--app-type-caption-leading)",
  },
  icon: { color: "var(--app-error)", fontSize: 22, marginInlineEnd: 12, paddingBlock: 7, opacity: 0.9 },
  title: { display: "block", color: "inherit", paddingBlock: 8 },
};

function AuthErrorAlert({ message, className }: { message: string; className: string }) {
  return (
    <Alert
      className={className}
      type="error"
      variant="outlined"
      showIcon
      icon={<ExclamationCircleOutlined />}
      title={message}
      styles={authAlertStyles}
    />
  );
}

function AuthInputField({ id, label, message, inlineMessage, ...props }: {
  id: string;
  label: string;
  message?: string;
  inlineMessage?: boolean;
} & Omit<TextInputProps, "id">) {
  const messageId = `${id}-message`;
  const inputProps: TextInputProps = {
    ...props,
    id,
    size: "large",
    className: "min-h-11 rounded-xl! bg-app-canvas/45! px-3! py-0!",
    status: message ? "error" : undefined,
    "aria-required": true,
    "aria-invalid": message ? true : undefined,
    "aria-describedby": message ? messageId : undefined,
  };
  const fieldMessage = (
    <span id={messageId} aria-live="polite" className={`text-caption text-app-error${inlineMessage ? " text-end" : ""}`}>
      {message}
    </span>
  );

  return (
    <div className="grid min-w-0 sm:gap-0.5">
      <div className={inlineMessage ? "grid grid-cols-[auto_1fr] items-baseline gap-x-2 text-caption" : "text-caption"}>
        <label htmlFor={id} className="font-semibold">{label}</label>
        {inlineMessage && fieldMessage}
      </div>
      <TextInput {...inputProps} />
      {!inlineMessage && message && fieldMessage}
    </div>
  );
}

function validateField(field: AuthField, value: string, registering: boolean) {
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
      if (registering && value.length < AUTH_FIELD_LIMITS.password.min) {
        return `Mật khẩu cần ít nhất ${AUTH_FIELD_LIMITS.password.min} ký tự.`;
      }
      return undefined;
  }
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const registering = mode === "register";
  const heading = registering ? "Tạo tài khoản" : "Đăng nhập";
  const [error, setError] = useState("");
  const hydrated = useHydrated();
  const signingIn = useLearnerSigningIn();
  const [submittingRegistration, setSubmittingRegistration] = useState(false);
  const pending = submittingRegistration || signingIn;
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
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

  function revalidateRegistrationField(event: ChangeEvent<HTMLInputElement>) {
    const field = event.target.name as AuthField;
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

    setError("");
    if (registering) setSubmittingRegistration(true);
    let accountCreated = false;
    try {
      const registration = registering ? await registerLearner({ email, password, displayName }) : null;
      accountCreated = registration?.ok === true;
      const response = registration && !accountCreated
        ? registration
        : await signInLearner({ email, password });
      if (response?.ok) return;

      if (accountCreated) {
        setError(REGISTRATION_SIGN_IN_ERROR);
      } else if (!response) {
        return;
      } else if (registering && response.status === HttpStatus.CONFLICT) {
        setError("Email này đã được đăng ký.");
      } else if (response.status === HttpStatus.BAD_REQUEST) {
        setError("Vui lòng kiểm tra thông tin đã nhập.");
      } else {
        setError("Yêu cầu chưa hoàn tất. Vui lòng thử lại.");
      }
    } catch (error) {
      if (accountCreated) {
        setError(REGISTRATION_SIGN_IN_ERROR);
      } else if (error instanceof UnauthorizedError && error.code === AuthErrorCode.INVALID_CREDENTIALS) {
        setError("Email hoặc mật khẩu chưa đúng.");
      } else {
        setError("Không kết nối được với máy chủ. Vui lòng thử lại.");
      }
    } finally {
      if (registering) setSubmittingRegistration(false);
    }
  }

  return (
    <div className="min-w-0">
      <div className="mb-4 grid gap-1 sm:mb-7 sm:gap-2">
        <h1 id="auth-heading" className="text-title font-bold tracking-tight lg:text-display">{heading}</h1>
        <p className="text-caption text-app-muted sm:text-body">
          {registering ? "Chọn trình độ HSK sau khi đăng ký." : "Tiếp tục lộ trình học tiếng Trung của bạn."}
        </p>
      </div>
      {!registering && error && <AuthErrorAlert className="mb-3" message={error} />}
      <form ref={formRef} method="post" noValidate onSubmit={submit} className="grid gap-2 sm:gap-4" aria-busy={!hydrated || pending}>
        {registering && (
          <AuthInputField
            id="auth-display-name"
            name="displayName"
            label="Tên hiển thị"
            prefix={<UserOutlined aria-hidden="true" className="mr-1 text-app-muted" />}
            autoComplete="name"
            disabled={pending}
            onChange={revalidateRegistrationField}
            message={fieldErrors.displayName}
            maxLength={AUTH_FIELD_LIMITS.displayName.max}
            inlineMessage
          />
        )}
        <AuthInputField
          id="auth-email"
          name="email"
          label="Email"
          prefix={<MailOutlined aria-hidden="true" className="mr-1 text-app-muted" />}
          type="email"
          inputMode="email"
          autoComplete="email"
          disabled={pending}
          onChange={registering ? revalidateRegistrationField : undefined}
          message={fieldErrors.email}
          maxLength={AUTH_FIELD_LIMITS.email.max}
          inlineMessage={registering}
        />
        <AuthInputField
          id="auth-password"
          name="password"
          label="Mật khẩu"
          type={showPassword ? "text" : "password"}
          prefix={<LockOutlined aria-hidden="true" className="mr-1 text-app-muted" />}
          suffix={(
            <IconButton
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              aria-controls="auth-password"
              icon={showPassword ? <EyeInvisibleOutlined /> : <EyeOutlined />}
              shape="default"
              variant="text"
              className="-mr-2 size-10! text-app-muted!"
              disabled={pending}
              onClick={() => setShowPassword((visible) => !visible)}
              onMouseDown={(event) => event.preventDefault()}
            />
          )}
          autoComplete={registering ? "new-password" : "current-password"}
          disabled={pending}
          onChange={registering ? revalidateRegistrationField : undefined}
          message={fieldErrors.password}
          maxLength={AUTH_FIELD_LIMITS.password.max}
          inlineMessage={registering}
        />
        <IconTextButton
          label={heading}
          icon={<ArrowRightOutlined />}
          iconPlacement="end"
          ref={submitRef}
          size="large"
          className="min-h-11 rounded-xl! font-semibold! sm:mt-1"
          variant="primary"
          buttonType="submit"
          fullWidth
          disabled={!hydrated || pending}
          loading={pending}
        />
      </form>
      {registering && error && <AuthErrorAlert className="mt-2" message={error} />}
    </div>
  );
}
