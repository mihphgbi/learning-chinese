"use client";

import { createContext, useContext } from "react";
import type { UserLevel } from "@/services/users/types";

export const PracticeLevelContext = createContext<UserLevel | null>(null);

export function usePracticeLevel() {
  const level = useContext(PracticeLevelContext);
  if (!level) throw new Error("usePracticeLevel must be used inside PracticeLayout");
  return level;
}
