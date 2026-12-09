import { createTheme } from "@mui/material/styles";
import type { ColorMode } from "./color-mode";
import { feedback, palettes, typography } from "./tokens";

export function getMuiTheme(mode: ColorMode) {
  const colors = palettes[mode];
  const alerts = feedback[mode];

  return createTheme({
    palette: {
      mode,
      primary: { main: colors.primary, dark: colors.primaryHover, contrastText: colors.onPrimary },
      background: { default: colors.canvas, paper: colors.surface },
      text: { primary: colors.ink, secondary: colors.muted },
      divider: colors.border,
      success: { main: alerts.success.main },
      warning: { main: alerts.warning.main },
      error: { main: alerts.error.main },
      info: { main: alerts.info.main },
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: typography.family,
      body1: { fontSize: typography.body.size, lineHeight: typography.body.lineHeight },
      body2: { fontSize: typography.caption.size, lineHeight: typography.caption.lineHeight },
      h1: { fontSize: typography.title.size, lineHeight: typography.title.lineHeight, fontWeight: 700 },
      h2: { fontSize: typography.section.size, lineHeight: typography.section.lineHeight, fontWeight: 650 },
      button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { "&:focus-visible": { outline: `2px solid ${colors.primary}`, outlineOffset: 2 } },
        },
        variants: [{ props: { variant: "contained", color: "primary" }, style: { "&:active": { backgroundColor: colors.primaryActive } } }],
      },
      MuiOutlinedInput: {
        styleOverrides: { notchedOutline: { borderColor: colors.controlBorder } },
      },
      MuiAlert: {
        variants: (["success", "warning", "error", "info"] as const).map((severity) => ({
          props: { severity, variant: "standard" as const },
          style: {
            color: alerts[severity].text,
            backgroundColor: alerts[severity].surface,
            border: `1px solid ${alerts[severity].border}`,
            "& .MuiAlert-icon": { color: alerts[severity].main },
          },
        })),
      },
      MuiSnackbarContent: {
        styleOverrides: { root: { backgroundColor: colors.toastSurface, color: colors.ink } },
      },
    },
  });
}
