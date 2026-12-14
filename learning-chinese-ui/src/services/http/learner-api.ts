import { renewLearnerToken } from "../auth/service";
import { withLearnerAccess } from "../auth/session";
import { request } from "./client";
import type { LearnerData } from "./types";

export function learnerRequest(path: string, init: RequestInit = {}) {
  return withLearnerAccess((token) => request(path, init, token), renewLearnerToken, init.signal);
}

export async function readLearnerData<T>(path: string, init: RequestInit): Promise<LearnerData<T>> {
  const response = await learnerRequest(path, init);
  return {
    data: response.ok ? await response.json() as T : null,
    status: response.status,
  };
}
