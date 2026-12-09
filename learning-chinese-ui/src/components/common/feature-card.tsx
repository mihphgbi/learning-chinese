import { Button } from "antd";
import Link from "next/link";
import type { ReactNode } from "react";

export function FeatureCard({ title, description, icon, href }: {
  title: string;
  description: string;
  icon: ReactNode;
  href?: string;
}) {
  return (
    <article className={`flex h-full min-w-0 flex-col rounded-2xl border bg-app-surface p-5 sm:p-6 ${href ? "border-app-primary" : "border-app-border"}`}>
      <span aria-hidden="true" className={`grid size-11 place-items-center rounded-xl ${href ? "bg-app-primary text-app-on-primary" : "bg-app-accent-surface text-app-primary"}`}>
        {icon}
      </span>
      <h3 className="mt-4 text-section font-semibold">{title}</h3>
      <p className="mt-1 grow text-caption text-app-muted">{description}</p>
      <div className="mt-5">
        {href ? (
          <Link href={href} aria-label={`Mở ${title.toLowerCase()}`} className="inline-flex min-h-11 items-center rounded-lg bg-app-primary px-4 text-caption font-semibold text-app-on-primary outline-offset-4 focus-visible:outline-2 focus-visible:outline-app-primary">
            Mở
          </Link>
        ) : (
          <Button disabled aria-label={`${title}: chưa mở`}>Chưa mở</Button>
        )}
      </div>
    </article>
  );
}
