import type { ColorMode } from "./color-mode";

// The center swatch (400) is sampled from the reference. The other shades use its printed hex codes.
export const colorSwatches = {
  charcoal: {
    100: "#353535",
    200: "#2C2C2C",
    300: "#232323",
    400: "#1A1A1A",
    500: "#111111",
    600: "#090909",
    700: "#000000",
  },
  japaneseIndigo: {
    100: "#285C70",
    200: "#255468",
    300: "#224D5F",
    400: "#0D4659",
    500: "#1C3E4E",
    600: "#193746",
    700: "#16303D",
  },
  steelTeal: {
    100: "#6C9BAD",
    200: "#6692A4",
    300: "#60899B",
    400: "#4E8194",
    500: "#517380",
    600: "#486675",
    700: "#3F5A66",
  },
  midGrey: {
    100: "#AAAAAA",
    200: "#A1A1A1",
    300: "#989898",
    400: "#8F8F8F",
    500: "#808080",
    600: "#7E7E7E",
    700: "#757575",
  },
  foggy: {
    100: "#D6D3BA",
    200: "#CDCAB2",
    300: "#C4C2AA",
    400: "#BBB9A0",
    500: "#B1AF9A",
    600: "#A8A692",
    700: "#9E9C8A",
  },
  starDust: {
    100: "#FFFAF8",
    200: "#F9F3F1",
    300: "#F2EDEA",
    400: "#EEE6E3",
    500: "#E2DDDA",
    600: "#D8D3D1",
    700: "#CECAC8",
  },
} as const;

const { charcoal, japaneseIndigo, steelTeal, midGrey, foggy, starDust } = colorSwatches;
const white = "#FFFFFF";

export const feedbackSwatches = {
  butter: "#F4D892",
  moss: "#C0B05B",
  palm: "#657652",
  guava: "#F2B6A3",
  sunset: "#E89C73",
  sangria: "#E36559",
  seabreeze: "#E5E9EB",
  lagoon: "#94BEBB",
  odyssey: "#23617E",
} as const;

const { butter, moss, palm, guava, sunset, sangria, seabreeze, lagoon, odyssey } = feedbackSwatches;

export const palettes = {
  light: {
    canvas: starDust[300],
    surface: starDust[100],
    ink: charcoal[300],
    muted: steelTeal[600],
    border: foggy[100],
    controlBorder: midGrey[700],
    primary: odyssey,
    primaryHover: japaneseIndigo[100],
    primaryActive: japaneseIndigo[700],
    onPrimary: starDust[100],
    toastSurface: seabreeze,
  },
  dark: {
    canvas: charcoal[500],
    surface: charcoal[400],
    ink: starDust[300],
    muted: midGrey[100],
    border: charcoal[100],
    controlBorder: midGrey[500],
    primary: lagoon,
    primaryHover: seabreeze,
    primaryActive: steelTeal[100],
    onPrimary: charcoal[500],
    toastSurface: charcoal[200],
  },
};

function mixColor(surface: string, tint: string, weight: number): string {
  const base = parseInt(surface.slice(1), 16);
  const accent = parseInt(tint.slice(1), 16);
  const channels = [16, 8, 0].map((shift) => {
    const baseChannel = (base >> shift) & 255;
    const accentChannel = (accent >> shift) & 255;
    return Math.round(baseChannel * (1 - weight) + accentChannel * weight).toString(16).padStart(2, "0");
  });
  return `#${channels.join("")}`;
}

const lightWarning = mixColor(charcoal[300], moss, 0.5);
const lightError = mixColor(charcoal[300], sangria, 0.65);

export const feedback = {
  light: {
    success: { main: palm, surface: mixColor(palettes.light.surface, lagoon, 0.24), border: palm, text: mixColor(charcoal[300], palm, 0.65) },
    warning: { main: lightWarning, surface: mixColor(palettes.light.surface, butter, 0.5), border: moss, text: lightWarning },
    error: { main: lightError, surface: mixColor(palettes.light.surface, guava, 0.18), border: sangria, text: lightError },
    info: { main: odyssey, surface: seabreeze, border: odyssey, text: odyssey },
  },
  dark: {
    success: { main: moss, surface: mixColor(palettes.dark.surface, palm, 0.24), border: moss, text: moss },
    warning: { main: butter, surface: mixColor(palettes.dark.surface, sunset, 0.13), border: sunset, text: butter },
    error: { main: sangria, surface: mixColor(palettes.dark.surface, sangria, 0.17), border: sangria, text: guava },
    info: { main: lagoon, surface: mixColor(palettes.dark.surface, odyssey, 0.32), border: lagoon, text: lagoon },
  },
};

export const typography = {
  family: '"Segoe UI", system-ui, sans-serif',
  body: { size: 16, lineHeight: 1.5 },
  caption: { size: 14, lineHeight: 1.5 },
  section: { size: 20, lineHeight: 1.4 },
  title: { size: 32, lineHeight: 1.2 },
  display: { size: 52, lineHeight: 1.12 },
  hanzi: { size: 64, lineHeight: 1.2 },
};

const studyColors = {
  light: {
    mint: feedback.light.info.surface,
    gold: mixColor(palettes.light.surface, butter, 0.48),
    goldInk: lightWarning,
    rose: mixColor(palettes.light.surface, guava, 0.34),
    roseInk: lightError,
  },
  dark: {
    mint: feedback.dark.info.surface,
    gold: mixColor(palettes.dark.surface, butter, 0.16),
    goldInk: butter,
    rose: feedback.dark.error.surface,
    roseInk: guava,
  },
};

