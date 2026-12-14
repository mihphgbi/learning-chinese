import { ArrowLeftOutlined } from "@ant-design/icons";
import Link from "next/link";
import type { ReactNode } from "react";

export function StudyPageHeader({ title, description, icon, back }: {
  title: string;
  description: ReactNode;
  icon: ReactNode;
  back: { href: string; label: string };
}) {
  return (
    <header className="grid gap-3">
      <nav aria-label="Điều hướng">
        <Link href={back.href} className="inline-flex min-h-9 items-center gap-2 rounded-md text-caption font-semibold text-app-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-app-primary">
          <ArrowLeftOutlined aria-hidden="true" />
          {back.label}
        </Link>
      </nav>
      <div className="relative isolate flex min-w-0 items-center justify-between gap-3 overflow-hidden rounded-3xl border border-app-border bg-app-surface px-5 py-5 sm:gap-6 sm:px-8 sm:py-7">
        <div className="min-w-0">
          <h1 className="text-title font-bold tracking-tight wrap-anywhere">{title}</h1>
          <p className="mt-2 text-body text-app-muted">{description}</p>
        </div>
        <div aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-2xl bg-app-study-mint text-section text-app-primary sm:size-16 sm:text-title">
          {icon}
        </div>
      </div>
    </header>
  );
}
