"use client";

import { ReadOutlined } from "@ant-design/icons";
import { StudyPageHeader } from "@/components/common/layout/study-page-header";
import { PRACTICE_PATH } from "@/constants/paths";
import { usePracticeLevel } from "../practice-level";

export default function VocabularyReviewPage() {
  const level = usePracticeLevel();

  return (
    <StudyPageHeader title="Ôn từ vựng" description={<>Trình độ <strong className="text-app-primary">{level.code}</strong>. Nội dung ôn tập sẽ được bổ sung.</>} icon={<ReadOutlined />} back={{ href: PRACTICE_PATH, label: "Luyện tập" }} />
  );
}
