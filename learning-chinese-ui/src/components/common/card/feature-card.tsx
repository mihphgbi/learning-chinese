import { ArrowRightOutlined, LockOutlined } from "@ant-design/icons";
import Link from "next/link";
import type { ReactNode } from "react";
import { TextButton } from "../button/text-button";

const iconTones = {
  mint: "bg-app-study-mint text-app-primary",
  gold: "bg-app-study-gold text-app-study-gold-ink",
  rose: "bg-app-study-rose text-app-study-rose-ink",
};

export type FeatureCardTone = keyof typeof iconTones;

export function FeatureCard({ title, description, icon, href, tone = "mint" }: {
  title: string;
  description: string;
  icon: ReactNode;
  href?: string;
  tone?: FeatureCardTone;
}) {
  return (
    <article className={`group relative flex h-full min-w-0 flex-col rounded-3xl border border-app-border bg-app-surface p-4 sm:p-5 ${href ? "hover:border-app-primary hover:shadow-app-card motion-safe:transition-[translate,border-color,box-shadow] motion-safe:hover:-translate-y-1" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <span aria-hidden="true" className={`grid size-12 place-items-center rounded-2xl text-section ${iconTones[tone]}`}>
          {icon}
        </span>
        {!href && (
          <LockOutlined aria-hidden="true" className="p-1 text-caption text-app-muted" />
        )}
      </div>
      <h3 className="mt-4 text-section font-bold wrap-anywhere">{title}</h3>
      <p className="mt-1 grow text-caption text-app-muted">{description}</p>
      {href ? (
        <Link
          href={href}
          aria-label={`Mở ${title.toLowerCase()}`}
          className="mt-3 inline-flex min-h-10 items-center gap-2 self-start text-caption font-semibold text-app-primary outline-none after:absolute after:inset-0 after:rounded-3xl group-hover:text-app-primary-hover focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-app-primary"
        >
          Mở <ArrowRightOutlined aria-hidden="true" className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
        </Link>
      ) : (
        <TextButton label="Chưa mở" variant="text" disabled aria-label={`${title}: chưa mở`} className="mt-3 min-h-10 self-start px-0! text-caption!" />
      )}
    </article>
  );
}
