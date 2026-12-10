import Link from "next/link";
import type { ReactNode } from "react";

export function AdminSection({ title, backHref = "/", backLabel = "Trang quản trị", actions, children }: {
  title: string;
  backHref?: string;
  backLabel?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="grid w-full min-w-0 max-w-5xl grid-cols-1 gap-5 self-start rounded-2xl border border-app-border bg-app-surface p-4 sm:p-8" aria-labelledby="admin-section-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid justify-items-start gap-3">
          <Link href={backHref} className="rounded-sm text-caption font-semibold text-app-primary hover:underline">{backLabel}</Link>
          <h1 id="admin-section-title" className="text-title font-bold">{title}</h1>
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}
