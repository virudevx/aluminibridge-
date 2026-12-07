"use client";

import Link from "next/link";
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MapPin,
  MessageSquareText,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { useState } from "react";
import {
  OBJECTIVE_LABELS,
  type RankedMatch,
  type ScoreWeights,
} from "@/lib/types/domain";
import { getInitials } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonLinkClass } from "@/components/ui/Button";
import { Card, CardContent, CardFooter } from "@/components/ui/Card";
import { SkillChip } from "@/components/ui/SkillChip";
import { ScoreBreakdownPanel } from "@/components/matches/ScoreBreakdownPanel";

export function MatchCard({
  match,
  rank,
  weights,
  isSaved,
  feedbackValue,
  onToggleSave,
  onFeedback,
}: {
  match: RankedMatch;
  rank: number;
  weights: ScoreWeights;
  isSaved: boolean;
  feedbackValue?: boolean;
  onToggleSave: (match: RankedMatch) => void;
  onFeedback: (alumniId: string, isRelevant: boolean) => void;
}) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const { alumni } = match;
  const remainingSlots = Math.max(0, alumni.monthlyCapacity - alumni.currentRequests);

  const scoreTone =
    match.score >= 75 ? "teal" : match.score >= 45 ? "blue" : "warning";

  return (
    <Card className="transition-shadow hover:shadow-sm">
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-sm font-bold text-white">
              {getInitials(alumni.fullName)}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#475569]">
                  #{rank}
                </span>
                <h2 className="text-lg font-semibold text-[#111827]">
                  {alumni.fullName}
                </h2>
                {alumni.isDemo ? <Badge tone="neutral">Fictional Demo</Badge> : null}
                {match.isClosestFallback ? (
                  <Badge tone="warning">Closest available match</Badge>
                ) : null}
              </div>

              <p className="text-sm font-medium text-[#111827]">
                {alumni.jobTitle} · {alumni.company}
              </p>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {alumni.city}
                  {alumni.isRemoteOpen && alumni.city.toLowerCase() !== "remote"
                    ? " (Remote open)"
                    : ""}
                </span>
                <span>
                  {alumni.department} · Class of {alumni.graduationYear}
                </span>
                <span className="font-medium text-[#15803D]">
                  {remainingSlots}/{alumni.monthlyCapacity} monthly slots open
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start">
            <div
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-center"
              aria-label={`Compatibility score ${match.score} out of 100`}
            >
              <div className="flex items-baseline justify-center gap-1">
                <span className="text-2xl font-bold leading-none text-[#0F172A]">
                  {match.score}
                </span>
                <span className="text-xs font-medium text-[#475569]">/ 100</span>
              </div>
              <div className="mt-1">
                <Badge tone={scoreTone}>
                  {match.score >= 75
                    ? "Strong match"
                    : match.score >= 45
                    ? "Relevant match"
                    : "Closest match"}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
          <p className="text-xs font-semibold text-[#0F172A]">
            Why this alumnus was recommended:
          </p>
          <ul className="space-y-1.5 text-sm text-[#111827]">
            {match.reasons.map((reason) => (
              <li key={reason} className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]"
                  aria-hidden="true"
                />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#475569]">
              Shared skills ({match.sharedSkills.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {match.sharedSkills.length > 0 ? (
                match.sharedSkills.map((skill) => (
                  <SkillChip key={skill} label={skill} highlighted />
                ))
              ) : (
                <span className="text-xs text-[#475569]">
                  No direct skill overlap; matched via role/context.
                </span>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#475569]">
              Available help topics
            </p>
            <div className="flex flex-wrap gap-1.5">
              {alumni.helpTopics.map((topic) => (
                <Badge key={topic} tone="blue">
                  {OBJECTIVE_LABELS[topic]}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setShowBreakdown((v) => !v)}
            aria-expanded={showBreakdown}
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
          >
            {showBreakdown ? (
              <>
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
                Hide score breakdown
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
                Show score breakdown
              </>
            )}
          </button>

          {showBreakdown ? (
            <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3.5">
              <ScoreBreakdownPanel
                breakdown={match.breakdown}
                weights={weights}
                compact
              />
            </div>
          ) : null}
        </div>
      </CardContent>

      <CardFooter className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/matches/${alumni.id}`}
            className={buttonLinkClass("primary", "sm")}
          >
            View Match &amp; Graph
          </Link>
          <Link
            href={`/outreach/${alumni.id}`}
            className={buttonLinkClass("outline", "sm")}
          >
            <MessageSquareText className="h-4 w-4" aria-hidden="true" />
            Draft Message
          </Link>
          <Button
            variant={isSaved ? "secondary" : "outline"}
            size="sm"
            onClick={() => onToggleSave(match)}
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                Saved
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4" aria-hidden="true" />
                Save
              </>
            )}
          </Button>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-[#475569]">
          <span>Match quality:</span>
          <button
            type="button"
            onClick={() => onFeedback(alumni.id, true)}
            aria-pressed={feedbackValue === true}
            aria-label={`Mark ${alumni.fullName} as relevant`}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
              feedbackValue === true
                ? "border-green-300 bg-green-50 text-[#15803D]"
                : "border-slate-200 bg-white text-[#475569] hover:bg-slate-100"
            }`}
          >
            <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
            Relevant
          </button>
          <button
            type="button"
            onClick={() => onFeedback(alumni.id, false)}
            aria-pressed={feedbackValue === false}
            aria-label={`Mark ${alumni.fullName} as not relevant`}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
              feedbackValue === false
                ? "border-red-300 bg-red-50 text-[#B91C1C]"
                : "border-slate-200 bg-white text-[#475569] hover:bg-slate-100"
            }`}
          >
            <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
            Not relevant
          </button>
        </div>
      </CardFooter>
    </Card>
  );
}
