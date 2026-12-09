import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { colorModeCookie } from "../theme/color-mode";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Học tiếng Trung",
  description: "Ứng dụng học tiếng Trung bằng tiếng Việt.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const initialMode = (await cookies()).get(colorModeCookie)?.value === "dark" ? "dark" : "light";

  return (
    <html lang="vi">
      {/* Browser extensions can add attributes to body before React hydrates. */}
      <body suppressHydrationWarning>
        <AppRouterCacheProvider options={{ enableCssLayer: true }}>
          <Providers initialMode={initialMode}>
            <main>{children}</main>
          </Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
