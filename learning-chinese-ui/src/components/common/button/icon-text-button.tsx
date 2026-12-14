import { ButtonBase, type ButtonIconProps } from "./button-base";
import type { TextButtonProps } from "./text-button";

export type IconTextButtonProps = TextButtonProps & ButtonIconProps & {
  iconPlacement?: "start" | "end";
};

export function IconTextButton({ label, ...props }: IconTextButtonProps) {
  return <ButtonBase {...props} aria-label={props["aria-label"] ?? label}>{label}</ButtonBase>;
}
