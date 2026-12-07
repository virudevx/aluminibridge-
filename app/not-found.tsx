import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";
import { EmptyState } from "@/components/ui/EmptyState";
import { buttonLinkClass } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <PageShell>
      <EmptyState
        title="Page not found"
        description="The AlumniBridge page or match record you requested could not be found."
        action={
          <>
            <Link href="/" className={buttonLinkClass("primary")}>
              Go to home
            </Link>
            <Link href="/matches" className={buttonLinkClass("outline")}>
              View matches
            </Link>
          </>
        }
      />
    </PageShell>
  );
}
