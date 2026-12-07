import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAlumniRepository } from "@/lib/data/repository";
import { DemoNotice } from "@/components/layout/DemoNotice";
import { PageShell } from "@/components/layout/PageShell";
import { LoadingState } from "@/components/ui/LoadingState";
import { MatchDetailView } from "@/components/matches/MatchDetailView";

export const metadata: Metadata = {
  title: "Match Detail & Shared-Context Graph",
  description:
    "Inspect score breakdown, shared-context graph paths, and responsible outreach guidance.",
};

async function MatchDetailLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const repo = getAlumniRepository();
  const alumni = await repo.getPublicAlumniById(id);

  if (!alumni) {
    notFound();
  }

  return <MatchDetailView alumni={alumni} />;
}

export default function MatchDetailPage(props: PageProps<"/matches/[id]">) {
  return (
    <PageShell className="space-y-6">
      <DemoNotice />
      <Suspense
        fallback={<LoadingState label="Loading alumni match details..." cards={2} />}
      >
        <MatchDetailLoader params={props.params} />
      </Suspense>
    </PageShell>
  );
}
