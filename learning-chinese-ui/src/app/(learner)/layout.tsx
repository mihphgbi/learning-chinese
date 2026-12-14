"use client";

import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { LearnerShell } from "@/components/layout/learner-shell";
import { LOGIN_PATH } from "@/constants/paths";
import { useLearnerSession } from "@/hooks/use-learner-session";

export default function LearnerLayout({ children }: { children: ReactNode }) {
  const signedIn = useLearnerSession();

  if (signedIn === false) redirect(LOGIN_PATH);
  return signedIn ? <LearnerShell>{children}</LearnerShell> : null;
}
