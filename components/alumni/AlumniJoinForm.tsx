"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { ChannelConsentSection } from "@/components/alumni/ChannelConsentSection";
import {
  SUGGESTED_CITIES,
  SUGGESTED_COMPANIES,
  SUGGESTED_DEPARTMENTS,
  SUGGESTED_ROLES,
  SUGGESTED_SKILLS,
} from "@/lib/demo-data/student";
import { saveAlumniJoinSubmission } from "@/lib/data/browser-store";
import { useAlumniJoinSubmissions, useIsHydrated } from "@/lib/data/use-browser-store";
import {
  OBJECTIVE_LABELS,
  type AlumniJoinSubmission,
  type PreferredHandoffChannel,
  type StudentObjective,
} from "@/lib/types/domain";
import {
  VALIDATION_LIMITS,
  alumniJoinSchema,
  formatZodErrors,
} from "@/lib/validation/schemas";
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
import { FieldWrapper, SelectInput, TextArea, TextInput } from "@/components/ui/Field";
import { LoadingState } from "@/components/ui/LoadingState";
import { ChipInput } from "@/components/ui/SkillChip";

const HELP_TOPIC_OPTIONS: StudentObjective[] = [
  "understand_role",
  "interview_preparation",
  "resume_feedback",
  "company_culture",
  "internship_guidance",
  "referral_guidance",
];

const CONTACT_METHOD_OPTIONS = [
  "Campus portal message relay",
  "LinkedIn note",
  "Email introduction via campus coordinator",
];

export function AlumniJoinForm() {
  const isHydrated = useIsHydrated();
  if (!isHydrated) {
    return <LoadingState label="Loading alumni opt-in form..." cards={2} />;
  }
  return <AlumniJoinFormInner />;
}

