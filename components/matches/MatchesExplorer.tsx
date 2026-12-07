"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Edit3, Plus, RefreshCw, Search, Sparkles } from "lucide-react";
import {
  loadDemoStudentPreferences,
  removeSavedMatch,
  saveMatchFeedback,
  saveStudentPreferences,
  upsertSavedMatch,
} from "@/lib/data/browser-store";
import {
  useIsHydrated,
  useMatchFeedback,
  useSavedMatches,
  useStoredStudentPreferences,
} from "@/lib/data/use-browser-store";
import { WEIGHT_PRESETS } from "@/lib/matching/presets";
import {
  OBJECTIVE_LABELS,
  type MatchResponse,
  type RankedMatch,
  type StudentPreferences,
  type WeightPresetId,
} from "@/lib/types/domain";
import { calculateProfileCompleteness } from "@/lib/validation/completeness";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonLinkClass } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SelectInput, TextInput } from "@/components/ui/Field";
import { LoadingState } from "@/components/ui/LoadingState";
import { Toast } from "@/components/ui/Toast";
import { MatchCard } from "@/components/matches/MatchCard";

export function MatchesExplorer() {
  const isHydrated = useIsHydrated();
  if (!isHydrated) {
    return <LoadingState label="Loading alumni matches..." cards={3} />;
  }
  return <MatchesExplorerInner />;
}

const MATCH_PAGE_SIZE = 5;

