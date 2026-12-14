"use client";

import { useEffect, useState } from "react";
import { LEARNER_DATA_TIMEOUT_MS } from "@/constants/backend";
import { UnauthorizedError } from "@/services/auth/errors";
import type { LearnerData, LoadLearnerData } from "@/services/http/types";

export function useLearnerData<T>(load?: LoadLearnerData<T>) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<LearnerData<T> & { load: LoadLearnerData<T> }>();

  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(LEARNER_DATA_TIMEOUT_MS)]);
    void load(signal)
      .catch((error: unknown) => ({ status: error instanceof UnauthorizedError ? error.status : 0, data: null }))
      .then(({ status, data }) => {
        if (controller.signal.aborted) return;
        setResult({ load, status, data });
      });
    return () => controller.abort();
  }, [load, revision]);

  const current = result?.load === load ? result : undefined;
  return { data: current?.data, status: current?.status, refresh: () => setRevision((value) => value + 1) };
}
