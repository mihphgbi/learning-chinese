import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageContainer } from "../components/common/page-container";
import { themeVariables } from "../theme/tokens";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Học tiếng Trung",
  description: "Ứng dụng học tiếng Trung bằng tiếng Việt.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body style={themeVariables} className="min-h-dvh bg-app-canvas font-sans text-body text-app-ink">
        <Providers>
          <header className="border-b border-app-border bg-app-surface">
            <PageContainer>
              <div className="flex items-center gap-3 py-4 font-semibold">
                <span
                  aria-hidden="true"
                  lang="zh-Hans"
                  className="grid size-10 place-items-center rounded-xl bg-app-primary text-section text-app-surface"
                >
                  学
                </span>
                Học tiếng Trung
              </div>
            </PageContainer>
          </header>
          <main className="py-10 sm:py-16">
            <PageContainer>{children}</PageContainer>
          </main>
        </Providers>
      </body>
    </html>
  );
}
