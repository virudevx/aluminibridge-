import type { Metadata } from "next";
import { DemoNotice } from "@/components/layout/DemoNotice";
import { PageShell } from "@/components/layout/PageShell";
import { SavedConnectionsBoard } from "@/components/outreach/SavedConnectionsBoard";

export const metadata: Metadata = {
  title: "Saved Connections",
  description:
    "Track saved alumni recommendations, prepared outreach drafts, and conversation statuses.",
};

export default function SavedPage() {
  return (
    <PageShell className="space-y-6">
      <DemoNotice />
      <SavedConnectionsBoard />
    </PageShell>
  );
}
