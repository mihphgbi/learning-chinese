"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAdminToken } from "./use-admin-token";

export function useAdminPageData<T>(load: (signal: AbortSignal) => Promise<T | null>) {
  const router = useRouter();
  const token = useAdminToken();
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ load: typeof load; token: string; data: T | null }>();

  useEffect(() => {
    if (!token) {
      router.replace("/login");
      return;
    }
    const controller = new AbortController();
    void load(controller.signal)
      .catch(() => null)
      .then((data: T | null) => {
        if (!controller.signal.aborted) setResult({ load, token, data });
      });
    return () => controller.abort();
  }, [load, revision, router, token]);

  return {
    data: result?.load === load && result.token === token ? result.data : undefined,
    refresh: () => setRevision((value) => value + 1),
  };
}
