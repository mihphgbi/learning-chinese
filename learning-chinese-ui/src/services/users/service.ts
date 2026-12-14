import { jsonPost } from "../http/client";
import { learnerRequest, readLearnerData } from "../http/learner-api";
import type { Profile, UserLevel } from "./types";

export function updateLearnerLevel(levelId: number) {
  return learnerRequest("/api/users/me/level", jsonPost({ levelId }));
}

export function getLearnerProfile(signal: AbortSignal) {
  return readLearnerData<Profile>("/api/users/me", { signal });
}

export function getUserLevels(signal: AbortSignal) {
  return readLearnerData<UserLevel[]>("/api/users/levels", { signal });
}
