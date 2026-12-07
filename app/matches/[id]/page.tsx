import { Suspense } from "react";
import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { LoadingState } from "@/components/ui/LoadingState";
import { buttonLinkClass } from "@/components/ui/Button";

async function MatchDetailBody({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Match Detail — {id}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-[#475569]">
        <p>Score breakdown and shared-context graph will render here in Phase 5.</p>
        <Link href="/matches" className={buttonLinkClass("outline", "sm")}>
          Back to Matches
        </Link>
      </CardContent>
    </Card>
  );
}

export default function MatchDetailPlaceholderPage(
  props: PageProps<"/matches/[id]">
) {
  return (
    <PageShell>
      <Suspense fallback={<LoadingState label="Loading match detail..." cards={1} />}>
        <MatchDetailBody params={props.params} />
      </Suspense>
    </PageShell>
  );
}
