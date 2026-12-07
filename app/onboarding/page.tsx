import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { buttonLinkClass } from "@/components/ui/Button";

export default function OnboardingPlaceholderPage() {
  return (
    <PageShell>
      <Card>
        <CardHeader>
          <CardTitle>Student Matching Onboarding</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-[#475569]">
          <p>
            Multi-step student preference onboarding will be connected in Phase 3 after demo data
            persistence is set up.
          </p>
          <Link href="/" className={buttonLinkClass("outline", "sm")}>
            Back to Home
          </Link>
        </CardContent>
      </Card>
    </PageShell>
  );
}
