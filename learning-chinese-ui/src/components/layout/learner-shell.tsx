"use client";

import { HomeOutlined, ReadOutlined, ThunderboltOutlined } from "@ant-design/icons";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { PageContainer } from "@/components/common/layout/page-container";
import { HOME_PATH, LESSONS_PATH, PRACTICE_PATH } from "@/constants/paths";
import { SignOut } from "@/app/(learner)/sign-out";

const destinations = [
  { href: HOME_PATH, label: "Trang chủ", Icon: HomeOutlined },
  { href: LESSONS_PATH, label: "Bài học", Icon: ReadOutlined },
  { href: PRACTICE_PATH, label: "Luyện tập", Icon: ThunderboltOutlined },
];

export function LearnerShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <PageContainer>
      <div className="grid gap-5 pt-4 pb-10 sm:gap-7 sm:pt-6 lg:grid-cols-[12rem_minmax(0,1fr)] lg:items-start lg:gap-8 lg:pt-8">
        <div className="flex min-w-0 items-center gap-1 rounded-2xl border border-app-border bg-app-surface p-1.5 sm:gap-3 sm:p-2 lg:sticky lg:top-6 lg:flex-col lg:items-stretch lg:gap-4 lg:p-3">
          <nav aria-label="Không gian học" className="grid min-w-0 grow grid-cols-3 gap-0.5 lg:grid-cols-1 lg:gap-1">
            {destinations.map(({ href, label, Icon }) => {
              const active = pathname === href || (href !== HOME_PATH && pathname.startsWith(`${href}/`));

              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? (pathname === href ? "page" : "location") : undefined}
                  className={`flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-caption font-semibold motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-primary sm:min-h-11 sm:flex-row sm:gap-2 sm:px-3 lg:justify-start ${active ? "bg-app-accent-surface text-app-primary" : "text-app-muted hover:bg-app-canvas hover:text-app-ink"}`}
                >
                  <Icon aria-hidden="true" className="text-body" />
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="shrink-0 border-l border-app-border pl-1 sm:pl-2 lg:border-t lg:border-l-0 lg:pt-3 lg:pl-0">
            <SignOut />
          </div>
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </PageContainer>
  );
}
