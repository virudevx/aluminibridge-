import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { buttonLinkClass } from "@/components/ui/Button";

export default function AlumniJoinPlaceholderPage() {
  return (
    <PageShell>
      <Card>
        <CardHeader>
          <CardTitle>Alumni Opt-In</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-[#475569]">
          <p>
            Consent-based alumni onboarding with monthly request capacity controls will be enabled
            once the core student workflow is verified.
          </p>
          <Link href="/" className={buttonLinkClass("outline", "sm")}>
            Back to Home
          </Link>
        </CardContent>
      </Card>
    </PageShell>
  );
}
