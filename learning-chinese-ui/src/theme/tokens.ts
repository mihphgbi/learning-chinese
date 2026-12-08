import type { ThemeConfig } from "antd";
import type { CSSProperties } from "react";

const colors = {
  canvas: "#f5f7f3",
  surface: "#ffffff",
  ink: "#182b22",
  muted: "#51655a",
  border: "#d8e1d8",
  primary: "#286349",
  success: "#1f7047",
  danger: "#a32835",
};

const typography = {
  family: '"Segoe UI", system-ui, sans-serif',
  body: { size: 16, lineHeight: 1.5 },
  caption: { size: 14, lineHeight: 1.5 },
  section: { size: 20, lineHeight: 1.4 },
  title: { size: 32, lineHeight: 1.2 },
};

export const themeVariables: CSSProperties & Record<`--app-${string}`, string> = {
  "--app-canvas": colors.canvas,
  "--app-surface": colors.surface,
  "--app-ink": colors.ink,
  "--app-muted": colors.muted,
  "--app-border": colors.border,
  "--app-primary": colors.primary,
  "--app-font": typography.family,
  "--app-type-body": `${typography.body.size / 16}rem`,
  "--app-type-body-leading": String(typography.body.lineHeight),
  "--app-type-caption": `${typography.caption.size / 16}rem`,
  "--app-type-caption-leading": String(typography.caption.lineHeight),
  "--app-type-section": `${typography.section.size / 16}rem`,
  "--app-type-section-leading": String(typography.section.lineHeight),
  "--app-type-title": `${typography.title.size / 16}rem`,
  "--app-type-title-leading": String(typography.title.lineHeight),
};

export const antTheme: ThemeConfig = {
  token: {
    colorPrimary: colors.primary,
    colorSuccess: colors.success,
    colorError: colors.danger,
    colorText: colors.ink,
    colorTextSecondary: colors.muted,
    colorBgLayout: colors.canvas,
    colorBgContainer: colors.surface,
    colorBorder: colors.border,
    colorBorderSecondary: colors.border,
    fontFamily: typography.family,
    fontSize: typography.body.size,
    lineHeight: typography.body.lineHeight,
    fontSizeSM: typography.caption.size,
    lineHeightSM: typography.caption.lineHeight,
    fontSizeLG: typography.section.size,
    lineHeightLG: typography.section.lineHeight,
    fontSizeHeading1: typography.title.size,
    lineHeightHeading1: typography.title.lineHeight,
  },
};
