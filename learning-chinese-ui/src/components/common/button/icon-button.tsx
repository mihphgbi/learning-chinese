import { ButtonBase, type ButtonIconProps, type StandardButtonProps } from "./button-base";

export type IconButtonProps = StandardButtonProps & ButtonIconProps & {
  "aria-label": string;
};

export function IconButton({ shape = "circle", ...props }: IconButtonProps) {
  return <ButtonBase {...props} shape={shape} />;
}
