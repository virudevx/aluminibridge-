"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, RotateCcw, Sparkles } from "lucide-react";
import {
  DEMO_STUDENT_PREFERENCES,
  SUGGESTED_CITIES,
  SUGGESTED_COMPANIES,
  SUGGESTED_DEPARTMENTS,
  SUGGESTED_ROLES,
  SUGGESTED_SKILLS,
} from "@/lib/demo-data/student";
import {
  loadDemoStudentPreferences,
  loadStudentPreferences,
  saveStudentPreferences,
} from "@/lib/data/browser-store";
import { useIsHydrated } from "@/lib/data/use-browser-store";
import {
  OBJECTIVE_LABELS,
  type MatchingObjectiveInput,
  type StudentPreferences,
} from "@/lib/types/domain";
import {
  VALIDATION_LIMITS,
  formatZodErrors,
  studentPreferencesSchema,
} from "@/lib/validation/schemas";
import { calculateProfileCompleteness } from "@/lib/validation/completeness";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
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
import { ChipInput, SkillChip } from "@/components/ui/SkillChip";
import { Toast } from "@/components/ui/Toast";

const STEPS = [
  { id: 0, shortLabel: "Academic", title: "Academic Background" },
  { id: 1, shortLabel: "Skills", title: "Your Current Skills" },
  { id: 2, shortLabel: "Targets", title: "Target Companies & Roles" },
  { id: 3, shortLabel: "Location", title: "Preferred Cities & Remote" },
  { id: 4, shortLabel: "Objective", title: "Networking Objective & Context" },
  { id: 5, shortLabel: "Review", title: "Review & Submit" },
] as const;

const OBJECTIVE_OPTIONS: Array<{
  value: MatchingObjectiveInput;
  title: string;
  description: string;
}> = [
  {
    value: "interview_preparation",
    title: OBJECTIVE_LABELS.interview_preparation,
    description:
      "Get role-specific prep advice, common interview focus areas, and feedback from alumni in the loop.",
  },
  {
    value: "understand_role",
    title: OBJECTIVE_LABELS.understand_role,
    description:
      "Learn what day-to-day work looks like, team expectations, and how your campus skills translate.",
  },
  {
    value: "resume_feedback",
    title: OBJECTIVE_LABELS.resume_feedback,
    description:
      "Ask an alumnus to review your projects, portfolio links, or résumé framing before applying.",
  },
  {
    value: "company_culture",
    title: OBJECTIVE_LABELS.company_culture,
    description:
      "Explore engineering practices, onboarding support, and team environment at target companies.",
  },
  {
    value: "internship_guidance",
    title: OBJECTIVE_LABELS.internship_guidance,
    description:
      "Seek early-career advice on landing internships, timeline planning, and project readiness.",
  },
  {
    value: "referral_guidance",
    title: OBJECTIVE_LABELS.referral_guidance,
    description:
      "Start with guidance to evaluate readiness first—never sends an abrupt referral demand.",
  },
];

const EMPTY_FORM: StudentPreferences = {
  profileId: "demo-student",
  fullName: "",
  email: "",
  campusName: "Sahyadri Institute of Technology (Demo Campus)",
  department: "Computer Engineering",
  graduationYear: 2027,
  skills: [],
  targetCompanies: [],
  targetRoles: [],
  preferredCities: [],
  objective: "interview_preparation",
  introduction: "",
  portfolioUrl: "",
  isDemo: true,
};

export function OnboardingWizard() {
  const isHydrated = useIsHydrated();
  const searchParams = useSearchParams();
  const demoParam = searchParams.get("demo") === "1";

  if (!isHydrated) {
    return <LoadingState label="Loading onboarding form..." cards={2} />;
  }
  return (
    <OnboardingWizardInner key={demoParam ? "demo" : "custom"} demoParam={demoParam} />
  );
}

