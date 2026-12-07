"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookmarkCheck,
  Check,
  Copy,
  RefreshCw,
  Send,
  ShieldAlert,
} from "lucide-react";
import { DEMO_STUDENT_PREFERENCES } from "@/lib/demo-data/student";
import {
  getSavedMatchByAlumniId,
  upsertSavedMatch,
} from "@/lib/data/browser-store";
import {
  useIsHydrated,
  useSavedMatches,
  useStoredStudentPreferences,
} from "@/lib/data/use-browser-store";
import type {
  MatchResponse,
  OutreachChannel,
  OutreachPurpose,
  OutreachTone,
  PublicAlumniProfile,
  RankedMatch,
  SavedMatchStatus,
  StudentPreferences,
} from "@/lib/types/domain";
import { VALIDATION_LIMITS } from "@/lib/validation/schemas";
import { getInitials } from "@/lib/utils";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonLinkClass } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { FieldWrapper, SelectInput, TextArea } from "@/components/ui/Field";
import { LoadingState } from "@/components/ui/LoadingState";
import { Toast } from "@/components/ui/Toast";

const CHANNEL_OPTIONS: Array<{ value: OutreachChannel; label: string }> = [
  { value: "email", label: "Email (Subject + body)" },
  { value: "network_note", label: "LinkedIn-style short note" },
  { value: "whatsapp", label: "WhatsApp-style message" },
];

const TONE_OPTIONS: Array<{ value: OutreachTone; label: string }> = [
  { value: "friendly", label: "Friendly" },
  { value: "concise", label: "Concise" },
  { value: "formal", label: "Formal" },
];

const PURPOSE_OPTIONS: Array<{ value: OutreachPurpose; label: string }> = [
  { value: "interview_preparation", label: "Interview preparation" },
  { value: "advice", label: "Role & career advice" },
  { value: "resume_feedback", label: "Résumé or portfolio feedback" },
  { value: "company_culture", label: "Company culture" },
  { value: "referral_guidance", label: "Referral guidance (advice first)" },
];

function mapPreferenceObjectiveToPurpose(
  obj: StudentPreferences["objective"]
): OutreachPurpose {
  switch (obj) {
    case "interview_preparation":
      return "interview_preparation";
    case "resume_feedback":
      return "resume_feedback";
    case "company_culture":
      return "company_culture";
    case "referral_guidance":
      return "referral_guidance";
    default:
      return "advice";
  }
}

export function OutreachComposer({ alumni }: { alumni: PublicAlumniProfile }) {
  const isHydrated = useIsHydrated();
  if (!isHydrated) {
    return <LoadingState label="Loading outreach composer..." cards={2} />;
  }
  return <OutreachComposerInner alumni={alumni} />;
}