function MatchesExplorerInner() {
  const savedMatches = useSavedMatches();
  const feedbackList = useMatchFeedback();
  const preferences = useStoredStudentPreferences();

  const [presetOverride, setPresetOverride] = useState<WeightPresetId | "">("");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(MATCH_PAGE_SIZE);
  const [response, setResponse] = useState<MatchResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(preferences));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
      setVisibleCount(MATCH_PAGE_SIZE);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [query]);

  const fetchMatches = async (
    prefs: StudentPreferences,
    override?: WeightPresetId | ""
  ) => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: prefs.fullName,
          campusName: prefs.campusName,
          department: prefs.department,
          graduationYear: prefs.graduationYear,
          skills: prefs.skills,
          targetCompanies: prefs.targetCompanies,
          targetRoles: prefs.targetRoles,
          preferredCities: prefs.preferredCities,
          objective: prefs.objective,
          ...(override ? { presetOverride: override } : {}),
          introduction: prefs.introduction,
          limit: 15,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        setErrorMessage(
          payload?.error?.message ??
            "We could not calculate matches. Your preferences are still saved. Try again."
        );
        setIsLoading(false);
        return;
      }

      setResponse(payload as MatchResponse);
    } catch {
      setErrorMessage(
        "We could not calculate matches. Your preferences are still saved. Try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!preferences) return;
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
            ...(presetOverride ? { presetOverride } : {}),
            introduction: preferences.introduction,
            limit: 15,
          }),
        });

        const payload = await res.json();
        if (!active) return;

        if (!res.ok) {
          setErrorMessage(
            payload?.error?.message ??
              "We could not calculate matches. Your preferences are still saved. Try again."
          );
        } else {
          setResponse(payload as MatchResponse);
          setErrorMessage(null);
        }
      } catch {
        if (active) {
          setErrorMessage(
            "We could not calculate matches. Your preferences are still saved. Try again."
          );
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
  }, [preferences, presetOverride]);

  const savedIds = useMemo(
    () => new Set(savedMatches.map((item) => item.alumniId)),
    [savedMatches]
  );

  const feedbackByAlumni = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const item of feedbackList) {
      map.set(item.alumniId, item.isRelevant);
    }
    return map;
  }, [feedbackList]);

  const filteredMatches = useMemo(() => {
    if (!response) return [];
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return response.matches;
    return response.matches.filter(({ alumni }) => {
      return (
        alumni.fullName.toLowerCase().includes(q) ||
        alumni.company.toLowerCase().includes(q) ||
        alumni.jobTitle.toLowerCase().includes(q) ||
        alumni.city.toLowerCase().includes(q) ||
        alumni.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [response, debouncedQuery]);

  const visibleMatches = useMemo(
    () => filteredMatches.slice(0, visibleCount),
    [filteredMatches, visibleCount]
  );

  const handleLoadDemoAndMatch = () => {
    loadDemoStudentPreferences();
    setPresetOverride("");
    setIsLoading(true);
    setToastMessage("Demo student profile loaded. Ranking alumni matches...");
  };

  const handleToggleSave = useCallback(
    async (match: RankedMatch) => {
      if (savedIds.has(match.alumniId)) {
        removeSavedMatch(match.alumniId);
        setToastMessage(`Removed ${match.alumni.fullName} from saved connections.`);
        return;
      }

      upsertSavedMatch({
        alumniId: match.alumniId,
        alumniName: match.alumni.fullName,
        alumniCompany: match.alumni.company,
        alumniRole: match.alumni.jobTitle,
        alumniCity: match.alumni.city,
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
            studentProfileId: preferences?.profileId || "demo-student",
            alumniId: match.alumniId,
            score: match.score,
            status: "saved",
            breakdown: match.breakdown,
            reasons: match.reasons,
            sharedSkills: match.sharedSkills,
          }),
        });
      } catch {
        // Local persistence already updated cleanly
      }

      setToastMessage(`Saved ${match.alumni.fullName} to your connection tracker.`);
    },
    [savedIds, preferences]
  );

  const handleFeedback = useCallback((alumniId: string, isRelevant: boolean) => {
    saveMatchFeedback(alumniId, isRelevant);
    setToastMessage(
      isRelevant
        ? "Marked recommendation as relevant."
        : "Feedback recorded: marked as not relevant."
    );
  }, []);

  const handleApplyRecovery = (
    field: "preferredCities" | "targetRoles" | "skills",
    value: string
  ) => {
    if (!preferences) return;
    const current = preferences[field];
    if (current.some((v) => v.toLowerCase() === value.toLowerCase())) return;
    const nextPrefs: StudentPreferences = {
      ...preferences,
      [field]: [...current, value],
    };
    saveStudentPreferences(nextPrefs);
    setIsLoading(true);
    setToastMessage(`Added "${value}" and rerunning matching.`);
  };

  if (!preferences) {
    return (
      <EmptyState
        title="No matching profile found yet"
        description="Complete the short student onboarding form or load the pre-filled demo student profile in one click to generate ranked alumni matches."
        action={
          <>
            <Button variant="primary" onClick={handleLoadDemoAndMatch}>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Use Demo Profile &amp; Match
            </Button>
            <Link href="/onboarding" className={buttonLinkClass("outline")}>
              Start Onboarding
            </Link>
          </>
        }
      />
    );
  }

  const completeness = calculateProfileCompleteness(preferences);
  const activePreset =
    response?.meta.presetUsed ?? (presetOverride || "interview_preparation");

  return (
    <div className="space-y-6">
      {/* Top context & controls */}
      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
                  Ranked Alumni Matches
                </h1>
                <Badge tone="teal">
                  {response
                    ? `${response.meta.returnedCount} of ${response.meta.candidateCount} eligible`
                    : "Calculating"}
                </Badge>
              </div>
              <p className="text-sm text-[#475569]">
                Profile:{" "}
                <strong className="text-[#111827]">{preferences.fullName}</strong> ·{" "}
                Objective:{" "}
                <strong className="text-[#111827]">
                  {OBJECTIVE_LABELS[preferences.objective]}
                </strong>{" "}
                · Completeness:{" "}
                <strong className="text-[#0F766E]">{completeness.percent}%</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link href="/onboarding" className={buttonLinkClass("outline", "sm")}>
                <Edit3 className="h-4 w-4" aria-hidden="true" />
                Edit Preferences
              </Link>
              <Button
                variant="primary"
                size="sm"
                onClick={() => fetchMatches(preferences, presetOverride)}
                isLoading={isLoading}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Rerun Matching
              </Button>
            </div>
          </div>

          <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label
                htmlFor="preset-select"
                className="block text-xs font-semibold text-[#475569]"
              >
                Scoring weight preset
              </label>
              <SelectInput
                id="preset-select"
                value={presetOverride}
                onChange={(e) => {
                  const val = e.target.value as WeightPresetId | "";
                  setPresetOverride(val);
                  setIsLoading(true);
                }}
              >
                <option value="">
                  Auto from objective ({WEIGHT_PRESETS[activePreset].label})
                </option>
                {Object.values(WEIGHT_PRESETS).map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label} (Company {preset.weights.company} / Role{" "}
                    {preset.weights.role} / Skills {preset.weights.skills} / Location{" "}
                    {preset.weights.location} / Affinity {preset.weights.affinity})
                  </option>
                ))}
              </SelectInput>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="match-filter"
                className="block text-xs font-semibold text-[#475569]"
              >
                Filter ranked results
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <TextInput
                  id="match-filter"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by company, role, skill, or city..."
                  className="pl-9"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {errorMessage ? (
        <Alert variant="error" title="Matching error">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p>{errorMessage}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchMatches(preferences, presetOverride)}
            >
              Retry
            </Button>
          </div>
        </Alert>
      ) : null}

      {isLoading ? (
        <LoadingState label="Ranking eligible opted-in alumni..." cards={3} />
      ) : null}

      {!isLoading && !errorMessage && response?.recovery?.isLowScoreFallback ? (
        <Alert variant="warning" title="Closest available matches">
          <div className="space-y-2.5">
            <p>{response.recovery.message}</p>
            <ul className="list-disc pl-5 text-xs space-y-1">
              {response.recovery.suggestions.map((suggestion) => (
                <li key={suggestion}>{suggestion}</li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2 pt-1">
              {response.recovery.suggestedCities.map((city) => (
                <button
                  key={`city-${city}`}
                  type="button"
                  onClick={() => handleApplyRecovery("preferredCities", city)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-medium text-[#78350F] hover:bg-amber-100 cursor-pointer"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  Add city: {city}
                </button>
              ))}
              {response.recovery.suggestedRoles.map((role) => (
                <button
                  key={`role-${role}`}
                  type="button"
                  onClick={() => handleApplyRecovery("targetRoles", role)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-medium text-[#78350F] hover:bg-amber-100 cursor-pointer"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  Add role: {role}
                </button>
              ))}
              {response.recovery.suggestedSkills.map((skill) => (
                <button
                  key={`skill-${skill}`}
                  type="button"
                  onClick={() => handleApplyRecovery("skills", skill)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-medium text-[#78350F] hover:bg-amber-100 cursor-pointer"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  Add skill: {skill}
                </button>
              ))}
            </div>
          </div>
        </Alert>
      ) : null}

      {!isLoading && !errorMessage && response ? (
        filteredMatches.length > 0 ? (
          <div className="space-y-4" aria-live="polite">
            {visibleMatches.map((match, index) => (
              <MatchCard
                key={match.alumniId}
                match={match}
                rank={index + 1}
                weights={response.meta.weights}
                isSaved={savedIds.has(match.alumniId)}
                feedbackValue={feedbackByAlumni.get(match.alumniId)}
                onToggleSave={handleToggleSave}
                onFeedback={handleFeedback}
              />
            ))}
            {filteredMatches.length > visibleMatches.length ? (
              <div className="flex justify-center pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setVisibleCount((prev) => prev + MATCH_PAGE_SIZE)}
                >
                  Show more matches ({filteredMatches.length - visibleMatches.length}{" "}
                  remaining)
                </Button>
              </div>
            ) : null}
          </div>
        ) : (
          <EmptyState
            title="No matches match your search filter"
            description="Clear the filter box or edit your onboarding targets to view all ranked alumni."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setDebouncedQuery("");
                }}
              >
                Clear filter
              </Button>
            }
          />
        )
      ) : null}

      <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
    </div>
  );
}
