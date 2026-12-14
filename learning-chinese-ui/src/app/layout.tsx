import type { CSSProperties, ReactNode } from "react";
import { AppProviders } from "@/components/layout/app-providers";
import { APP_METADATA } from "@/constants/app";
import { palettes } from "@/theme/tokens";
import "./globals.css";

export const metadata = APP_METADATA;

const bodyStyle = {
  "--app-canvas-light": palettes.light.canvas,
  "--app-canvas-dark": palettes.dark.canvas,
} as CSSProperties;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      {/* Browser extensions can add attributes to body before React hydrates. */}
      <body style={bodyStyle} suppressHydrationWarning>
        <AppProviders>
          <main className="flex flex-1 flex-col">{children}</main>
        </AppProviders>
      </body>
    </html>
  );
}
