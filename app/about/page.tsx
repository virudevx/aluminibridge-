import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { buttonLinkClass } from "@/components/ui/Button";

export default function AboutPage() {
  return (
    <PageShell>
      <Card>
        <CardHeader>
          <CardTitle>Matching Method &amp; Privacy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-[#475569]">
          <p>
            AlumniBridge uses a deterministic, weighted scoring model across target company, role
            family, shared skills, location preference, and help-topic affinity. No sensitive
            personal attributes are ever used for scoring or filtering.
          </p>
          <Link href="/onboarding" className={buttonLinkClass("primary", "sm")}>
            Try Onboarding
          </Link>
        </CardContent>
      </Card>
    </PageShell>
  );
}
