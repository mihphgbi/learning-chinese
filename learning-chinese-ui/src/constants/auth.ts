export const LEARNER_SESSION_KEY = "learning-chinese:learner-session";
export const AUTH_REQUEST_TIMEOUT_MS = 8_000;

export const AUTH_FIELD_LIMITS = {
  displayName: { max: 100 },
  email: { max: 254 },
  password: { min: 8, max: 128 },
} as const;

export const REGISTRATION_SIGN_IN_ERROR = "Tài khoản đã được tạo nhưng đăng nhập chưa thành công.";

export const AuthErrorCode = {
  AUTHENTICATION_REQUIRED: "AUTHENTICATION_REQUIRED",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  ACCESS_TOKEN_INVALID: "ACCESS_TOKEN_INVALID",
  ACCESS_TOKEN_EXPIRED: "ACCESS_TOKEN_EXPIRED",
  REFRESH_TOKEN_INVALID: "REFRESH_TOKEN_INVALID",
} as const;
