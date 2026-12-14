"use client";

import { SwapOutlined } from "@ant-design/icons";
import { Progress } from "antd";
import { useId, useState } from "react";
import { ContentButton } from "@/components/common/button/content-button";
import { TextButton } from "@/components/common/button/text-button";
import type { LessonWord } from "@/services/lessons/types";

export function VocabularyFlashcards({ words }: { words: LessonWord[] }) {
  const [{ index, revealed }, setCard] = useState({ index: 0, revealed: false });
  const faceId = useId();
  const actionId = useId();
  const word = words[index];
  const isLast = index === words.length - 1;

  function showCard(nextIndex: number) {
    setCard({ index: nextIndex, revealed: false });
  }

  return (
    <section aria-label="Thẻ từ vựng" className="mx-auto grid w-full max-w-2xl gap-4">
      <div className="grid gap-1">
        <p aria-live="polite" className="text-caption font-semibold text-app-muted tabular-nums">Thẻ {index + 1} / {words.length}</p>
        <Progress percent={(index + 1) / words.length * 100} showInfo={false} aria-label="Vị trí trong bộ thẻ" />
      </div>

      <ContentButton
        aria-labelledby={actionId}
        aria-describedby={faceId}
        onClick={() => setCard((card) => ({ ...card, revealed: !card.revealed }))}
        className={`grid min-h-64 w-full grid-rows-[1fr_auto] gap-4 rounded-3xl! p-5 shadow-app-card motion-safe:transition-[border-color,box-shadow] sm:min-h-80 sm:p-8 ${revealed ? "" : "hanzi-paper"}`}
      >
        <span id={faceId} aria-live="polite" className="grid content-center gap-2 wrap-anywhere">
          {revealed ? (
            <>
              <span lang="zh-Latn" className="text-section font-semibold text-app-primary">{word.pinyin}</span>
              <span className="whitespace-pre-wrap text-section font-semibold">{word.meaningVi}</span>
              {word.partOfSpeech && <span className="text-caption text-app-muted">{word.partOfSpeech}</span>}
              {word.example?.translationVi && <span className="mt-2 whitespace-pre-wrap text-body text-app-muted">{word.example.translationVi}</span>}
            </>
          ) : (
            <>
              <span lang="zh-Hans" className="text-display font-semibold text-app-primary sm:text-hanzi">{word.hanzi}</span>
              {word.example && <span lang="zh-Hans" className="mt-2 whitespace-pre-wrap text-body text-app-muted">{word.example.textZh}</span>}
            </>
          )}
        </span>
        <span id={actionId} className="inline-flex items-center gap-2 justify-self-center rounded-full bg-app-study-mint px-4 py-2 text-caption font-semibold text-app-primary">
          <SwapOutlined aria-hidden="true" />
          {revealed ? "Xem chữ Hán" : "Lật thẻ"}
        </span>
      </ContentButton>

      <div className="flex flex-wrap justify-between gap-2">
        <TextButton label="Thẻ trước" size="large" disabled={index === 0} onClick={() => showCard(index - 1)} />
        <TextButton
          label={isLast ? "Học lại" : "Thẻ tiếp"}
          variant="primary"
          size="large"
          onClick={() => showCard(isLast ? 0 : index + 1)}
        />
      </div>
    </section>
  );
}
