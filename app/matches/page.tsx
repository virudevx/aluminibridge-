import type { Metadata } from "next";
import { DemoNotice } from "@/components/layout/DemoNotice";
import { PageShell } from "@/components/layout/PageShell";
import { MatchesExplorer } from "@/components/matches/MatchesExplorer";

export const metadata: Metadata = {
  title: "Ranked Alumni Matches",
  description:
    "View ranked, opted-in alumni with transparent compatibility scores, explanations, and shared skills.",
};

export default function MatchesPage() {
  return (
    <PageShell className="space-y-6">
      <DemoNotice />
      <MatchesExplorer />
    </PageShell>
  );
}
