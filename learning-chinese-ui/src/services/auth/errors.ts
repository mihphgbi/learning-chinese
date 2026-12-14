import { HttpStatus } from "@/constants/http-status";
import { AuthErrorCode } from "@/constants/auth";
import type { UnauthorizedCode } from "./types";

export class UnauthorizedError extends Error {
  readonly status = HttpStatus.UNAUTHORIZED;

  constructor(readonly code: UnauthorizedCode = AuthErrorCode.AUTHENTICATION_REQUIRED) {
    super(code);
    this.name = "UnauthorizedError";
  }

  static async fromResponse(response: Response) {
    if (response.status !== HttpStatus.UNAUTHORIZED) return null;
    const body = await response.json().catch(() => null);
    const code = Object.values(AuthErrorCode).find((value) => value === body?.code);
    return new UnauthorizedError(code);
  }
}
