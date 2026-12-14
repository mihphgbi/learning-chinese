"use client";

import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { HOME_PATH } from "@/constants/paths";
import { useLearnerSession } from "@/hooks/use-learner-session";

export default function AuthLayout({ children }: { children: ReactNode }) {
  const signedIn = useLearnerSession();

  if (signedIn) redirect(HOME_PATH);
  return signedIn === false ? children : null;
}
