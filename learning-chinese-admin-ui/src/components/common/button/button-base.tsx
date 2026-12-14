"use client";

import { Button as AntButton } from "antd";
import type { AriaAttributes, MouseEventHandler, ReactElement, ReactNode, Ref } from "react";

const antButtonTypes = {
  primary: "primary",
  secondary: "default",
  text: "text",
  dashed: "dashed",
  link: "link",
} as const;

type SharedButtonProps = Pick<AriaAttributes,
  "aria-label" | "aria-describedby" | "aria-controls" | "aria-expanded" | "aria-pressed" | "aria-haspopup"
> & {
  variant?: keyof typeof antButtonTypes;
  tone?: "default" | "danger";
  size?: "small" | "middle" | "large";
  shape?: "default" | "round" | "circle";
  fullWidth?: boolean;
  disabled?: boolean;
  loading?: boolean;
  loadingDelay?: number;
  id?: string;
  title?: string;
  className?: string;
  tabIndex?: number;
};

type NativeButtonProps = {
  link?: never;
  buttonType?: "button" | "submit" | "reset";
  formId?: string;
  name?: string;
  value?: string;
  autoFocus?: boolean;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  onMouseDown?: MouseEventHandler<HTMLButtonElement>;
  ref?: Ref<HTMLButtonElement>;
};

type AnchorButtonProps = {
  link: { href: string; target?: "_self" | "_blank"; download?: string | boolean };
  buttonType?: never;
  formId?: never;
  name?: never;
  value?: never;
  autoFocus?: never;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  onMouseDown?: MouseEventHandler<HTMLAnchorElement>;
  ref?: Ref<HTMLAnchorElement>;
};

export type StandardButtonProps = SharedButtonProps & (NativeButtonProps | AnchorButtonProps);

export type ButtonIconProps = {
  icon: ReactElement;
  iconClassName?: string;
};

type ButtonBaseProps = StandardButtonProps & {
  children?: ReactNode;
  icon?: ReactElement;
  iconPlacement?: "start" | "end";
  iconClassName?: string;
};

export function ButtonBase({
  variant = "secondary",
  tone = "default",
  buttonType = "button",
  formId,
  fullWidth,
  disabled,
  loading = false,
  loadingDelay = 0,
  link,
  icon,
  iconPlacement = "start",
  iconClassName,
  ...props
}: ButtonBaseProps) {
  return (
    <AntButton
      {...props}
      type={antButtonTypes[variant]}
      htmlType={buttonType}
      form={formId}
      block={fullWidth}
      danger={tone === "danger"}
      disabled={disabled}
      loading={loading && (loadingDelay > 0 ? { delay: loadingDelay } : true)}
      aria-busy={loading || undefined}
      icon={icon && <span aria-hidden="true" className={iconClassName}>{icon}</span>}
      iconPlacement={iconPlacement}
      href={link?.href}
      target={link?.target}
      download={link?.download}
      rel={link?.target === "_blank" ? "noopener noreferrer" : undefined}
    />
  );
}
