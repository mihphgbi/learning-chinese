"use client";

import { useSyncExternalStore } from "react";
import { getAdminToken, subscribeToAdmin } from "../services/auth/session";

export function useAdminToken() {
  return useSyncExternalStore(subscribeToAdmin, getAdminToken, () => null);
}
