"use client";

import { useEffect, useSyncExternalStore } from "react";
import { getLearnerSigningIn, hasLearnerSession, loadLearnerSession, subscribeToLearner } from "@/services/auth/session";

export function useLearnerSession() {
  useEffect(loadLearnerSession, []);
  return useSyncExternalStore(subscribeToLearner, hasLearnerSession, () => undefined);
}

export function useLearnerSigningIn() {
  return useSyncExternalStore(subscribeToLearner, getLearnerSigningIn, () => false);
}
