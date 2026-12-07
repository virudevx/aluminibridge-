import { PageShell } from "@/components/layout/PageShell";
import { LoadingState } from "@/components/ui/LoadingState";

export default function GlobalLoading() {
  return (
    <PageShell>
      <LoadingState label="Loading AlumniBridge page..." cards={3} />
    </PageShell>
  );
}
