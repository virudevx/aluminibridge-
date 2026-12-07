"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  MapPin,
  MessageSquareText,
  ShieldCheck,
} from "lucide-react";
import { DEMO_STUDENT_PREFERENCES } from "@/lib/demo-data/student";
import { removeSavedMatch, upsertSavedMatch } from "@/lib/data/browser-store";
import {
  useIsHydrated,
  useSavedMatches,
  useStoredStudentPreferences,
} from "@/lib/data/use-browser-store";
import {
  OBJECTIVE_LABELS,
  type MatchResponse,
  type PublicAlumniProfile,
  type RankedMatch,
  type StudentPreferences,
} from "@/lib/types/domain";
import { getInitials } from "@/lib/utils";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonLinkClass } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { LoadingState } from "@/components/ui/LoadingState";
import { SkillChip } from "@/components/ui/SkillChip";
import { Toast } from "@/components/ui/Toast";
import { ScoreBreakdownPanel } from "@/components/matches/ScoreBreakdownPanel";

const SharedContextGraph = dynamic(
  () =>
    import("@/components/graph/SharedContextGraph").then((mod) => mod.SharedContextGraph),
  {
    ssr: false,
    loading: () => <LoadingState label="Loading shared-context graph..." cards={1} />,
  }
);

export function MatchDetailView({ alumni }: { alumni: PublicAlumniProfile }) {
  const isHydrated = useIsHydrated();
  if (!isHydrated) {
    return <LoadingState label="Loading match details..." cards={2} />;
  }
  return <MatchDetailViewInner alumni={alumni} />;
}

