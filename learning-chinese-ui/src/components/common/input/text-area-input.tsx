"use client";

import { Input as AntInput } from "antd";
import type { ChangeEventHandler, ComponentRef, Ref } from "react";
import type { SharedInputProps } from "./input-props";

export type TextAreaInputProps = SharedInputProps & {
  rows?: number;
  autoSize?: boolean | { minRows?: number; maxRows?: number };
  onChange?: ChangeEventHandler<HTMLTextAreaElement>;
  ref?: Ref<ComponentRef<typeof AntInput.TextArea>>;
};

export function TextAreaInput(props: TextAreaInputProps) {
  return <AntInput.TextArea {...props} />;
}