function AlumniJoinFormInner() {
  const previousSubmissions = useAlumniJoinSubmissions();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [campusName, setCampusName] = useState(
    "Sahyadri Institute of Technology (Demo Campus)"
  );
  const [graduationYear, setGraduationYear] = useState(2022);
  const [department, setDepartment] = useState("Computer Engineering");
  const [company, setCompany] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [city, setCity] = useState("Pune");
  const [isRemoteOpen, setIsRemoteOpen] = useState(true);
  const [skills, setSkills] = useState<string[]>(["React", "TypeScript"]);
  const [helpTopics, setHelpTopics] = useState<StudentObjective[]>([
    "interview_preparation",
    "understand_role",
  ]);
  const [monthlyCapacity, setMonthlyCapacity] = useState(3);
  const [preferredContactMethod, setPreferredContactMethod] = useState(
    CONTACT_METHOD_OPTIONS[0]
  );
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [emailConsent, setEmailConsent] = useState(true);
  const [linkedinConsent, setLinkedinConsent] = useState(false);
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [preferredChannel, setPreferredChannel] =
    useState<PreferredHandoffChannel | null>("email");
  const [isAvailable, setIsAvailable] = useState(true);
  const [visibilityConsent, setVisibilityConsent] = useState(false);
  const [bio, setBio] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<AlumniJoinSubmission | null>(
    null
  );

  const toggleHelpTopic = (topic: StudentObjective) => {
    setHelpTopics((prev) =>
      prev.includes(topic) ? prev.filter((item) => item !== topic) : [...prev, topic]
    );
    setFieldErrors((prev) => {
      if (!prev.helpTopics) return prev;
      const copy = { ...prev };
      delete copy.helpTopics;
      return copy;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const payload = {
      fullName,
      email,
      campusName,
      graduationYear,
      department,
      company,
      jobTitle,
      city,
      isRemoteOpen,
      skills,
      helpTopics,
      monthlyCapacity,
      preferredContactMethod,
      whatsappConsent,
      whatsappNumber,
      emailConsent,
      linkedinConsent,
      linkedinUrl,
      preferredChannel,
      isAvailable,
      visibilityConsent,
      bio,
      portfolioUrl,
    };

    const parsed = alumniJoinSchema.safeParse(payload);
    if (!parsed.success) {
      const formatted = formatZodErrors(parsed.error);
      setFieldErrors(formatted.fields);
      setSubmitError(formatted.message);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/alumni/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = await res.json();
      if (!res.ok) {
        setFieldErrors(data?.error?.fields ?? {});
        setSubmitError(data?.error?.message ?? "Unable to submit your opt-in profile.");
        return;
      }

      const submission = data.submission as AlumniJoinSubmission;
      saveAlumniJoinSubmission(submission);
      setSubmittedRecord(submission);
    } catch {
      setSubmitError(
        "We could not reach the server to save your opt-in profile. Try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedRecord) {
    return (
      <div className="space-y-6">
        <Alert variant="success" title="Alumni profile submitted — Pending verification">
          <p>
            Thank you, <strong>{submittedRecord.fullName}</strong>. Your opt-in profile
            has been recorded with status <strong>Pending verification</strong>. Your
            private email and preferred contact method were not stored in public outputs.
          </p>
        </Alert>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>{submittedRecord.fullName}</CardTitle>
              <Badge tone="warning">Pending verification</Badge>
            </div>
            <CardDescription>
              {submittedRecord.jobTitle} · {submittedRecord.company} ·{" "}
              {submittedRecord.city}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-[#475569]">
            <p>
              <strong>Department &amp; Year:</strong> {submittedRecord.department} (Class
              of {submittedRecord.graduationYear})
            </p>
            <p>
              <strong>Monthly request capacity:</strong> {submittedRecord.monthlyCapacity}{" "}
              students/month · {submittedRecord.isAvailable ? "Available" : "Paused"}
            </p>
            <p>
              <strong>Help topics:</strong>{" "}
              {submittedRecord.helpTopics.map((t) => OBJECTIVE_LABELS[t]).join(", ")}
            </p>
            <p className="text-xs">
              Note: In Demo Mode, only pre-verified seeded alumni appear in student match
              results immediately until a campus coordinator verifies new submissions.
            </p>
          </CardContent>
          <CardFooter className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => setSubmittedRecord(null)}>
              Submit another profile
            </Button>
            <Link href="/matches" className={buttonLinkClass("primary", "sm")}>
              Explore Demo Matches
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
          Join as an Opted-In Alumnus
        </h1>
        <p className="max-w-2xl text-sm text-[#475569]">
          Support students from your campus on your own terms. Control which topics you
          help with, cap your monthly requests, and keep personal contact details private.
        </p>
      </div>

      <Alert
        variant="info"
        title="How visibility, verification, and capacity protect you"
      >
        <div className="grid gap-3 pt-1 text-xs sm:grid-cols-3">
          <div className="flex items-start gap-2">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]"
              aria-hidden="true"
            />
            <span>
              <strong>Consent &amp; verification:</strong> New submissions remain{" "}
              <em>Pending verification</em> and only opted-in, visible profiles are
              matched.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]"
              aria-hidden="true"
            />
            <span>
              <strong>Monthly capacity cap:</strong> Once you reach your limit
              (0–50/month), the matching engine automatically excludes you from new
              recommendations.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
            <span>
              <strong>Private contact details:</strong> Your email and contact preference
              are never exposed on public pages or API responses.
            </span>
          </div>
        </div>
      </Alert>

      {submitError ? (
        <Alert variant="error" title="Please check the form">
          <p>{submitError}</p>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} noValidate>
        <Card>
          <CardHeader>
            <CardTitle>Alumni Opt-In Details</CardTitle>
            <CardDescription>
              All fields marked with * are required. Do not enter real private personal
              emails when testing Demo Mode.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrapper
                id="alumni-name"
                label="Full name"
                required
                error={fieldErrors.fullName}
              >
                <TextInput
                  id="alumni-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Rohan Kulkarni (Demo)"
                  hasError={Boolean(fieldErrors.fullName)}
                />
              </FieldWrapper>

              <FieldWrapper
                id="alumni-email"
                label="Private contact email"
                required
                hint="Stored privately; never shown in student match results."
                error={fieldErrors.email}
              >
                <TextInput
                  id="alumni-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g., demo.alumni@example.invalid"
                  hasError={Boolean(fieldErrors.email)}
                />
              </FieldWrapper>

              <FieldWrapper
                id="alumni-campus"
                label="Campus name"
                required
                error={fieldErrors.campusName}
              >
                <TextInput
                  id="alumni-campus"
                  value={campusName}
                  onChange={(e) => setCampusName(e.target.value)}
                  hasError={Boolean(fieldErrors.campusName)}
                />
              </FieldWrapper>

              <div className="grid grid-cols-2 gap-3">
                <FieldWrapper
                  id="alumni-dept"
                  label="Department"
                  required
                  error={fieldErrors.department}
                >
                  <SelectInput
                    id="alumni-dept"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    hasError={Boolean(fieldErrors.department)}
                  >
                    {SUGGESTED_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </SelectInput>
                </FieldWrapper>

                <FieldWrapper
                  id="alumni-grad"
                  label="Graduation year"
                  required
                  error={fieldErrors.graduationYear}
                >
                  <TextInput
                    id="alumni-grad"
                    type="number"
                    min={VALIDATION_LIMITS.graduationYearMin}
                    max={VALIDATION_LIMITS.graduationYearMax}
                    value={graduationYear || ""}
                    onChange={(e) => setGraduationYear(Number(e.target.value) || 0)}
                    hasError={Boolean(fieldErrors.graduationYear)}
                  />
                </FieldWrapper>
              </div>

              <FieldWrapper
                id="alumni-company"
                label="Current company"
                required
                error={fieldErrors.company}
                hint={`Examples: ${SUGGESTED_COMPANIES.slice(0, 4).join(", ")}`}
              >
                <TextInput
                  id="alumni-company"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g., Microsoft India"
                  hasError={Boolean(fieldErrors.company)}
                />
              </FieldWrapper>

              <FieldWrapper
                id="alumni-role"
                label="Current role / title"
                required
                error={fieldErrors.jobTitle}
                hint={`Examples: ${SUGGESTED_ROLES.slice(0, 3).join(", ")}`}
              >
                <TextInput
                  id="alumni-role"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g., Frontend Engineer"
                  hasError={Boolean(fieldErrors.jobTitle)}
                />
              </FieldWrapper>

              <FieldWrapper
                id="alumni-city"
                label="Current city"
                required
                error={fieldErrors.city}
              >
                <SelectInput
                  id="alumni-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  hasError={Boolean(fieldErrors.city)}
                >
                  {SUGGESTED_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>

              <FieldWrapper
                id="alumni-contact-method"
                label="Preferred contact method (kept private)"
                required
                error={fieldErrors.preferredContactMethod}
              >
                <SelectInput
                  id="alumni-contact-method"
                  value={preferredContactMethod}
                  onChange={(e) => setPreferredContactMethod(e.target.value)}
                  hasError={Boolean(fieldErrors.preferredContactMethod)}
                >
                  {CONTACT_METHOD_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
            </div>

            <ChipInput
              id="alumni-skills"
              label="Skills you can mentor on"
              values={skills}
              onChange={(next) => setSkills(next)}
              suggestions={SUGGESTED_SKILLS}
              maxItems={VALIDATION_LIMITS.skillsMax}
              error={fieldErrors.skills}
              required
            />

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-[#111827]">
                Topics you are willing to help with{" "}
                <span className="text-[#B91C1C]">*</span>
              </legend>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {HELP_TOPIC_OPTIONS.map((topic) => {
                  const checked = helpTopics.includes(topic);
                  return (
                    <label
                      key={topic}
                      className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleHelpTopic(topic)}
                        className="h-4 w-4 accent-[#2563EB]"
                      />
                      <span className="text-[#111827]">{OBJECTIVE_LABELS[topic]}</span>
                    </label>
                  );
                })}
              </div>
              {fieldErrors.helpTopics ? (
                <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                  {fieldErrors.helpTopics}
                </p>
              ) : null}
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrapper
                id="alumni-capacity"
                label="Monthly student request capacity (0–50)"
                required
                hint="Set to 0 to pause new recommendations anytime."
                error={fieldErrors.monthlyCapacity}
              >
                <TextInput
                  id="alumni-capacity"
                  type="number"
                  min={VALIDATION_LIMITS.capacityMin}
                  max={VALIDATION_LIMITS.capacityMax}
                  value={monthlyCapacity}
                  onChange={(e) => setMonthlyCapacity(Number(e.target.value))}
                  hasError={Boolean(fieldErrors.monthlyCapacity)}
                />
              </FieldWrapper>

              <FieldWrapper
                id="alumni-portfolio"
                label="Optional public LinkedIn / GitHub / portfolio URL"
                error={fieldErrors.portfolioUrl}
              >
                <TextInput
                  id="alumni-portfolio"
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  hasError={Boolean(fieldErrors.portfolioUrl)}
                />
              </FieldWrapper>
            </div>

            <FieldWrapper
              id="alumni-bio"
              label="Short mentorship bio (optional, max 500 characters)"
              hint={`${bio.length}/${VALIDATION_LIMITS.bioMax} characters`}
              error={fieldErrors.bio}
            >
              <TextArea
                id="alumni-bio"
                rows={3}
                maxLength={VALIDATION_LIMITS.bioMax}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share what kinds of student questions you enjoy answering."
                hasError={Boolean(fieldErrors.bio)}
              />
            </FieldWrapper>

            <ChannelConsentSection
              whatsappConsent={whatsappConsent}
              whatsappNumber={whatsappNumber}
              emailConsent={emailConsent}
              linkedinConsent={linkedinConsent}
              linkedinUrl={linkedinUrl}
              preferredChannel={preferredChannel}
              fieldErrors={fieldErrors}
              onWhatsappConsentChange={setWhatsappConsent}
              onWhatsappNumberChange={setWhatsappNumber}
              onEmailConsentChange={setEmailConsent}
              onLinkedinConsentChange={setLinkedinConsent}
              onLinkedinUrlChange={setLinkedinUrl}
              onPreferredChannelChange={setPreferredChannel}
              onSetFieldError={(field, error) =>
                setFieldErrors((prev) => {
                  if (error) return { ...prev, [field]: error };
                  const copy = { ...prev };
                  delete copy[field];
                  return copy;
                })
              }
            />

            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#111827]">
                <input
                  type="checkbox"
                  checked={isRemoteOpen}
                  onChange={(e) => setIsRemoteOpen(e.target.checked)}
                  className="h-4 w-4 accent-[#2563EB]"
                />
                <span>Open to remote mentoring (matches students seeking Remote)</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#111827]">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="h-4 w-4 accent-[#2563EB]"
                />
                <span>Mark profile as currently available for matching</span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 text-sm font-medium text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={visibilityConsent}
                  onChange={(e) => setVisibilityConsent(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#2563EB]"
                />
                <span>
                  I explicitly consent to showing my career profile (name, graduation
                  year, department, company, role, city, skills, and help topics—never my
                  email or private contact method) to verified students once reviewed.{" "}
                  <span className="text-[#B91C1C]">*</span>
                </span>
              </label>
              {fieldErrors.visibilityConsent ? (
                <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                  {fieldErrors.visibilityConsent}
                </p>
              ) : null}
            </div>
          </CardContent>

          <CardFooter className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#475569]">
              Submitted profiles enter as <strong>Pending verification</strong>.
            </p>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              Submit Alumni Opt-In
            </Button>
          </CardFooter>
        </Card>
      </form>

      {previousSubmissions.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Your Session Submissions ({previousSubmissions.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {previousSubmissions.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2"
              >
                <div>
                  <span className="font-medium text-[#111827]">{item.fullName}</span>{" "}
                  <span className="text-[#475569]">
                    — {item.jobTitle} at {item.company}
                  </span>
                </div>
                <Badge tone="warning">Pending verification</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
