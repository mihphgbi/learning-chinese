import { adminUnavailableMessage } from "../../constants/backend";
import { readAdminData, requestAdmin } from "../http/client";
import type { VocabularyPageData, VocabularyUpdate } from "./types";

export function listVocabulary(page: number, signal: AbortSignal) {
  return readAdminData<VocabularyPageData>(`/api/admin/vocabulary?page=${page}`, signal);
}

export async function updateVocabulary(wordId: string, update: VocabularyUpdate) {
  const response = await requestAdmin(`/api/admin/vocabulary/${wordId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(update),
  });
  return readMutationResult(response);
}

export async function createVocabularyLesson(levelId: number, title: string) {
  const response = await requestAdmin("/api/admin/vocabulary/lessons", {
    method: "POST",
    body: new URLSearchParams({ levelId: String(levelId), title: title.trim() }),
  });
  return readMutationResult(response);
}

async function readMutationResult(response: Response) {
  const { ok, status } = response;
  if (ok || status === 401) return { ok, status, message: null };
  const problem = await response.json().catch(() => null);
  return { ok, status, message: typeof problem?.message === "string" && problem.message ? problem.message : adminUnavailableMessage };
}
