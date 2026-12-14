import { jsonPost } from "../http/client";
import { readLearnerData } from "../http/learner-api";
import type { PracticeAnswerResult, PracticeSession } from "./types";

export function createPracticeSession(includeWriting = true) {
  return readLearnerData<PracticeSession>("/api/practice/sessions", jsonPost({ includeWriting }));
}

export function submitPracticeAnswer(sessionId: string, questionId: string, responseText: string) {
  return readLearnerData<PracticeAnswerResult>(`/api/practice/sessions/${encodeURIComponent(sessionId)}/answers`, jsonPost({
    questionId: Number(questionId),
    response: responseText,
  }));
}
