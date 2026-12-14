"use client";

import { ArrowRightOutlined, AudioOutlined, ReadOutlined, ThunderboltOutlined, TrophyOutlined } from "@ant-design/icons";
import Image from "next/image";
import Link from "next/link";
import { FeatureCard } from "@/components/common/card/feature-card";
import { ServiceUnavailable } from "@/components/common/feedback/service-unavailable";
import { STUDY_ART_PATH } from "@/constants/app";
import { LESSONS_PATH, PRACTICE_PATH } from "@/constants/paths";
import { useLearnerData } from "@/hooks/use-learner-data";
import { getLearnerProfile, getUserLevels } from "@/services/users/service";
import { LevelPicker } from "./level-picker";

export default function HomePage() {
  const { data: profile, refresh } = useLearnerData(getLearnerProfile);
  const { data: levels } = useLearnerData(profile && !profile.level ? getUserLevels : undefined);
  if (profile === undefined) return null;
  if (profile === null) return <ServiceUnavailable />;

  const { displayName, level } = profile;

  return (
    <div className="grid gap-6 sm:gap-8">
      <section aria-labelledby="home-greeting">
        <div className="relative isolate grid overflow-hidden rounded-3xl bg-app-hero text-app-hero-ink shadow-app-card sm:min-h-80 sm:content-center">
          <div className="relative z-10 grid justify-items-start gap-3 px-5 pt-6 sm:w-3/5 sm:px-8 sm:py-9 xl:px-10">
            {level && (
              <p className="rounded-full border border-app-hero-muted/35 bg-app-hero/70 px-3 py-1 text-caption font-semibold text-app-hero-muted">
                Trình độ hiện tại <span className="ml-1 text-app-hero-accent">{level.code}</span>
              </p>
            )}
            <h1 id="home-greeting" className="text-title font-bold tracking-tight wrap-anywhere xl:text-display">Chào {displayName}</h1>
            <p className="max-w-sm text-body text-app-hero-muted">
              {level ? "Khám phá từ vựng theo bài khóa và ghi nhớ qua từng tấm thẻ." : "Chọn cấp độ HSK để tìm bài học phù hợp với bạn."}
            </p>
            {level && (
              <Link href={LESSONS_PATH} className="mt-2 inline-flex min-h-11 items-center gap-3 rounded-xl bg-app-hero-accent px-4 text-caption font-bold text-app-hero-accent-ink hover:bg-app-hero-ink motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-app-hero-accent">
                Vào bài học <ArrowRightOutlined aria-hidden="true" />
              </Link>
            )}
          </div>
          <div aria-hidden="true" className="relative mt-1 h-36 sm:absolute sm:inset-y-0 sm:right-0 sm:mt-0 sm:h-auto sm:w-3/5">
            <Image src={STUDY_ART_PATH} alt="" fill preload sizes="(min-width: 1280px) 600px, (min-width: 640px) 60vw, 100vw" className="object-cover object-[center_43%] sm:object-[center_47%]" />
            <div className="absolute inset-0 bg-linear-to-b from-app-hero via-app-hero/10 via-35% to-transparent sm:bg-linear-to-r sm:via-app-hero/85 sm:via-30%" />
          </div>
        </div>
      </section>

      {level ? (
        <section aria-labelledby="study-title">
          <h2 id="study-title" className="mb-4 text-section font-bold">Hoạt động học tập</h2>
          <div className="grid gap-3 sm:grid-cols-2 md:gap-4 xl:grid-cols-4">
            <FeatureCard title="Bài học" description="Học chữ Hán, pinyin và nghĩa tiếng Việt theo từng chủ đề." icon={<ReadOutlined />} href={LESSONS_PATH} />
            <FeatureCard title="Luyện tập" description="Ôn từ vựng và thử sức với bài tập tổng hợp." icon={<ThunderboltOutlined />} href={PRACTICE_PATH} tone="gold" />
            <FeatureCard title="Luyện khẩu ngữ" description="Thực hành nói tiếng Trung theo tình huống." icon={<AudioOutlined />} tone="rose" />
            <FeatureCard title="Kiểm tra lên level" description="Đánh giá khả năng học ở trình độ tiếp theo." icon={<TrophyOutlined />} tone="gold" />
          </div>
        </section>
      ) : levels?.length ? (
        <LevelPicker levels={levels} onSaved={refresh} />
      ) : levels !== undefined && (
        <p role="alert" className="rounded-2xl border border-app-border bg-app-surface p-5 text-app-ink">Chưa tải được danh sách trình độ. Vui lòng tải lại trang để thử lại.</p>
      )}
    </div>
  );
}
