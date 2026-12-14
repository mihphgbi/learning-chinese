import type { AriaAttributes, MouseEventHandler, ReactNode, Ref } from "react";

type AccessibleName =
  | { "aria-label": string; "aria-labelledby"?: never }
  | { "aria-label"?: never; "aria-labelledby": string };

export type ContentButtonProps = AccessibleName & Pick<AriaAttributes,
  "aria-describedby" | "aria-controls" | "aria-expanded" | "aria-pressed"
> & {
  children: ReactNode;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  className?: string;
  id?: string;
  title?: string;
  disabled?: boolean;
  tabIndex?: number;
  ref?: Ref<HTMLButtonElement>;
};

export function ContentButton({ className = "", ...props }: ContentButtonProps) {
  return (
    <button
      {...props}
      type="button"
      className={`cursor-pointer rounded-2xl border border-app-border bg-app-surface text-center enabled:hover:border-app-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-app-primary disabled:cursor-not-allowed ${className}`}
    />
  );
}
