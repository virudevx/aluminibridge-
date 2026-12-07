import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-[#475569] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="font-medium text-[#111827]">
            AlumniBridge — Explainable Campus Career-Introduction Network
          </p>
          <p>
            All profiles shown in Demo Mode are fictional and are used only to
            demonstrate the application workflow. Private alumni contact details
            are never displayed publicly.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 shrink-0">
          <Link href="/onboarding" className="hover:text-[#111827] underline">
            Find Matches
          </Link>
          <Link href="/alumni/join" className="hover:text-[#111827] underline">
            Join as Alumni
          </Link>
          <Link href="/about" className="hover:text-[#111827] underline">
            Method &amp; Privacy
          </Link>
        </div>
      </div>
    </footer>
  );
}
