import { readLearnerData } from "../http/learner-api";
import type { LessonCatalog, VocabularyDeck } from "./types";

export function getLessonCatalog(signal: AbortSignal) {
  return readLearnerData<LessonCatalog>("/api/lessons", { signal });
}

export function getLessonVocabulary(lessonId: string, signal: AbortSignal) {
  return readLearnerData<VocabularyDeck>(`/api/lessons/${encodeURIComponent(lessonId)}/vocabulary`, { signal });
}
