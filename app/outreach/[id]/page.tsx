import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAlumniRepository } from "@/lib/data/repository";
import { DemoNotice } from "@/components/layout/DemoNotice";
import { PageShell } from "@/components/layout/PageShell";
import { LoadingState } from "@/components/ui/LoadingState";
import { OutreachComposer } from "@/components/outreach/OutreachComposer";

export const metadata: Metadata = {
  title: "Outreach Composer",
  description:
    "Generate, edit, and copy respectful guidance-first outreach drafts grounded in shared campus context.",
};

async function OutreachLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const repo = getAlumniRepository();
  const alumni = await repo.getPublicAlumniById(id);

  if (!alumni) {
    notFound();
  }

  return <OutreachComposer alumni={alumni} />;
}

export default function OutreachPage(props: PageProps<"/outreach/[id]">) {
  return (
    <PageShell className="space-y-6">
      <DemoNotice />
      <Suspense
        fallback={<LoadingState label="Loading outreach composer..." cards={2} />}
      >
        <OutreachLoader params={props.params} />
      </Suspense>
    </PageShell>
  );
}
