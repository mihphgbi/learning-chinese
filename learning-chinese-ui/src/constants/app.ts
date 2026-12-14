import type { Metadata } from "next";

export const APP_TITLE = "Học tiếng Trung";
export const APP_LOGO_PATH = "/logo.png";
export const STUDY_ART_PATH = "/images/study-landscape.webp";
export const APP_METADATA: Metadata = {
  title: APP_TITLE,
  description: "Ứng dụng học tiếng Trung bằng tiếng Việt.",
  icons: { icon: { url: APP_LOGO_PATH, type: "image/png", sizes: "256x256" } },
};

export const COLOR_MODE_STORAGE_KEY = "learning-chinese:color-mode";
