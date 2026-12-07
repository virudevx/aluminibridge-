import type { Metadata } from "next";
import Link from "next/link";
import { WEIGHT_PRESETS } from "@/lib/matching/presets";
import { DemoNotice } from "@/components/layout/DemoNotice";
import { PageShell } from "@/components/layout/PageShell";
import { buttonLinkClass } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Method & Privacy",
  description:
    "How AlumniBridge scores and explains matches deterministically while protecting alumni privacy.",
};

export default function AboutPage() {
  return (
    <PageShell className="space-y-6">
      <DemoNotice />

      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
          Matching Method &amp; Privacy Safeguards
        </h1>
        <p className="max-w-3xl text-sm text-[#475569]">
          AlumniBridge replaces opaque directory searches with a transparent,
          consent-first matching engine that explains every score and protects alumni from
          cold mass outreach.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Deterministic Weighted Scoring</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-[#475569]">
            <p>
              Each eligible alumnus is scored from 0 to 100 across five transparent
              components:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-[#111827]">
              <li>
                <strong>Target company:</strong> exact or normalised alias match (e.g.,{" "}
                <em>Microsoft India</em> → <em>Microsoft</em>, <em>TCS</em> →{" "}
                <em>Tata Consultancy Services</em>).
              </li>
              <li>
                <strong>Role relevance:</strong> exact title (1.0), same role family
                (0.8), or related role family (0.5).
              </li>
              <li>
                <strong>Skill overlap:</strong> normalised Jaccard similarity with alias
                mapping (e.g., <em>React.js</em> → <em>React</em>, <em>JS</em> →{" "}
                <em>JavaScript</em>).
              </li>
              <li>
                <strong>City / remote preference:</strong> exact city, remote match, or
                broad region proximity.
              </li>
              <li>
                <strong>Affinity &amp; help topics:</strong> department, graduation
                window, requested objective match, and campus context.
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Consent, Capacity &amp; Responsible Matching</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-[#475569]">
            <p>Before scoring, the engine strictly excludes alumni who:</p>
            <ul className="list-disc pl-5 space-y-1 text-[#111827]">
              <li>Have not explicitly opted in or verified their profile</li>
              <li>Have paused availability or marked visibility as hidden</li>
              <li>Have reached their monthly student request capacity</li>
            </ul>
            <p className="pt-1">
              AlumniBridge <strong>never</strong> scores or filters by religion, caste,
              gender, ethnicity, disability, or political views. Only career-relevant,
              consented fields are evaluated, and private emails or contact methods are
              never returned in public views.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Objective-Specific Weight Presets</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs font-semibold text-[#475569]">
              <tr>
                <th scope="col" className="py-2 pr-4">
                  Preset
                </th>
                <th scope="col" className="py-2 pr-4">
                  Company
                </th>
                <th scope="col" className="py-2 pr-4">
                  Role
                </th>
                <th scope="col" className="py-2 pr-4">
                  Skills
                </th>
                <th scope="col" className="py-2 pr-4">
                  Location
                </th>
                <th scope="col" className="py-2">
                  Affinity
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.values(WEIGHT_PRESETS).map((preset) => (
                <tr key={preset.id}>
                  <td className="py-2.5 pr-4 font-medium text-[#111827]">
                    {preset.label}
                  </td>
                  <td className="py-2.5 pr-4">{preset.weights.company}</td>
                  <td className="py-2.5 pr-4">{preset.weights.role}</td>
                  <td className="py-2.5 pr-4">{preset.weights.skills}</td>
                  <td className="py-2.5 pr-4">{preset.weights.location}</td>
                  <td className="py-2.5">{preset.weights.affinity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Link href="/onboarding?demo=1" className={buttonLinkClass("primary")}>
          Try Demo Workflow
        </Link>
        <Link href="/alumni/join" className={buttonLinkClass("outline")}>
          Join as Alumni
        </Link>
      </div>
    </PageShell>
  );
}
