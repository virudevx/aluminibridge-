import { Alert } from "@/components/ui/Alert";

export function DemoNotice({ className }: { className?: string }) {
  return (
    <Alert variant="info" className={className} title="Demo Mode — Fictional Data Notice">
      <p>
        All profiles shown in Demo Mode are fictional and are used only to demonstrate the
        application workflow. Private alumni contact details are never displayed publicly.
      </p>
    </Alert>
  );
}
