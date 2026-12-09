import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { adminColorModeCookie } from "../theme/color-mode";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = { title: "Quản trị · Học tiếng Trung" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const mode = (await cookies()).get(adminColorModeCookie)?.value === "dark" ? "dark" : "light";
  return (
    <html lang="vi">
      <body>
        <Providers initialMode={mode}>{children}</Providers>
      </body>
    </html>
  );
}
