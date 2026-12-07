"use client";

import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";
import { Alert } from "@/components/ui/Alert";
import { Button, buttonLinkClass } from "@/components/ui/Button";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const safeMessage =
    error instanceof Error && error.message
      ? "We ran into an unexpected error while loading this view."
      : "An unexpected application error occurred.";

  return (
    <PageShell>
      <div className="mx-auto max-w-xl py-8 space-y-4">
        <Alert variant="error" title="Something went wrong">
          <p>{safeMessage} Your saved demo preferences remain intact.</p>
        </Alert>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => retry()}>Try again</Button>
          <Link href="/" className={buttonLinkClass("outline")}>
            Return home
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
