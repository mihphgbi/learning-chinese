"use client";

import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { ServiceUnavailable } from "@/components/common/feedback/service-unavailable";
import { HOME_PATH } from "@/constants/paths";
import { PracticeLevelContext } from "./practice-level";
import { useLearnerData } from "@/hooks/use-learner-data";
import { getLearnerProfile } from "@/services/users/service";

export default function PracticeLayout({ children }: { children: ReactNode }) {
  const { data: profile } = useLearnerData(getLearnerProfile);
  if (profile === undefined) return null;
  if (!profile) return <ServiceUnavailable />;
  if (!profile.level) redirect(HOME_PATH);

  return <PracticeLevelContext.Provider value={profile.level}>{children}</PracticeLevelContext.Provider>;
}
