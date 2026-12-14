import { ButtonBase, type StandardButtonProps } from "./button-base";

export type TextButtonProps = StandardButtonProps & {
  label: string;
};

export function TextButton({ label, ...props }: TextButtonProps) {
  return <ButtonBase {...props} aria-label={props["aria-label"] ?? label}>{label}</ButtonBase>;
}
