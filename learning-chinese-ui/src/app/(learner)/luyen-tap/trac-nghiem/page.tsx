"use client";

import { QuestionCircleOutlined } from "@ant-design/icons";
import { StudyPageHeader } from "@/components/common/layout/study-page-header";
import { PRACTICE_PATH } from "@/constants/paths";
import { usePracticeLevel } from "../practice-level";
import { PracticeRunner } from "./practice-runner";

export default function QuizPage() {
  const level = usePracticeLevel();

  return (
    <div className="grid gap-5 sm:gap-7">
      <StudyPageHeader title="Trắc nghiệm & Luyện tập tổng hợp" description={<>Trình độ <strong className="text-app-primary">{level.code}</strong></>} icon={<QuestionCircleOutlined />} back={{ href: PRACTICE_PATH, label: "Luyện tập" }} />
      <PracticeRunner levelCode={level.code} />
    </div>
  );
}