function MatchDetailViewInner({ alumni }: { alumni: PublicAlumniProfile }) {
  const savedMatches = useSavedMatches();
  const storedPreferences = useStoredStudentPreferences();
  const preferences: StudentPreferences = storedPreferences ?? DEMO_STUDENT_PREFERENCES;
  const [match, setMatch] = useState<RankedMatch | null>(null);
  const [weights, setWeights] = useState<MatchResponse["meta"]["weights"] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const isSaved = savedMatches.some((item) => item.alumniId === alumni.id);
  const remainingSlots = Math.max(0, alumni.monthlyCapacity - alumni.currentRequests);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const res = await fetch("/api/matches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: preferences.fullName,
            campusName: preferences.campusName,
            department: preferences.department,
            graduationYear: preferences.graduationYear,
            skills: preferences.skills,
            targetCompanies: preferences.targetCompanies,
            targetRoles: preferences.targetRoles,
            preferredCities: preferences.preferredCities,
            objective: preferences.objective,
            introduction: preferences.introduction,
            limit: 20,
          }),
        });

        const payload = (await res.json()) as MatchResponse;
        if (!active) return;

        if (!res.ok) {
          setErrorMessage("Could not compute compatibility breakdown for this alumnus.");
        } else {
          const found =
            payload.matches.find((item) => item.alumniId === alumni.id) ?? null;
          setMatch(found);
          setWeights(payload.meta.weights);
          setErrorMessage(null);
        }
      } catch {
        if (active) {
          setErrorMessage("Could not load match compatibility right now.");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [alumni.id, preferences]);

  const handleToggleSave = async () => {
    if (!match) return;
    if (isSaved) {
      removeSavedMatch(alumni.id);
      setToastMessage(`Removed ${alumni.fullName} from saved connections.`);
      return;
    }

    upsertSavedMatch({
      alumniId: alumni.id,
      alumniName: alumni.fullName,
      alumniCompany: alumni.company,
      alumniRole: alumni.jobTitle,
      alumniCity: alumni.city,
      score: match.score,
      breakdown: match.breakdown,
      reasons: match.reasons,
      sharedSkills: match.sharedSkills,
      status: "saved",
    });

    try {
      await fetch("/api/interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentProfileId: preferences.profileId || "demo-student",
          alumniId: alumni.id,
          score: match.score,
          status: "saved",
          breakdown: match.breakdown,
          reasons: match.reasons,
          sharedSkills: match.sharedSkills,
        }),
      });
    } catch {
      // Local store updated cleanly
    }

    setToastMessage(`Saved ${alumni.fullName} to your connection tracker.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/matches" className={buttonLinkClass("outline", "sm")}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Matches
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {match ? (
            <Button
              variant={isSaved ? "secondary" : "outline"}
              size="sm"
              onClick={handleToggleSave}
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                  Saved
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                  Save Match
                </>
              )}
            </Button>
          ) : null}

          <Link
            href={`/outreach/${alumni.id}`}
            className={buttonLinkClass("primary", "sm")}
          >
            <MessageSquareText className="h-4 w-4" aria-hidden="true" />
            Draft Outreach Message
          </Link>
        </div>
      </div>

      {/* Header Profile Summary */}
      <Card>
        <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-base font-bold text-white">
              {getInitials(alumni.fullName)}
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
                  {alumni.fullName}
                </h1>
                {alumni.isDemo ? <Badge tone="neutral">Fictional Demo</Badge> : null}
                {alumni.isAvailable && remainingSlots > 0 ? (
                  <Badge tone="success">
                    {remainingSlots}/{alumni.monthlyCapacity} monthly slots open
                  </Badge>
                ) : (
                  <Badge tone="warning">Currently at capacity or unavailable</Badge>
                )}
              </div>
              <p className="text-base font-medium text-[#111827]">
                {alumni.jobTitle} · {alumni.company}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {alumni.city}
                  {alumni.isRemoteOpen ? " (Remote mentoring open)" : ""}
                </span>
                <span>
                  {alumni.department} · Class of {alumni.graduationYear}
                </span>
                <span>{alumni.campusName}</span>
              </div>
              <p className="pt-1 text-sm text-[#475569]">{alumni.bio}</p>
            </div>
          </div>

          {match ? (
            <div className="shrink-0 rounded-2xl border border-teal-200 bg-teal-50 px-5 py-3 text-center">
              <p className="text-3xl font-bold leading-none text-[#0F766E]">
                {match.score}
              </p>
              <p className="mt-1 text-xs font-medium text-[#0F766E]">Match Score / 100</p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {isLoading ? (
        <LoadingState
          label="Generating explanation and shared-context graph..."
          cards={2}
        />
      ) : null}

      {errorMessage ? (
        <Alert variant="error" title="Compatibility error">
          <p>{errorMessage}</p>
        </Alert>
      ) : null}

      {!isLoading && !errorMessage && match && weights ? (
        <>
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Score Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <ScoreBreakdownPanel breakdown={match.breakdown} weights={weights} />
                <div className="border-t border-slate-100 pt-3">
                  <p className="mb-2 text-xs font-semibold text-[#0F172A]">
                    Why this match was selected:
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
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Skills &amp; Help Topics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#475569]">
                    Alumni skills (highlighted = shared with your profile)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {alumni.skills.map((skill) => {
                      const isShared = match.sharedSkills.some(
                        (s) => s.toLowerCase() === skill.toLowerCase()
                      );
                      return (
                        <SkillChip key={skill} label={skill} highlighted={isShared} />
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#475569]">
                    Topics this alumnus opted in to help with
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {alumni.helpTopics.map((topic) => (
                      <Badge key={topic} tone="blue">
                        {OBJECTIVE_LABELS[topic]}
                      </Badge>
                    ))}
                  </div>
                </div>

                <Alert variant="info" title="Responsible Contacting Guidance">
                  <div className="flex items-start gap-2 text-xs">
                    <ShieldCheck
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]"
                      aria-hidden="true"
                    />
                    <p>
                      Mention your shared campus and one specific skill or role question.
                      Avoid immediately requesting a referral—ask for brief perspective or
                      readiness feedback first.
                    </p>
                  </div>
                </Alert>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent>
              <SharedContextGraph
                studentName={preferences.fullName}
                studentContext={`${preferences.department} '${String(
                  preferences.graduationYear
                ).slice(-2)}`}
                alumniName={alumni.fullName}
                alumniContext={`${alumni.jobTitle} · ${alumni.company}`}
                paths={match.graphPaths}
              />
            </CardContent>
          </Card>
        </>
      ) : null}

      {!isLoading && !errorMessage && !match ? (
        <Alert variant="warning" title="Unavailable for matching">
          <p>
            This alumnus is currently unavailable or at monthly request capacity, so a
            live match ranking was not generated. Please explore other recommended
            matches.
          </p>
        </Alert>
      ) : null}

      <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
    </div>
  );
}
