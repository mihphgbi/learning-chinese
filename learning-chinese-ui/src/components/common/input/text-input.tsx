"use client";

import { Input as AntInput, type InputProps } from "antd";
import type { ChangeEventHandler, ComponentRef, Ref } from "react";
import type { SharedInputProps } from "./input-props";

export type TextInputProps = SharedInputProps & Pick<InputProps, "prefix" | "suffix"> & {
  type?: "text" | "email" | "search" | "tel" | "url" | "password";
  showPasswordToggle?: boolean;
  onChange?: ChangeEventHandler<HTMLInputElement>;
  ref?: Ref<ComponentRef<typeof AntInput>>;
};

export function TextInput({ type = "text", showPasswordToggle, ...props }: TextInputProps) {
  if (type === "password" && showPasswordToggle) return <AntInput.Password {...props} />;

  return <AntInput {...props} type={type} />;
}
