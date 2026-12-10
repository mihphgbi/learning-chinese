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
        <section aria-labelledby="home-greeting" className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-[1_1_13rem]">
            <h1 id="home-greeting" className="wrap-anywhere text-title font-bold">Chào {displayName}</h1>
            {level && <p className="mt-1 text-caption text-app-muted">Trình độ hiện tại <span className="font-semibold text-app-primary">{level.code}</span></p>}
          </div>
          <SignOut />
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
          <div className="w-full max-w-xl">
            <LevelPicker levels={levels} />
          </div>
        ) : (
          <p role="alert" className="rounded-2xl border border-app-border bg-app-surface p-5 text-app-ink">Chưa tải được danh sách trình độ. Vui lòng tải lại trang để thử lại.</p>
        )}
      </div>
    </PageContainer>
  );
}
