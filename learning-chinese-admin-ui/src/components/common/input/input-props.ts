import type { InputHTMLAttributes } from "react";

export type SharedInputProps = Pick<InputHTMLAttributes<HTMLInputElement>,
  | "id" | "name" | "className" | "title" | "lang" | "tabIndex"
  | "placeholder" | "autoComplete" | "autoCapitalize" | "autoFocus" | "inputMode" | "spellCheck"
  | "disabled" | "readOnly" | "required" | "minLength" | "maxLength" | "form"
  | "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid" | "aria-required"
> & {
  size?: "small" | "middle" | "large";
  status?: "error" | "warning";
  value?: string;
  defaultValue?: string;
};