const controlRadius = 10;

export function getAntDesignTheme<Seed, Derived>(mode: ColorMode, derive: (seed: Seed) => Derived) {
  const colors = palettes[mode];
  const messages = feedback[mode];
  const token = {
    colorPrimary: colors.primary,
    colorPrimaryHover: colors.primaryHover,
    colorPrimaryActive: colors.primaryActive,
    colorPrimaryBg: messages.info.surface,
    colorTextLightSolid: colors.onPrimary,
    colorTextBase: colors.ink,
    colorText: colors.ink,
    colorTextSecondary: colors.muted,
    colorTextDisabled: colors.muted,
    colorBgBase: colors.canvas,
    colorBgContainer: colors.surface,
    colorBgContainerDisabled: colors.canvas,
    colorBorder: colors.border,
    colorError: messages.error.main,
    colorErrorBg: messages.error.surface,
    colorErrorBorder: messages.error.border,
    colorErrorText: messages.error.text,
    colorInfo: messages.info.main,
    colorInfoBg: messages.info.surface,
    colorInfoBorder: messages.info.border,
    colorInfoText: messages.info.text,
    colorSuccess: messages.success.main,
    colorSuccessBg: messages.success.surface,
    colorSuccessBorder: messages.success.border,
    colorSuccessText: messages.success.text,
    colorWarning: messages.warning.main,
    colorWarningBg: messages.warning.surface,
    colorWarningBorder: messages.warning.border,
    colorWarningText: messages.warning.text,
    fontFamily: typography.family,
    fontSize: typography.body.size,
    lineHeight: typography.body.lineHeight,
    fontSizeHeading1: typography.title.size,
    lineHeightHeading1: typography.title.lineHeight,
    fontSizeHeading2: typography.section.size,
    lineHeightHeading2: typography.section.lineHeight,
    borderRadius: controlRadius,
    controlHeightLG: 44,
  };

  return {
    token,
    components: {
      Input: { colorBorder: colors.controlBorder },
      Notification: {
        colorBgElevated: colors.toastSurface,
        colorTextHeading: colors.ink,
        fontSizeLG: typography.body.size,
        lineHeightLG: typography.body.lineHeight,
      },
    },
    // Preserve the explicit palette for each mode after Ant Design derives its tokens.
    algorithm: (seed: Seed) => ({ ...derive(seed), ...token }),
  };
}

export function getThemeVariables(mode: ColorMode): Record<`--app-${string}`, string> & { colorScheme: ColorMode } {
  const colors = palettes[mode];
  const error = feedback[mode].error;
  const study = studyColors[mode];
  return {
    colorScheme: mode,
    "--app-canvas": colors.canvas,
    "--app-surface": colors.surface,
    "--app-ink": colors.ink,
    "--app-muted": colors.muted,
    "--app-border": colors.border,
    "--app-primary": colors.primary,
    "--app-primary-hover": colors.primaryHover,
    "--app-on-primary": colors.onPrimary,
    "--app-accent-surface": feedback[mode].info.surface,
    "--app-study-mint": study.mint,
    "--app-study-gold": study.gold,
    "--app-study-gold-ink": study.goldInk,
    "--app-study-rose": study.rose,
    "--app-study-rose-ink": study.roseInk,
    "--app-hero": mode === "dark" ? japaneseIndigo[600] : japaneseIndigo[700],
    "--app-hero-ink": starDust[100],
    "--app-hero-muted": seabreeze,
    "--app-hero-accent": butter,
    "--app-hero-accent-ink": charcoal[400],
    "--app-shadow": `0 12px 28px ${mixColor(colors.canvas, charcoal[700], mode === "dark" ? 0.35 : 0.09)}88`,
    "--app-apple-logo": mode === "dark" ? white : charcoal[700],
    "--app-error": error.main,
    "--app-error-text": error.text,
    "--app-error-surface": error.surface,
    "--app-error-border": error.border,
    "--app-control-radius": `${controlRadius}px`,
    "--app-switch-track": mode === "dark"
      ? mixColor(colors.surface, colors.primary, 0.5)
      : mixColor(colors.surface, charcoal[700], 0.38),
    "--app-switch-thumb": mode === "dark" ? colors.primary : white,
    "--app-switch-thumb-shadow": `0 2px 1px -1px color-mix(in srgb, ${charcoal[700]} 20%, transparent),
      0 1px 1px color-mix(in srgb, ${charcoal[700]} 14%, transparent),
      0 1px 3px color-mix(in srgb, ${charcoal[700]} 12%, transparent)`,
    "--app-font": typography.family,
    "--app-type-body": `${typography.body.size / 16}rem`,
    "--app-type-body-leading": String(typography.body.lineHeight),
    "--app-type-caption": `${typography.caption.size / 16}rem`,
    "--app-type-caption-leading": String(typography.caption.lineHeight),
    "--app-type-section": `${typography.section.size / 16}rem`,
    "--app-type-section-leading": String(typography.section.lineHeight),
    "--app-type-title": `${typography.title.size / 16}rem`,
    "--app-type-title-leading": String(typography.title.lineHeight),
    "--app-type-display": `${typography.display.size / 16}rem`,
    "--app-type-display-leading": String(typography.display.lineHeight),
    "--app-type-hanzi": `${typography.hanzi.size / 16}rem`,
    "--app-type-hanzi-leading": String(typography.hanzi.lineHeight),
  };
}
