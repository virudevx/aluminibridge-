import { Suspense } from "react";
import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { LoadingState } from "@/components/ui/LoadingState";
import { buttonLinkClass } from "@/components/ui/Button";

async function OutreachBody({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Outreach Composer — {id}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-[#475569]">
        <p>Personalised deterministic outreach drafts will render here in Phase 6.</p>
        <Link href="/matches" className={buttonLinkClass("outline", "sm")}>
          Back to Matches
        </Link>
      </CardContent>
    </Card>
  );
}

export default function OutreachPlaceholderPage(
  props: PageProps<"/outreach/[id]">
) {
  return (
    <PageShell>
      <Suspense fallback={<LoadingState label="Loading outreach composer..." cards={1} />}>
        <OutreachBody params={props.params} />
      </Suspense>
    </PageShell>
  );
}
