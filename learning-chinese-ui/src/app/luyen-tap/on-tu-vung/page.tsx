import AutoStoriesOutlined from "@mui/icons-material/AutoStoriesOutlined";
import Link from "next/link";
import { PageContainer } from "../../../components/common/page-container";
import { ServiceUnavailable } from "../../../components/common/service-unavailable";
import { getPracticeLevel } from "../../../lib/auth-server";

export default async function VocabularyPage() {
  const level = await getPracticeLevel();
  if (!level) return <ServiceUnavailable />;

  return (
    <PageContainer>
      <div className="grid gap-5 py-6 sm:py-10">
        <nav aria-label="Điều hướng"><Link href="/luyen-tap" className="text-caption font-semibold text-app-primary hover:underline">Luyện tập</Link></nav>
        <section className="grid gap-3 rounded-2xl border border-app-border bg-app-surface p-5 sm:p-8" aria-labelledby="vocabulary-title">
          <span aria-hidden="true" className="grid size-11 place-items-center rounded-xl bg-app-accent-surface text-app-primary"><AutoStoriesOutlined /></span>
          <h1 id="vocabulary-title" className="text-title font-bold tracking-tight">Ôn từ vựng</h1>
          <p className="text-body text-app-muted">Trình độ {level.code}. Nội dung ôn tập sẽ được bổ sung.</p>
        </section>
      </div>
    </PageContainer>
  );
}
