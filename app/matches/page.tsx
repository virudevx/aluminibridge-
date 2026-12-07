import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { buttonLinkClass } from "@/components/ui/Button";

export default function MatchesPlaceholderPage() {
  return (
    <PageShell>
      <Card>
        <CardHeader>
          <CardTitle>Ranked Alumni Matches</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-[#475569]">
          <p>
            Explainable ranked recommendations will appear here once the matching engine and results
            experience are connected.
          </p>
          <Link href="/onboarding" className={buttonLinkClass("primary", "sm")}>
            Go to Onboarding
          </Link>
        </CardContent>
      </Card>
    </PageShell>
  );
}
