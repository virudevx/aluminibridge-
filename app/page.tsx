import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { PageShell } from "@/components/layout/PageShell";
import { Badge } from "@/components/ui/Badge";
import { buttonLinkClass } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { SkillChip } from "@/components/ui/SkillChip";
import { Alert } from "@/components/ui/Alert";

const STEPS = [
  {
    step: "1",
    title: "Share your target context",
    description:
      "Enter your target companies, roles, current skills, city preferences, and what kind of guidance you are seeking.",
    icon: Sparkles,
  },
  {
    step: "2",
    title: "Review explainable rankings",
    description:
      "See up to five opted-in alumni ranked with a transparent 0–100 score breakdown and a shared-context graph.",
    icon: GitBranch,
  },
  {
    step: "3",
    title: "Send guidance-first outreach",
    description:
      "Generate an editable message grounded in real shared context, ask a focused question, and track replies.",
    icon: MessageSquareText,
  },
];

export default function HomePage() {
  return (
    <PageShell className="space-y-12 py-10 sm:py-14">
      <section className="grid gap-8 lg:grid-cols-12 lg:items-center">
        <div className="space-y-6 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="navy">Campus Vertical</Badge>
            <Badge tone="teal">Deterministic &amp; Explainable Matching</Badge>
          </div>

          <div className="space-y-4">
            <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl lg:text-5xl">
              Turn a static campus alumni list into an explainable career-introduction
              network.
            </h1>
            <p className="max-w-2xl text-base text-[#475569] sm:text-lg">
              Students often know alumni work at target companies, yet get stuck sending
              cold &ldquo;Please refer me&rdquo; messages. AlumniBridge matches students
              with opted-in alumni using company, role, skill, location, and goal
              alignment—and explains every recommendation transparently.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/onboarding" className={buttonLinkClass("primary", "lg")}>
              Find My Alumni Matches
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/onboarding?demo=1" className={buttonLinkClass("outline", "lg")}>
              Try Demo
            </Link>
          </div>

          <p className="text-xs text-[#475569]">
            No sign-up required for Demo Mode. Works 100% deterministically without
            relying on an external AI API.
          </p>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs shadow-xs">
            <p className="font-semibold text-[#0F172A]">Judge 30-Second Quick-Start:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Link
                href="/onboarding?demo=1"
                className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-1 font-medium text-[#1D4ED8] hover:underline"
              >
                1. Instant Demo Match
              </Link>
              <Link
                href="/saved"
                className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 font-medium text-[#0F172A] hover:underline"
              >
                2. Outreach Tracker
              </Link>
              <Link
                href="/alumni/join"
                className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 font-medium text-[#0F172A] hover:underline"
              >
                3. Alumni Consent Form
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 font-medium text-[#0F172A] hover:underline"
              >
                4. Method &amp; Privacy
              </Link>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <Card className="border-slate-200 shadow-sm">
            <CardContent className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0F172A] text-sm font-semibold text-white">
                    RD
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-[#111827]">Example Match Card</p>
                      <Badge tone="neutral">Illustrative</Badge>
                    </div>
                    <p className="text-sm text-[#475569]">
                      Frontend Engineer · Microsoft India · Pune
                    </p>
                  </div>
                </div>
                <div className="rounded-xl bg-teal-50 px-3 py-1.5 text-center border border-teal-200">
                  <p className="text-lg font-bold leading-none text-[#0F766E]">87</p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#0F766E]">/ 100</p>
                </div>
              </div>

              <div className="space-y-1.5 rounded-lg bg-slate-50 p-3 text-xs text-[#111827]">
                <p className="font-semibold text-[#0F172A]">
                  Why this match was ranked #1:
                </p>
                <ul className="space-y-1 text-[#475569]">
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-[#15803D]"
                      aria-hidden="true"
                    />
                    Works at one of your target companies (Microsoft)
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-[#15803D]"
                      aria-hidden="true"
                    />
                    Shares 3 skills: React, TypeScript, SQL
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-[#15803D]"
                      aria-hidden="true"
                    />
                    Available for interview preparation (2/3 slots left)
                  </li>
                </ul>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <SkillChip label="React" highlighted />
                <SkillChip label="TypeScript" highlighted />
                <SkillChip label="SQL" highlighted />
              </div>

              <p className="text-xs text-[#475569]">
                Shared-context paths: Student → React → Alumnus · Student → Pune → Alumnus
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section aria-labelledby="how-it-works-heading" className="space-y-5">
        <div className="space-y-1">
          <h2
            id="how-it-works-heading"
            className="text-2xl font-bold tracking-tight text-[#0F172A]"
          >
            How AlumniBridge works
          </h2>
          <p className="text-sm text-[#475569]">
            Designed for students seeking clarity and alumni who want respectful, relevant
            outreach.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step}>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-sm font-bold text-[#1D4ED8]">
                      {item.step}
                    </span>
                    <Icon className="h-5 w-5 text-[#0D9488]" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-[#111827]">{item.title}</h3>
                  <p className="text-sm text-[#475569]">{item.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Alert variant="info" title="Privacy, Consent &amp; Fictional Demo Notice">
          <p>
            Only opted-in, available alumni below their monthly request capacity are
            matched. All profiles shown in Demo Mode are fictional and used only to
            demonstrate the workflow—no private emails or phone numbers are ever exposed.
          </p>
        </Alert>

        <Card>
          <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                <UserCheck className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
                Are you an alumnus willing to mentor?
              </div>
              <p className="text-xs text-[#475569]">
                Set your help topics, monthly capacity cap, and visibility consent in two
                minutes.
              </p>
            </div>
            <Link
              href="/alumni/join"
              className={buttonLinkClass("outline", "sm", "shrink-0")}
            >
              <ShieldCheck className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
              Join as Alumni
            </Link>
          </CardContent>
        </Card>
      </section>
    </PageShell>
  );
}
