"use client";

import { ThunderboltOutlined } from "@ant-design/icons";
import { FeatureCard } from "@/components/common/card/feature-card";
import { StudyPageHeader } from "@/components/common/layout/study-page-header";
import { HOME_PATH } from "@/constants/paths";
import { PRACTICE_ACTIVITIES } from "@/constants/practice";
import { usePracticeLevel } from "./practice-level";

export default function PracticePage() {
  const level = usePracticeLevel();

  return (
    <div className="grid gap-6 sm:gap-8">
      <StudyPageHeader title="Luyện tập" description={<>Chọn dạng bài để luyện tập ở trình độ <strong className="text-app-primary">{level.code}</strong>.</>} icon={<ThunderboltOutlined />} back={{ href: HOME_PATH, label: "Trang chủ" }} />
      <section aria-labelledby="activities-title">
        <h2 id="activities-title" className="mb-4 text-section font-bold">Dạng bài luyện tập</h2>
        <div className="grid gap-3 sm:grid-cols-2 md:gap-4 xl:grid-cols-3">
          {PRACTICE_ACTIVITIES.map(({ title, description, Icon, href, tone }) => (
            <FeatureCard key={title} title={title} description={description} icon={<Icon />} href={href} tone={tone} />
          ))}
        </div>
      </section>
    </div>
  );
}
