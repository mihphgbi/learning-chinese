import type { AuthErrorCode } from "@/constants/auth";

export type Credentials = { email: string; password: string };
export type Registration = Credentials & { displayName: string };
export type AuthField = keyof Registration;
export type AuthFieldErrors = Partial<Record<AuthField, string>>;
export type UserTokens = { accessToken: string; refreshToken: string; userId: string };
export type UnauthorizedCode = typeof AuthErrorCode[keyof typeof AuthErrorCode];

