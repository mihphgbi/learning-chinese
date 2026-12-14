"use client";

import { BookOutlined } from "@ant-design/icons";
import { Alert } from "antd";
import { notFound, redirect, useParams } from "next/navigation";
import { useCallback } from "react";
import { ServiceUnavailable } from "@/components/common/feedback/service-unavailable";
import { StudyPageHeader } from "@/components/common/layout/study-page-header";
import { HttpStatus } from "@/constants/http-status";
import { LESSON_ID_PATTERN, MAX_LESSON_ID } from "@/constants/lessons";
import { HOME_PATH, LESSONS_PATH } from "@/constants/paths";
import { useLearnerData } from "@/hooks/use-learner-data";
import { getLessonVocabulary } from "@/services/lessons/service";
import { VocabularyFlashcards } from "./vocabulary-flashcards";

export default function LessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  if (!LESSON_ID_PATTERN.test(lessonId) || BigInt(lessonId) > MAX_LESSON_ID) notFound();
  return <LessonFlashcardsScreen lessonId={lessonId} />;
}

function LessonFlashcardsScreen({ lessonId }: { lessonId: string }) {
  const load = useCallback((signal: AbortSignal) => getLessonVocabulary(lessonId, signal), [lessonId]);
  const { data: deck, status } = useLearnerData(load);
  if (status === HttpStatus.CONFLICT) redirect(HOME_PATH);
  if (status === HttpStatus.NOT_FOUND) notFound();
  if (deck === undefined) return null;
  if (!deck) return <ServiceUnavailable />;

  return (
    <div className="grid gap-5 sm:gap-7">
      <StudyPageHeader title={deck.lessonTitle} description={<>Từ vựng <strong className="text-app-primary">{deck.levelCode}</strong></>} icon={<BookOutlined />} back={{ href: LESSONS_PATH, label: "Danh sách bài khóa" }} />
      {deck.words.length > 0 ? (
        <VocabularyFlashcards key={lessonId} words={deck.words} />
      ) : (
        <Alert type="info" showIcon title="Bài khóa này chưa có từ vựng đã xuất bản" />
      )}
    </div>
  );
}
