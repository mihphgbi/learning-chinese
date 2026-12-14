"use client";

import { ThunderboltOutlined } from "@ant-design/icons";
import { Alert, Progress, Radio } from "antd";
import { useState } from "react";
import { TextButton } from "@/components/common/button/text-button";
import { TextAreaInput } from "@/components/common/input/text-area-input";
import { TextInput } from "@/components/common/input/text-input";
import { useHydrated } from "@/hooks/use-hydrated";
import { HttpStatus } from "@/constants/http-status";
import { PRACTICE_QUESTION_LABELS } from "@/constants/practice";
import { UnauthorizedError } from "@/services/auth/errors";
import { createPracticeSession, submitPracticeAnswer } from "@/services/practice/service";
import type { PracticeAnswerResult, PracticeQuestion, PracticeSession } from "@/services/practice/types";

export function PracticeRunner({ levelCode }: { levelCode: string }) {
  const hydrated = useHydrated();
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, PracticeAnswerResult>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  async function startSession() {
    if (!hydrated || creating) return;
    setCreating(true);
    setError(null);
    try {
      const { data, status } = await createPracticeSession(true);
      if (status === HttpStatus.CONFLICT) {
        setError(`Trình độ ${levelCode} chưa có đủ từ vựng đã xuất bản để tạo bài tập.`);
        return;
      }
      if (!data) {
        setError("Không tạo được phiên luyện tập. Vui lòng thử lại.");
        return;
      }
      setSession(data);
      setDrafts({});
      setResults({});
    } catch (error) {
      if (!(error instanceof UnauthorizedError)) setError("Không kết nối được tới máy chủ luyện tập.");
    } finally {
      setCreating(false);
    }
  }

  async function handleSubmit(question: PracticeQuestion) {
    if (!session || submittingId) return;
    const responseText = (drafts[question.id] ?? "").trim();
    if (!responseText) return;

    setSubmittingId(question.id);
    setError(null);
    try {
      const { data: result } = await submitPracticeAnswer(session.id, question.id, responseText);
      if (!result) {
        setError("Chưa gửi được câu trả lời. Vui lòng kiểm tra lại nội dung.");
        return;
      }
      setResults((prev) => ({ ...prev, [question.id]: result }));
    } catch (error) {
      if (!(error instanceof UnauthorizedError)) setError("Lỗi kết nối khi chấm bài.");
    } finally {
      setSubmittingId(null);
    }
  }

  const answeredCount = session ? Object.keys(results).length : 0;
  const totalCount = session?.questions.length ?? 0;

  return (
    <div className="grid gap-5">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-app-border bg-app-surface p-5 sm:p-6" aria-labelledby="practice-session-title">
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-app-study-gold text-section text-app-study-gold-ink"><ThunderboltOutlined /></span>
          <div className="grid gap-1">
            <h2 id="practice-session-title" className="text-section font-semibold">Phiên luyện tập</h2>
            <p className="text-caption text-app-muted">Làm bài trắc nghiệm, điền từ và luyện viết trong cùng một lượt.</p>
          </div>
        </div>
        <TextButton
          label={session ? "Tạo phiên mới" : "Bắt đầu luyện tập"}
          variant="primary"
          size="large"
          loading={creating}
          disabled={!hydrated}
          onClick={startSession}
        />
      </section>

      {error && <Alert type="error" showIcon title={error} />}

      {session && (
        <section className="grid gap-4" aria-label="Danh sách câu hỏi">
          <div className="grid gap-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-app-muted">
              <span className="tabular-nums">Đã hoàn thành {answeredCount} / {totalCount} câu</span>
              <span>Công cụ AI <strong className="text-app-ink">{session.aiProvider}</strong></span>
            </div>
            <Progress percent={totalCount > 0 ? (answeredCount / totalCount) * 100 : 0} showInfo={false} />
          </div>

          {session.questions.map((question) => {
            const result = results[question.id];
            const draft = drafts[question.id] ?? "";
            const isSaving = submittingId === question.id;

            return (
              <article
                key={question.id}
                className="grid gap-4 rounded-3xl border border-app-border bg-app-surface p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-caption font-semibold text-app-primary">
                    Câu {question.position} · {PRACTICE_QUESTION_LABELS[question.type]}
                  </span>
                  <span className={`rounded-full px-3 py-1 text-caption font-semibold ${question.source === "AI" ? "bg-app-study-mint text-app-primary" : "bg-app-canvas text-app-muted"}`}>
                    {question.source === "AI" ? "Tạo bằng AI" : "Tạo theo quy tắc"}
                  </span>
                </div>

                <h2 className="text-section font-semibold text-app-ink wrap-anywhere">{question.prompt}</h2>

                {question.type === "MULTIPLE_CHOICE" && question.options && (
                  <Radio.Group
                    value={draft || undefined}
                    onChange={(event) => setDrafts((prev) => ({ ...prev, [question.id]: String(event.target.value) }))}
                    className="grid gap-2"
                  >
                    {question.options.map((option, optionIndex) => (
                      <div key={option} className="rounded-xl border border-app-border bg-app-canvas px-3 py-2">
                        <Radio value={String(optionIndex)} className="w-full text-body">
                          {option}
                        </Radio>
                      </div>
                    ))}
                  </Radio.Group>
                )}

                {question.type === "FILL_IN_BLANK" && (
                  <TextInput
                    size="large"
                    placeholder="Nhập chữ Hán còn thiếu..."
                    value={draft}
                    onChange={(event) => setDrafts((prev) => ({ ...prev, [question.id]: event.target.value }))}
                  />
                )}

                {question.type === "WRITING" && (
                  <div className="grid gap-3">
                    {question.rubric && (
                      <div className="rounded-xl border border-app-border bg-app-accent-surface p-3 text-caption text-app-muted">
                        <p className="font-semibold text-app-ink">Tiêu chí chấm:</p>
                        <ul className="mt-1 list-disc pl-5">
                          {question.rubric.criteria.map((criterion) => (
                            <li key={criterion}>{criterion}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <TextAreaInput
                      rows={4}
                      placeholder="Viết đoạn văn tiếng Trung của bạn tại đây..."
                      value={draft}
                      onChange={(event) => setDrafts((prev) => ({ ...prev, [question.id]: event.target.value }))}
                    />
                  </div>
                )}

                <div className="flex justify-end">
                  <TextButton
                    label="Kiểm tra đáp án"
                    variant="primary"
                    loading={isSaving}
                    disabled={!draft.trim() || Boolean(submittingId && !isSaving)}
                    onClick={() => handleSubmit(question)}
                  />
                </div>

                {result && (
                  <Alert
                    type={result.score > 0 ? "success" : "warning"}
                    showIcon
                    title={`Điểm: ${result.score} / ${result.maxScore} (${result.gradedBy === "AI" ? "Chấm bởi AI" : "Chấm Rule-based"})`}
                    description={result.feedback}
                  />
                )}
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
