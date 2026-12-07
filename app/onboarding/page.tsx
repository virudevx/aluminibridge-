import { Suspense } from "react";
import type { Metadata } from "next";
import { DemoNotice } from "@/components/layout/DemoNotice";
import { PageShell } from "@/components/layout/PageShell";
import { LoadingState } from "@/components/ui/LoadingState";
import { OnboardingWizard } from "@/components/forms/OnboardingWizard";

export const metadata: Metadata = {
  title: "Student Onboarding",
  description:
    "Create your student matching profile or load the demo student profile to receive ranked, explainable alumni matches.",
};

export default function OnboardingPage() {
  return (
    <PageShell className="space-y-6">
      <DemoNotice />
      <Suspense
        fallback={<LoadingState label="Loading onboarding wizard..." cards={2} />}
      >
        <OnboardingWizard />
      </Suspense>
    </PageShell>
  );
}
