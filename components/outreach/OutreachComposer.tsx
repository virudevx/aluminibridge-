"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  RefreshCw,
  Send,
  ShieldAlert,
} from "lucide-react";
import { DEMO_STUDENT_PREFERENCES } from "@/lib/demo-data/student";
import { getSavedMatchByAlumniId, upsertSavedMatch } from "@/lib/data/browser-store";
import {
  useIsHydrated,
  useSavedMatches,
  useStoredStudentPreferences,
} from "@/lib/data/use-browser-store";
import type {
  HandoffChannel,
  MatchResponse,
  OutreachChannel,
  OutreachPurpose,
  OutreachTone,
  PublicAlumniProfile,
  RankedMatch,
  SavedMatchStatus,
  StudentPreferences,
} from "@/lib/types/domain";
import { SAVED_STATUS_LABELS } from "@/lib/types/domain";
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
import {
  SendViaPanel,
  preferredLabel,
  type HandoffBannerState,
} from "@/components/outreach/SendViaPanel";

const ManualCopyModal = dynamic(
  () =>
    import("@/components/outreach/ManualCopyModal").then((mod) => mod.ManualCopyModal),
  { ssr: false }
);

const CHANNEL_OPTIONS: Array<{ value: OutreachChannel; label: string }> = [
  { value: "email", label: "Email (Subject + body)" },
  { value: "network_note", label: "LinkedIn-style note" },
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

const PRE_SEND_CHECKLIST = [
  { id: "q", label: "One clear, answerable question?" },
  { id: "ref", label: "No abrupt referral demand?" },
  { id: "ctx", label: "Shared campus or skill context mentioned?" },
] as const;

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

function extractSubjectAndBody(
  raw: string,
  fallbackSubject: string
): { subject: string; body: string } {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const firstLine = lines[0]?.trim() ?? "";
  if (/^subject:\s*/i.test(firstLine)) {
    const parsedSubject = firstLine.replace(/^subject:\s*/i, "").trim();
    const restBody = lines.slice(1).join("\n").trimStart();
    return {
      subject: parsedSubject || fallbackSubject,
      body: restBody,
    };
  }
  return { subject: fallbackSubject, body: raw };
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
  const preferences: StudentPreferences = storedPreferences ?? DEMO_STUDENT_PREFERENCES;
  const existingSaved = getSavedMatchByAlumniId(alumni.id);

  const [channel, setChannel] = useState<OutreachChannel>(
    existingSaved?.draftChannel ?? "email"
  );
  const [linkedInVariant, setLinkedInVariant] = useState<"note" | "dm">("note");
  const [tone, setTone] = useState<OutreachTone>(existingSaved?.draftTone ?? "friendly");
  const [purpose, setPurpose] = useState<OutreachPurpose>(() =>
    mapPreferenceObjectiveToPurpose(preferences.objective)
  );
  const [content, setContent] = useState<string>(existingSaved?.draftContent ?? "");
  const [generationMethod, setGenerationMethod] = useState<"template" | "ai">("template");
  const [matchSnapshot, setMatchSnapshot] = useState<RankedMatch | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(!existingSaved?.draftContent);
  const [isHandingOff, setIsHandingOff] = useState<HandoffChannel | null>(null);
  const [handoffBanner, setHandoffBanner] = useState<HandoffBannerState | null>(null);
  const [demoTestPhone, setDemoTestPhone] = useState("");
  const [showChecklist, setShowChecklist] = useState(false);
  const [checklistState, setChecklistState] = useState<Record<string, boolean>>({});
  const [clipboardModalText, setClipboardModalText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const savedRecord = savedMatches.find((item) => item.alumniId === alumni.id);
  const alumniFirstName = alumni.fullName.split(/\s+/)[0] || alumni.fullName;

  const requestDraft = async (
    nextChannel: OutreachChannel,
    nextTone: OutreachTone,
    nextPurpose: OutreachPurpose,
    nextLinkedInVariant: "note" | "dm" = linkedInVariant
  ) => {
    setIsGenerating(true);
    setErrorMessage(null);

    const apiChannel: OutreachChannel =
      nextChannel === "network_note" && nextLinkedInVariant === "dm"
        ? "whatsapp"
        : nextChannel;

    try {
      const res = await fetch("/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: preferences.profileId || "demo-student",
          alumniId: alumni.id,
          channel: apiChannel,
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
        setErrorMessage(payload?.error?.message ?? "Unable to generate draft right now.");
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
          const found = matchData.matches.find((m) => m.alumniId === alumni.id) ?? null;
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
    // Initial mount load only; subsequent changes use requestDraft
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
      setClipboardModalText(content);
    }
  };

  const persistInteraction = async (
    status: SavedMatchStatus,
    usedChannel?: HandoffChannel | null
  ) => {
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
    const sharedSkills = matchSnapshot?.sharedSkills ?? existingSaved?.sharedSkills ?? [];

    const saved = upsertSavedMatch({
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
      lastChannel: usedChannel ?? existingSaved?.lastChannel ?? null,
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
          savedMatchId: saved.id,
          alumniId: alumni.id,
          score,
          status,
          ...(usedChannel ? { channel: usedChannel } : {}),
          breakdown,
          reasons,
          sharedSkills,
          draftContent: content.slice(0, VALIDATION_LIMITS.messageMax),
          draftChannel: channel,
          draftTone: tone,
        }),
      });
    } catch {
      // Local persistence already updated cleanly
    }

    return saved;
  };

  const handleSaveInteraction = async (status: SavedMatchStatus) => {
    await persistInteraction(status);
    setToastMessage(
      status === "contacted"
        ? `Marked ${alumni.fullName} as Contacted in your Saved Connections.`
        : `Saved draft for ${alumni.fullName}.`
    );
  };

  const handleSendVia = async (
    targetChannel: HandoffChannel,
    emailClient?: "gmail" | "mailto"
  ) => {
    setErrorMessage(null);
    setIsHandingOff(targetChannel);

    // Copy to clipboard synchronously inside user gesture for LinkedIn
    let clipboardFailed = false;
    if (targetChannel === "linkedin") {
      try {
        await navigator.clipboard.writeText(content);
      } catch {
        clipboardFailed = true;
      }
    }

    // Open blank window synchronously before async network call so popup blockers stay quiet
    const shouldOpenTab = targetChannel !== "mailto";
    const popup = shouldOpenTab ? window.open("", "_blank", "noopener,noreferrer") : null;

    try {
      const defaultSubject = `Guidance from a fellow ${preferences.campusName} student`;
      const extracted = extractSubjectAndBody(content, defaultSubject);
      const isEmailTarget = targetChannel === "gmail" || targetChannel === "mailto";

      const res = await fetch("/api/outreach/handoff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentProfileId: preferences.profileId || "demo-student",
          alumniId: alumni.id,
          savedMatchId: savedRecord?.id ?? `saved-${alumni.id}`,
          channel: targetChannel === "mailto" ? "gmail" : targetChannel,
          message: isEmailTarget ? extracted.body : content,
          subject: isEmailTarget ? extracted.subject : undefined,
          emailClient,
          ...(alumni.isDemo && demoTestPhone.trim()
            ? { demoTestPhone: demoTestPhone.trim() }
            : {}),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        popup?.close();
        setErrorMessage(
          data?.error?.message ?? "Could not open outreach channel right now."
        );
        return;
      }

      const effectiveChannel =
        (data.effectiveChannel as HandoffChannel | undefined) ?? targetChannel;

      if (targetChannel === "linkedin" && clipboardFailed) {
        setClipboardModalText(data.copyText ?? content);
      }

      if (effectiveChannel === "mailto") {
        popup?.close();
        window.location.href = data.url;
      } else if (popup) {
        popup.location.href = data.url;
      } else {
        window.open(data.url, "_blank", "noopener,noreferrer");
      }

      await persistInteraction("opened_in_channel", effectiveChannel);

      setHandoffBanner({
        instruction: data.instruction,
        warnings: Array.isArray(data.warnings) ? data.warnings : [],
        effectiveChannel,
        awaitingConfirmation: true,
      });
    } catch {
      popup?.close();
      setErrorMessage("Unable to reach the handoff service right now. Please try again.");
    } finally {
      setIsHandingOff(null);
    }
  };

  const handleConfirmSent = async () => {
    if (!handoffBanner) return;
    await persistInteraction("contacted", handoffBanner.effectiveChannel);
    setHandoffBanner({
      ...handoffBanner,
      awaitingConfirmation: false,
    });
    setToastMessage(`Marked ${alumni.fullName} as Contacted in your Saved Connections.`);
  };

  const softLimit =
    channel === "whatsapp"
      ? 1500
      : channel === "network_note"
        ? linkedInVariant === "note"
          ? 300
          : 1500
        : 2000;
  const isOverHardLimit = content.length > VALIDATION_LIMITS.messageMax;
  const isOverSoftLimit = content.length > softLimit;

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
          <Badge tone="teal">Status: {SAVED_STATUS_LABELS[savedRecord.status]}</Badge>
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
                {alumni.preferredChannel ? (
                  <Badge tone="teal">
                    {alumniFirstName} prefers {preferredLabel(alumni.preferredChannel)}
                  </Badge>
                ) : null}
              </div>
              <p className="text-sm text-[#475569]">
                {alumni.jobTitle} · {alumni.company} · {alumni.city}
              </p>
            </div>
          </div>

          <Badge tone="blue">
            {generationMethod === "ai" ? "AI-assisted" : "Deterministic template"}
          </Badge>
        </CardContent>
      </Card>

      {alumni.isDemo ? (
        <Alert variant="info" title="Demo Mode handoff notice">
          <p className="text-xs">
            Demo profiles are fictional. Handoff opens the real app with your draft, but
            the recipient is a placeholder.
          </p>
        </Alert>
      ) : null}

      <Alert variant="info" title="Respectful outreach reminder">
        <div className="flex items-start gap-2 text-xs">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]"
            aria-hidden="true"
          />
          <p>
            AlumniBridge never sends messages automatically on your behalf. Edit the draft
            in your own voice, ask one focused question, and press Send yourself inside
            the target app.
          </p>
        </div>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Personalised Outreach Composer</CardTitle>
          <CardDescription>
            Choose channel, tone, and purpose, customize your message, and hand off
            directly to consented channels.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <FieldWrapper id="channel" label="Draft channel shape">
              <SelectInput
                id="channel"
                value={channel}
                onChange={(e) => {
                  const next = e.target.value as OutreachChannel;
                  setChannel(next);
                  requestDraft(next, tone, purpose, linkedInVariant);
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
                  requestDraft(channel, next, purpose, linkedInVariant);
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
                  requestDraft(channel, tone, next, linkedInVariant);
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

          {channel === "network_note" ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
              <span className="font-semibold text-[#0F172A]">LinkedIn format:</span>
              <button
                type="button"
                onClick={() => {
                  setLinkedInVariant("note");
                  requestDraft("network_note", tone, purpose, "note");
                }}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  linkedInVariant === "note"
                    ? "bg-[#2563EB] text-white"
                    : "bg-white text-[#475569] border border-slate-200"
                }`}
              >
                Connection note (≤300 chars)
              </button>
              <button
                type="button"
                onClick={() => {
                  setLinkedInVariant("dm");
                  requestDraft("network_note", tone, purpose, "dm");
                }}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  linkedInVariant === "dm"
                    ? "bg-[#2563EB] text-white"
                    : "bg-white text-[#475569] border border-slate-200"
                }`}
              >
                Direct message (already connected)
              </button>
            </div>
          ) : null}

          {errorMessage ? (
            <Alert variant="error" title="Outreach notice">
              <p>{errorMessage}</p>
            </Alert>
          ) : null}

          <FieldWrapper
            id="outreach-content"
            label="Editable outreach message"
            hint={`Built strictly from your real onboarding context (${preferences.fullName}) and ${alumni.fullName}'s opted-in profile.`}
            error={
              isOverHardLimit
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
              hasError={isOverHardLimit}
              placeholder="Generating personalised draft..."
            />
          </FieldWrapper>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span
              className={
                isOverHardLimit
                  ? "font-semibold text-[#B91C1C]"
                  : isOverSoftLimit
                    ? "font-medium text-[#92400E]"
                    : "text-[#475569]"
              }
            >
              {content.length} / {softLimit} recommended characters
              {isOverSoftLimit && !isOverHardLimit
                ? ` (exceeds ${softLimit} soft limit for ${
                    channel === "whatsapp"
                      ? "WhatsApp URLs"
                      : channel === "network_note"
                        ? "LinkedIn connection notes"
                        : "concise emails"
                  })`
                : ""}
            </span>

            <button
              type="button"
              onClick={() => setShowChecklist((v) => !v)}
              aria-expanded={showChecklist}
              className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:underline cursor-pointer"
            >
              Pre-send checklist
              {showChecklist ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {showChecklist ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2">
              <p className="text-xs font-semibold text-[#0F172A]">
                Quick pre-send quality check (advisory only):
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                {PRE_SEND_CHECKLIST.map((item) => (
                  <label
                    key={item.id}
                    className="flex cursor-pointer items-center gap-2 text-xs text-[#111827]"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(checklistState[item.id])}
                      onChange={(e) =>
                        setChecklistState((prev) => ({
                          ...prev,
                          [item.id]: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[#0D9488]"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          <SendViaPanel
            alumni={alumni}
            alumniFirstName={alumniFirstName}
            hasDraftContent={Boolean(content.trim())}
            isGenerating={isGenerating}
            isOverHardLimit={isOverHardLimit}
            isHandingOff={isHandingOff}
            demoTestPhone={demoTestPhone}
            handoffBanner={handoffBanner}
            onDemoTestPhoneChange={setDemoTestPhone}
            onSendVia={handleSendVia}
            onConfirmSent={handleConfirmSent}
            onDismissPrompt={() =>
              setHandoffBanner((prev) =>
                prev ? { ...prev, awaitingConfirmation: false } : null
              )
            }
          />
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => requestDraft(channel, tone, purpose, linkedInVariant)}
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
              disabled={isOverHardLimit || !content.trim()}
              onClick={() => handleSaveInteraction("draft_prepared")}
            >
              <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
              Save Draft
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={isOverHardLimit || !content.trim()}
              onClick={() => handleSaveInteraction("contacted")}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Mark as Contacted
            </Button>
          </div>
        </CardFooter>
      </Card>

      <ManualCopyModal
        text={clipboardModalText}
        onClose={() => setClipboardModalText(null)}
      />

      <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
    </div>
  );
}
