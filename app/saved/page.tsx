import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { buttonLinkClass } from "@/components/ui/Button";

export default function SavedPlaceholderPage() {
  return (
    <PageShell>
      <Card>
        <CardHeader>
          <CardTitle>Saved Connections</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-[#475569]">
          <p>Saved alumni matches and outreach status tracking will appear here in Phase 6.</p>
          <Link href="/matches" className={buttonLinkClass("outline", "sm")}>
            Browse Matches
          </Link>
        </CardContent>
      </Card>
    </PageShell>
  );
}
