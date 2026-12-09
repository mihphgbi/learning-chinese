import AutoStoriesOutlined from "@mui/icons-material/AutoStoriesOutlined";
import BoltOutlined from "@mui/icons-material/BoltOutlined";
import MicNoneOutlined from "@mui/icons-material/MicNoneOutlined";
import { redirect } from "next/navigation";
import { FeatureCard } from "../components/common/feature-card";
import { PageContainer } from "../components/common/page-container";
import { ServiceUnavailable } from "../components/common/service-unavailable";
import { LevelPicker } from "../components/learning/level-picker";
import { getCurrentProfile, getUserLevels } from "../lib/auth-server";
import { SignOut } from "./sign-out";

export default async function Home() {
  const session = await getCurrentProfile();
  if (session.status === "anonymous") redirect("/login");
  if (session.status === "unavailable") return <ServiceUnavailable />;

  const { displayName, level } = session.profile;
  const levels = level ? null : await getUserLevels();

  return (
    <PageContainer>
      <div className="grid gap-6 py-5 sm:gap-8 sm:py-8">
        <div className="flex justify-end">
          <SignOut />
        </div>

        <div className={level ? "grid gap-7" : "grid items-start gap-5 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"}>
          <section aria-labelledby="home-greeting" className="learning-banner relative isolate overflow-hidden rounded-2xl border border-app-border bg-app-emphasis-surface p-5 text-app-emphasis-ink sm:p-8">
            <div className="relative z-10 min-w-0 md:pr-16">
              {level && <p className="mb-3 inline-flex rounded-full border border-app-emphasis-muted/50 px-3 py-1 text-caption font-semibold text-app-emphasis-muted">{level.code}</p>}
              <h1 id="home-greeting" className="wrap-anywhere text-title font-bold tracking-tight">Chào {displayName}</h1>
              <p className="mt-2 max-w-md text-body text-app-emphasis-ink">
                {level ? "Bạn muốn học gì hôm nay?" : "Chọn trình độ để bắt đầu học tiếng Trung theo đúng mức của bạn."}
              </p>
            </div>
            <span aria-hidden="true" lang="zh-Hans" className="absolute bottom-6 right-8 hidden rounded-xl border border-app-emphasis-muted/35 px-4 py-2 text-title font-semibold text-app-emphasis-muted md:block">学</span>
          </section>

          {level ? (
            <section aria-labelledby="study-title">
              <h2 id="study-title" className="mb-4 text-section font-bold">Hoạt động học tập</h2>
              <div className="grid gap-3 md:grid-cols-3 md:gap-4">
                <FeatureCard title="Bài học" description="Học kiến thức mới theo trình độ của bạn." icon={<AutoStoriesOutlined />} />
                <FeatureCard title="Luyện tập" description="Chọn dạng bài thực hành và ôn lại kiến thức." icon={<BoltOutlined />} href="/luyen-tap" />
                <FeatureCard title="Luyện khẩu ngữ" description="Thực hành nói tiếng Trung theo tình huống." icon={<MicNoneOutlined />} />
              </div>
            </section>
          ) : levels?.length ? (
            <LevelPicker levels={levels} />
          ) : (
            <p role="alert" className="rounded-2xl border border-app-border bg-app-surface p-5 text-app-ink">Chưa tải được danh sách trình độ. Vui lòng tải lại trang để thử lại.</p>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
