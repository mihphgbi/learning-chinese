import type { ReactNode } from "react";

export function AdminPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-labelledby="admin-panel-title" className="w-full max-w-md rounded-2xl border border-app-border bg-app-surface p-5 sm:p-8">
      <h1 id="admin-panel-title" className="mb-5 text-title font-bold">{title}</h1>
      {children}
    </section>
  );
}