function OnboardingWizardInner({ demoParam }: { demoParam: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<StudentPreferences>(() => {
    if (demoParam) {
      return {
        ...DEMO_STUDENT_PREFERENCES,
        skills: [...DEMO_STUDENT_PREFERENCES.skills],
        targetCompanies: [...DEMO_STUDENT_PREFERENCES.targetCompanies],
        targetRoles: [...DEMO_STUDENT_PREFERENCES.targetRoles],
        preferredCities: [...DEMO_STUDENT_PREFERENCES.preferredCities],
      };
    }
    return loadStudentPreferences() ?? EMPTY_FORM;
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(() =>
    demoParam
      ? "Demo student profile (Aarav Kulkarni) loaded. Review any step or jump straight to matches."
      : null
  );

  useEffect(() => {
    if (demoParam) {
      saveStudentPreferences(form);
    }
    // Sync initial ?demo=1 load to browser persistence once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoParam]);

  const completeness = calculateProfileCompleteness(form);

  const updateField = <K extends keyof StudentPreferences>(
    key: K,
    value: StudentPreferences[K]
  ) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      saveStudentPreferences(next);
      return next;
    });
    setFieldErrors((prev) => {
      if (!prev[key as string]) return prev;
      const copy = { ...prev };
      delete copy[key as string];
      return copy;
    });
    setSubmitError(null);
  };

  const handleLoadDemo = () => {
    const demo = loadDemoStudentPreferences();
    setForm(demo);
    setFieldErrors({});
    setSubmitError(null);
    setToastMessage(`Loaded demo profile for ${DEMO_STUDENT_PREFERENCES.fullName}.`);
  };

  const handleReset = () => {
    setForm(EMPTY_FORM);
    saveStudentPreferences(EMPTY_FORM);
    setFieldErrors({});
    setSubmitError(null);
    setStep(0);
    setToastMessage("Cleared preference form.");
  };

  const validateCurrentStep = (targetStep: number): boolean => {
    const errors: Record<string, string> = {};

    if (targetStep === 0) {
      const partial = studentPreferencesSchema.safeParse({
        ...form,
        targetCompanies:
          form.targetCompanies.length > 0 ? form.targetCompanies : ["placeholder"],
      });
      if (!partial.success) {
        const formatted = formatZodErrors(partial.error);
        for (const key of [
          "fullName",
          "email",
          "campusName",
          "department",
          "graduationYear",
        ]) {
          if (formatted.fields[key]) {
            errors[key] = formatted.fields[key];
          }
        }
      }
    } else if (targetStep === 1) {
      if (form.skills.length > VALIDATION_LIMITS.skillsMax) {
        errors.skills = `Maximum ${VALIDATION_LIMITS.skillsMax} skills allowed.`;
      }
    } else if (targetStep === 2) {
      if (form.targetCompanies.length === 0 && form.targetRoles.length === 0) {
        errors.targetCompanies = "Add at least one target company or target role.";
      }
      if (form.targetCompanies.length > VALIDATION_LIMITS.targetCompaniesMax) {
        errors.targetCompanies = `Maximum ${VALIDATION_LIMITS.targetCompaniesMax} target companies allowed.`;
      }
      if (form.targetRoles.length > VALIDATION_LIMITS.targetRolesMax) {
        errors.targetRoles = `Maximum ${VALIDATION_LIMITS.targetRolesMax} target roles allowed.`;
      }
    } else if (targetStep === 3) {
      if (form.preferredCities.length > VALIDATION_LIMITS.preferredCitiesMax) {
        errors.preferredCities = `Maximum ${VALIDATION_LIMITS.preferredCitiesMax} preferred cities allowed.`;
      }
    } else if (targetStep === 4) {
      const parsed = studentPreferencesSchema.safeParse({
        ...form,
        targetCompanies:
          form.targetCompanies.length > 0 ? form.targetCompanies : ["placeholder"],
        fullName: form.fullName.trim().length >= 2 ? form.fullName : "Student Name",
      });
      if (!parsed.success) {
        const formatted = formatZodErrors(parsed.error);
        for (const key of ["objective", "introduction", "portfolioUrl"]) {
          if (formatted.fields[key]) {
            errors[key] = formatted.fields[key];
          }
        }
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    if (!validateCurrentStep(step)) return;
    setStep((prev) => Math.min(STEPS.length - 1, prev + 1));
  };

  const handleBack = () => {
    setFieldErrors({});
    setStep((prev) => Math.max(0, prev - 1));
  };

  const handleJumpToStep = (index: number) => {
    if (index <= step) {
      setFieldErrors({});
      setStep(index);
      return;
    }
    if (validateCurrentStep(step)) {
      setStep(index);
    }
  };

  const handleSubmit = async () => {
    setSubmitError(null);
    const parsed = studentPreferencesSchema.safeParse(form);
    if (!parsed.success) {
      const formatted = formatZodErrors(parsed.error);
      setFieldErrors(formatted.fields);
      setSubmitError(formatted.message);

      if (
        formatted.fields.fullName ||
        formatted.fields.department ||
        formatted.fields.graduationYear ||
        formatted.fields.campusName
      ) {
        setStep(0);
      } else if (formatted.fields.targetCompanies || formatted.fields.targetRoles) {
        setStep(2);
      } else if (formatted.fields.introduction || formatted.fields.portfolioUrl) {
        setStep(4);
      }
      return;
    }

    try {
      const saved = saveStudentPreferences({
        ...parsed.data,
        profileId: form.profileId || "demo-student",
        isDemo: form.isDemo ?? true,
      });

      if (!saved) {
        setSubmitError(
          "Your browser storage appears unavailable. Please enable storage or try again."
        );
        return;
      }

      startTransition(() => {
        router.push("/matches");
      });
    } catch {
      setSubmitError("We could not save your preferences right now. Please try again.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Student Matching Profile
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Share your career context so AlumniBridge can rank relevant, opted-in alumni
            and explain every recommendation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleLoadDemo}>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Use Demo Profile
          </Button>
          <Button variant="outline" size="sm" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
            <span className="text-[#0F172A]">
              Step {step + 1} of {STEPS.length}: {STEPS[step].title}
            </span>
            <span className="text-[#0F766E]">
              Profile completeness: {completeness.percent}%
            </span>
          </div>

          <div
            className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={completeness.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Profile completeness"
          >
            <div
              className="h-full rounded-full bg-[#0D9488] transition-all duration-300"
              style={{ width: `${completeness.percent}%` }}
            />
          </div>

          <ol
            className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6"
            aria-label="Onboarding steps"
          >
            {STEPS.map((item, idx) => {
              const isActive = idx === step;
              const isCompleted = idx < step;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleJumpToStep(idx)}
                    aria-current={isActive ? "step" : undefined}
                    className={cn(
                      "flex min-h-[40px] w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer",
                      isActive
                        ? "border-[#2563EB] bg-blue-50 text-[#1D4ED8]"
                        : isCompleted
                          ? "border-teal-200 bg-teal-50/70 text-[#0F766E]"
                          : "border-slate-200 bg-white text-[#475569] hover:bg-slate-50"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                        isActive
                          ? "bg-[#2563EB] text-white"
                          : isCompleted
                            ? "bg-[#0D9488] text-white"
                            : "bg-slate-200 text-slate-700"
                      )}
                    >
                      {isCompleted ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <span className="truncate">{item.shortLabel}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </CardContent>
      </Card>

      {submitError ? (
        <Alert variant="error" title="Please review your preferences">
          <p>{submitError}</p>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{STEPS[step].title}</CardTitle>
          <CardDescription>
            {step === 0 && "Tell us who you are and your academic context."}
            {step === 1 && "Add technical or domain skills you want to match on."}
            {step === 2 &&
              "Specify target companies and roles (at least one company or role is required)."}
            {step === 3 &&
              "Choose preferred cities or include Remote to widen relevant introductions."}
            {step === 4 &&
              "Your objective adjusts scoring weights so rankings reflect what you need most."}
            {step === 5 &&
              "Confirm your context before generating ranked, explainable alumni matches."}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {step === 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrapper
                id="fullName"
                label="Full name"
                required
                error={fieldErrors.fullName}
                hint="2–80 characters; used in your outreach draft greeting."
              >
                <TextInput
                  id="fullName"
                  value={form.fullName}
                  onChange={(e) => updateField("fullName", e.target.value)}
                  placeholder="e.g., Aarav Kulkarni"
                  hasError={Boolean(fieldErrors.fullName)}
                />
              </FieldWrapper>

              <FieldWrapper
                id="email"
                label="Campus email or demo handle (optional)"
                error={fieldErrors.email}
                hint="Kept private in your browser demo session."
              >
                <TextInput
                  id="email"
                  value={form.email ?? ""}
                  onChange={(e) => updateField("email", e.target.value)}
                  placeholder="e.g., demo-student"
                  hasError={Boolean(fieldErrors.email)}
                />
              </FieldWrapper>

              <FieldWrapper
                id="campusName"
                label="Campus or college name"
                required
                error={fieldErrors.campusName}
              >
                <TextInput
                  id="campusName"
                  value={form.campusName}
                  onChange={(e) => updateField("campusName", e.target.value)}
                  placeholder="e.g., Sahyadri Institute of Technology"
                  hasError={Boolean(fieldErrors.campusName)}
                />
              </FieldWrapper>

              <FieldWrapper
                id="department"
                label="Department"
                required
                error={fieldErrors.department}
              >
                <SelectInput
                  id="department"
                  value={form.department}
                  onChange={(e) => updateField("department", e.target.value)}
                  hasError={Boolean(fieldErrors.department)}
                >
                  {SUGGESTED_DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                  {!SUGGESTED_DEPARTMENTS.includes(form.department) ? (
                    <option value={form.department}>{form.department}</option>
                  ) : null}
                </SelectInput>
              </FieldWrapper>

              <FieldWrapper
                id="graduationYear"
                label="Graduation year"
                required
                error={fieldErrors.graduationYear}
                hint="Four-digit year between 1980 and 2035."
              >
                <TextInput
                  id="graduationYear"
                  type="number"
                  min={VALIDATION_LIMITS.graduationYearMin}
                  max={VALIDATION_LIMITS.graduationYearMax}
                  value={form.graduationYear || ""}
                  onChange={(e) =>
                    updateField("graduationYear", Number(e.target.value) || 0)
                  }
                  hasError={Boolean(fieldErrors.graduationYear)}
                />
              </FieldWrapper>
            </div>
          ) : null}

          {step === 1 ? (
            <ChipInput
              id="skills-input"
              label="Current skills"
              values={form.skills}
              onChange={(next) => updateField("skills", next)}
              suggestions={SUGGESTED_SKILLS}
              placeholder="e.g., React, TypeScript, SQL (press Enter)"
              hint="Aliases such as React.js → React and JS → JavaScript are normalised automatically during matching."
              error={fieldErrors.skills}
              maxItems={VALIDATION_LIMITS.skillsMax}
            />
          ) : null}

          {step === 2 ? (
            <div className="space-y-6">
              <ChipInput
                id="companies-input"
                label="Target companies"
                values={form.targetCompanies}
                onChange={(next) => updateField("targetCompanies", next)}
                suggestions={SUGGESTED_COMPANIES}
                placeholder="e.g., Microsoft, Atlassian, Razorpay"
                hint="Add at least one target company or one target role below."
                error={fieldErrors.targetCompanies}
                maxItems={VALIDATION_LIMITS.targetCompaniesMax}
                required
              />

              <ChipInput
                id="roles-input"
                label="Target roles"
                values={form.targetRoles}
                onChange={(next) => updateField("targetRoles", next)}
                suggestions={SUGGESTED_ROLES}
                placeholder="e.g., Frontend Engineer, Full Stack Engineer"
                hint="Roles are matched by exact title as well as closely related role families."
                error={fieldErrors.targetRoles}
                maxItems={VALIDATION_LIMITS.targetRolesMax}
              />
            </div>
          ) : null}

          {step === 3 ? (
            <ChipInput
              id="cities-input"
              label="Preferred cities or remote"
              values={form.preferredCities}
              onChange={(next) => updateField("preferredCities", next)}
              suggestions={SUGGESTED_CITIES}
              placeholder="e.g., Pune, Bengaluru, Remote"
              hint="Adding Remote allows matches with alumni open to remote mentoring."
              error={fieldErrors.preferredCities}
              maxItems={VALIDATION_LIMITS.preferredCitiesMax}
            />
          ) : null}

          {step === 4 ? (
            <div className="space-y-6">
              <fieldset className="space-y-2.5">
                <legend className="text-sm font-medium text-[#111827]">
                  Primary networking objective <span className="text-[#B91C1C]">*</span>
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {OBJECTIVE_OPTIONS.map((option) => {
                    const selected = form.objective === option.value;
                    return (
                      <label
                        key={option.value}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                          selected
                            ? "border-[#2563EB] bg-blue-50/70"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        )}
                      >
                        <input
                          type="radio"
                          name="objective"
                          value={option.value}
                          checked={selected}
                          onChange={() => updateField("objective", option.value)}
                          className="mt-1 h-4 w-4 accent-[#2563EB]"
                        />
                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold text-[#111827]">
                            {option.title}
                          </p>
                          <p className="text-xs text-[#475569]">{option.description}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <FieldWrapper
                id="introduction"
                label="Short introduction (used in outreach context)"
                error={fieldErrors.introduction}
                hint={`${form.introduction.length}/${VALIDATION_LIMITS.bioMax} characters`}
              >
                <TextArea
                  id="introduction"
                  rows={3}
                  maxLength={VALIDATION_LIMITS.bioMax}
                  value={form.introduction}
                  onChange={(e) => updateField("introduction", e.target.value)}
                  placeholder="Briefly describe your projects, coursework, or what you are preparing for."
                  hasError={Boolean(fieldErrors.introduction)}
                />
              </FieldWrapper>

              <FieldWrapper
                id="portfolioUrl"
                label="Optional portfolio, résumé, or GitHub URL"
                error={fieldErrors.portfolioUrl}
                hint="HTTPS or HTTP URLs only. Leave blank if not ready."
              >
                <TextInput
                  id="portfolioUrl"
                  type="url"
                  value={form.portfolioUrl ?? ""}
                  onChange={(e) => updateField("portfolioUrl", e.target.value)}
                  placeholder="https://github.com/your-handle"
                  hasError={Boolean(fieldErrors.portfolioUrl)}
                />
              </FieldWrapper>
            </div>
          ) : null}

          {step === 5 ? (
            <div className="space-y-4">
              {completeness.missingFields.length > 0 ? (
                <Alert variant="warning" title="Optional context missing">
                  <p>
                    You can still run matching now, or add:{" "}
                    {completeness.missingFields.join(", ")}.
                  </p>
                </Alert>
              ) : (
                <Alert variant="success" title="Profile complete (100%)">
                  <p>
                    Your academic background, skills, targets, locations, and objective
                    are ready for deterministic matching.
                  </p>
                </Alert>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#0F172A]">
                      Academic Context
                    </h3>
                    <button
                      type="button"
                      onClick={() => setStep(0)}
                      className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="text-sm font-medium text-[#111827]">
                    {form.fullName || "Not provided"}
                  </p>
                  <p className="text-xs text-[#475569]">
                    {form.department} · Class of {form.graduationYear}
                  </p>
                  <p className="text-xs text-[#475569]">{form.campusName}</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#0F172A]">
                      Objective &amp; Locations
                    </h3>
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                  <div>
                    <Badge tone="blue">{OBJECTIVE_LABELS[form.objective]}</Badge>
                  </div>
                  <p className="text-xs text-[#475569]">
                    Cities:{" "}
                    {form.preferredCities.length > 0
                      ? form.preferredCities.join(", ")
                      : "Any city"}
                  </p>
                  {form.portfolioUrl ? (
                    <p className="truncate text-xs text-[#475569]">
                      Link: {form.portfolioUrl}
                    </p>
                  ) : null}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#0F172A]">
                      Targets &amp; Skills
                    </h3>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="font-medium text-[#475569]">Companies: </span>
                      {form.targetCompanies.length > 0
                        ? form.targetCompanies.join(", ")
                        : "None specified"}
                    </div>
                    <div>
                      <span className="font-medium text-[#475569]">Roles: </span>
                      {form.targetRoles.length > 0
                        ? form.targetRoles.join(", ")
                        : "None specified"}
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {form.skills.length > 0 ? (
                        form.skills.map((skill) => (
                          <SkillChip key={skill} label={skill} />
                        ))
                      ) : (
                        <span className="text-[#475569]">No skills listed.</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={step === 0 || isPending}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            {step < STEPS.length - 1 ? (
              <Button variant="primary" onClick={handleNext}>
                Continue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button variant="primary" onClick={handleSubmit} isLoading={isPending}>
                Find My Alumni Matches
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </CardFooter>
      </Card>

      <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
    </div>
  );
}