function OutreachComposerInner({ alumni }: { alumni: PublicAlumniProfile }) {
  const savedMatches = useSavedMatches();
  const storedPreferences = useStoredStudentPreferences();
  const preferences: StudentPreferences =
    storedPreferences ?? DEMO_STUDENT_PREFERENCES;
  const existingSaved = getSavedMatchByAlumniId(alumni.id);

  const [channel, setChannel] = useState<OutreachChannel>(
    existingSaved?.draftChannel ?? "email"
  );
  const [tone, setTone] = useState<OutreachTone>(
    existingSaved?.draftTone ?? "friendly"
  );
  const [purpose, setPurpose] = useState<OutreachPurpose>(() =>
    mapPreferenceObjectiveToPurpose(preferences.objective)
  );
  const [content, setContent] = useState<string>(
    existingSaved?.draftContent ?? ""
  );
  const [generationMethod, setGenerationMethod] = useState<"template" | "ai">(
    "template"
  );
  const [matchSnapshot, setMatchSnapshot] = useState<RankedMatch | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(
    !existingSaved?.draftContent
  );
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const savedRecord = savedMatches.find((item) => item.alumniId === alumni.id);

  const requestDraft = async (
    nextChannel: OutreachChannel,
    nextTone: OutreachTone,
    nextPurpose: OutreachPurpose
  ) => {
    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: preferences.profileId || "demo-student",
          alumniId: alumni.id,
          channel: nextChannel,
          tone: nextTone,
          objective: nextPurpose,
          studentProfile: {
            fullName: preferences.fullName,
            campusName: preferences.campusName,
            department: preferences.department,
            graduationYear: preferences.graduationYear,
            skills: preferences.skills,
            targetCompanies: preferences.targetCompanies,
            targetRoles: preferences.targetRoles,
            introduction: preferences.introduction,
            portfolioUrl: preferences.portfolioUrl,
          },
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        setErrorMessage(
          payload?.error?.message ?? "Unable to generate draft right now."
        );
        return;
      }

      setContent(payload.content ?? "");
      setGenerationMethod(payload.generationMethod ?? "template");
      setToastMessage("Generated fresh personalised outreach draft.");
    } catch {
      setErrorMessage("Could not generate outreach message. Please retry.");
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const matchRes = await fetch("/api/matches", {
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
        if (matchRes.ok && active) {
          const matchData = (await matchRes.json()) as MatchResponse;
          const found =
            matchData.matches.find((m) => m.alumniId === alumni.id) ?? null;
          setMatchSnapshot(found);
        }

        if (!existingSaved?.draftContent) {
          const outreachRes = await fetch("/api/outreach", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              studentId: preferences.profileId || "demo-student",
              alumniId: alumni.id,
              channel,
              tone,
              objective: purpose,
              studentProfile: {
                fullName: preferences.fullName,
                campusName: preferences.campusName,
                department: preferences.department,
                graduationYear: preferences.graduationYear,
                skills: preferences.skills,
                targetCompanies: preferences.targetCompanies,
                targetRoles: preferences.targetRoles,
                introduction: preferences.introduction,
                portfolioUrl: preferences.portfolioUrl,
              },
            }),
          });

          const outreachData = await outreachRes.json();
          if (!active) return;

          if (outreachRes.ok) {
            setContent(outreachData.content ?? "");
            setGenerationMethod(outreachData.generationMethod ?? "template");
            setErrorMessage(null);
          } else {
            setErrorMessage(
              outreachData?.error?.message ?? "Unable to generate draft right now."
            );
          }
        }
      } catch {
        if (active && !existingSaved?.draftContent) {
          setErrorMessage("Unable to generate outreach draft. Try regenerating.");
        }
      } finally {
        if (active) {
          setIsGenerating(false);
        }
      }
    })();

    return () => {
      active = false;
    };
    // Initial hydration fetch only; explicit option changes regenerate cleanly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alumni.id]);

  const handleCopy = async () => {
    if (!content.trim()) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setToastMessage("Outreach message copied to clipboard.");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setToastMessage("Copy failed—please select and copy the text manually.");
    }
  };

  const handleSaveInteraction = async (status: SavedMatchStatus) => {
    const score = matchSnapshot?.score ?? existingSaved?.score ?? 75;
    const breakdown = matchSnapshot?.breakdown ??
      existingSaved?.breakdown ?? {
        company: 0,
        role: 0,
        skills: 0,
        location: 0,
        affinity: 0,
      };
    const reasons = matchSnapshot?.reasons ?? existingSaved?.reasons ?? [];
    const sharedSkills =
      matchSnapshot?.sharedSkills ?? existingSaved?.sharedSkills ?? [];

    upsertSavedMatch({
      alumniId: alumni.id,
      alumniName: alumni.fullName,
      alumniCompany: alumni.company,
      alumniRole: alumni.jobTitle,
      alumniCity: alumni.city,
      score,
      breakdown,
      reasons,
      sharedSkills,
      status,
      draftContent: content,
      draftChannel: channel,
      draftTone: tone,
    });

    try {
      await fetch("/api/interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentProfileId: preferences.profileId || "demo-student",
          alumniId: alumni.id,
          score,
          status,
          breakdown,
          reasons,
          sharedSkills,
          draftContent: content.slice(0, VALIDATION_LIMITS.messageMax),
          draftChannel: channel,
          draftTone: tone,
        }),
      });
    } catch {
      // Local store already persisted safely
    }

    setToastMessage(
      status === "contacted"
        ? `Marked ${alumni.fullName} as Contacted in your Saved Connections.`
        : `Saved draft for ${alumni.fullName}.`
    );
  };

  const isOverLimit = content.length > VALIDATION_LIMITS.messageMax;
  const isShortNoteLong = channel === "network_note" && content.length > 300;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/matches/${alumni.id}`}
            className={buttonLinkClass("outline", "sm")}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Match Detail
          </Link>
          <Link href="/saved" className={buttonLinkClass("ghost", "sm")}>
            View Saved Connections
          </Link>
        </div>

        {savedRecord ? (
          <Badge tone="teal">Current status: {savedRecord.status.replace(/_/g, " ")}</Badge>
        ) : null}
      </div>

      {/* Target Alumnus Context Bar */}
      <Card>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-sm font-bold text-white">
              {getInitials(alumni.fullName)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-[#0F172A]">
                  Outreach to {alumni.fullName}
                </h1>
                {alumni.isDemo ? <Badge tone="neutral">Fictional Demo</Badge> : null}
              </div>
              <p className="text-sm text-[#475569]">
                {alumni.jobTitle} · {alumni.company} · {alumni.city}
              </p>
            </div>
          </div>

          <Badge tone="blue">
            Generator: {generationMethod === "ai" ? "AI-assisted" : "Deterministic template"}
          </Badge>
        </CardContent>
      </Card>

      <Alert variant="info" title="Respectful outreach reminder">
        <div className="flex items-start gap-2 text-xs">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
          <p>
            Send one thoughtful message rather than mass templates. Edit the draft in your own
            voice, keep your question focused, and ask for guidance before requesting a referral.
            AlumniBridge prepares copy-ready drafts without exposing private emails or phone
            numbers.
          </p>
        </div>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Personalised Outreach Composer</CardTitle>
          <CardDescription>
            Choose channel, tone, and purpose, then customize the draft before copying.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <FieldWrapper id="channel" label="Message channel">
              <SelectInput
                id="channel"
                value={channel}
                onChange={(e) => {
                  const next = e.target.value as OutreachChannel;
                  setChannel(next);
                  requestDraft(next, tone, purpose);
                }}
              >
                {CHANNEL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </SelectInput>
            </FieldWrapper>

            <FieldWrapper id="tone" label="Tone">
              <SelectInput
                id="tone"
                value={tone}
                onChange={(e) => {
                  const next = e.target.value as OutreachTone;
                  setTone(next);
                  requestDraft(channel, next, purpose);
                }}
              >
                {TONE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </SelectInput>
            </FieldWrapper>

            <FieldWrapper id="purpose" label="Outreach purpose">
              <SelectInput
                id="purpose"
                value={purpose}
                onChange={(e) => {
                  const next = e.target.value as OutreachPurpose;
                  setPurpose(next);
                  requestDraft(channel, tone, next);
                }}
              >
                {PURPOSE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </SelectInput>
            </FieldWrapper>
          </div>

          {errorMessage ? (
            <Alert variant="error" title="Generation error">
              <p>{errorMessage}</p>
            </Alert>
          ) : null}

          <FieldWrapper
            id="outreach-content"
            label="Editable outreach message"
            hint={`Built strictly from your real onboarding context (${preferences.fullName}) and ${alumni.fullName}'s opted-in profile.`}
            error={
              isOverLimit
                ? `Message exceeds the ${VALIDATION_LIMITS.messageMax}-character maximum.`
                : undefined
            }
          >
            <TextArea
              id="outreach-content"
              rows={channel === "email" ? 12 : 6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={isGenerating}
              hasError={isOverLimit}
              placeholder="Generating personalised draft..."
            />
          </FieldWrapper>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span
              className={
                isOverLimit
                  ? "font-semibold text-[#B91C1C]"
                  : isShortNoteLong
                  ? "font-medium text-[#92400E]"
                  : "text-[#475569]"
              }
            >
              {content.length} / {VALIDATION_LIMITS.messageMax} characters
              {channel === "network_note"
                ? " (300 chars or fewer recommended for LinkedIn connection invites)"
                : ""}
            </span>
          </div>
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => requestDraft(channel, tone, purpose)}
              isLoading={isGenerating}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Regenerate
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopy}
              disabled={!content.trim() || isGenerating}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copy Message
                </>
              )}
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isOverLimit || !content.trim()}
              onClick={() => handleSaveInteraction("draft_prepared")}
            >
              <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
              Save Draft
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={isOverLimit || !content.trim()}
              onClick={() => handleSaveInteraction("contacted")}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Mark as Contacted
            </Button>
          </div>
        </CardFooter>
      </Card>

      <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
    </div>
  );
}
