import { z } from "zod";
import { isValidLinkedInProfileUrl, normalisePhone } from "@/lib/outreach/handoff";
import { collapseSpaces } from "@/lib/utils";

export const VALIDATION_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  bioMax: 500,
  targetCompaniesMax: 10,
  targetRolesMax: 5,
  skillsMax: 25,
  preferredCitiesMax: 10,
  graduationYearMin: 1980,
  graduationYearMax: 2035,
  messageMax: 2000,
  capacityMin: 0,
  capacityMax: 50,
} as const;

export const studentObjectiveValues = [
  "understand_role",
  "interview_preparation",
  "resume_feedback",
  "company_culture",
  "internship_guidance",
  "referral_guidance",
] as const;

export const weightPresetValues = [
  "default",
  "job_search",
  "career_exploration",
  "relocation",
  "interview_preparation",
] as const;

export const matchingObjectiveValues = [
  "understand_role",
  "interview_preparation",
  "resume_feedback",
  "company_culture",
  "internship_guidance",
  "referral_guidance",
  "default",
  "job_search",
  "career_exploration",
  "relocation",
] as const;

export const savedStatusValues = [
  "saved",
  "draft_prepared",
  "opened_in_channel",
  "contacted",
  "replied",
  "follow_up_needed",
  "closed",
] as const;

export const preferredHandoffChannelValues = ["whatsapp", "email", "linkedin"] as const;

export const handoffChannelValues = ["whatsapp", "gmail", "mailto", "linkedin"] as const;

export const outreachChannelValues = ["email", "network_note", "whatsapp"] as const;
export const outreachToneValues = ["concise", "friendly", "formal"] as const;
export const outreachPurposeValues = [
  "advice",
  "interview_preparation",
  "resume_feedback",
  "company_culture",
  "referral_guidance",
] as const;

const cleanItemSchema = z
  .string()
  .transform((v) => collapseSpaces(v))
  .pipe(z.string().min(1, "Item cannot be empty.").max(60, "Item is too long."));

const uniqueCleanList = (maxItems: number, label: string) =>
  z
    .array(cleanItemSchema)
    .max(maxItems, `Maximum ${maxItems} ${label} allowed.`)
    .transform((items) => {
      const seen = new Set<string>();
      const out: string[] = [];
      for (const item of items) {
        const key = item.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          out.push(item);
        }
      }
      return out;
    });

export const httpUrlSchema = z
  .string()
  .trim()
  .max(300, "URL must be at most 300 characters.")
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Enter a valid URL starting with http:// or https://." }
  );

export const fullNameSchema = z
  .string()
  .transform((v) => collapseSpaces(v))
  .pipe(
    z
      .string()
      .min(VALIDATION_LIMITS.nameMin, "Name must be at least 2 characters.")
      .max(VALIDATION_LIMITS.nameMax, "Name must be at most 80 characters.")
  );

export const graduationYearSchema = z.coerce
  .number()
  .int("Graduation year must be a whole number.")
  .min(
    VALIDATION_LIMITS.graduationYearMin,
    `Graduation year must be ${VALIDATION_LIMITS.graduationYearMin} or later.`
  )
  .max(
    VALIDATION_LIMITS.graduationYearMax,
    `Graduation year must be ${VALIDATION_LIMITS.graduationYearMax} or earlier.`
  );

export const studentPreferencesSchema = z
  .object({
    id: z.string().max(80).optional(),
    profileId: z.string().max(80).optional(),
    fullName: fullNameSchema,
    email: z
      .string()
      .trim()
      .max(120, "Email or demo handle must be under 120 characters.")
      .optional()
      .default(""),
    campusName: z
      .string()
      .transform((v) => collapseSpaces(v))
      .pipe(z.string().min(2, "Campus name is required.").max(80))
      .default("Sahyadri Institute of Technology (Demo Campus)"),
    department: z
      .string()
      .transform((v) => collapseSpaces(v))
      .pipe(
        z
          .string()
          .min(2, "Department is required.")
          .max(80, "Department must be at most 80 characters.")
      ),
    graduationYear: graduationYearSchema,
    skills: uniqueCleanList(VALIDATION_LIMITS.skillsMax, "skills"),
    targetCompanies: uniqueCleanList(
      VALIDATION_LIMITS.targetCompaniesMax,
      "target companies"
    ),
    targetRoles: uniqueCleanList(VALIDATION_LIMITS.targetRolesMax, "target roles"),
    preferredCities: uniqueCleanList(
      VALIDATION_LIMITS.preferredCitiesMax,
      "preferred cities"
    ),
    objective: z.enum(matchingObjectiveValues),
    introduction: z
      .string()
      .transform((v) => collapseSpaces(v))
      .pipe(
        z
          .string()
          .max(VALIDATION_LIMITS.bioMax, "Introduction must be 500 characters or fewer.")
      )
      .default(""),
    portfolioUrl: httpUrlSchema.optional().default(""),
    isDemo: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.targetCompanies.length === 0 && data.targetRoles.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["targetCompanies"],
        message: "A target company or role is required.",
      });
    }
  });

export const matchRequestSchema = z
  .object({
    fullName: fullNameSchema.optional(),
    campusName: z
      .string()
      .transform((v) => collapseSpaces(v))
      .pipe(z.string().min(2).max(80))
      .optional(),
    department: z
      .string()
      .transform((v) => collapseSpaces(v))
      .pipe(z.string().min(2, "Department is required.").max(80)),
    graduationYear: graduationYearSchema,
    skills: uniqueCleanList(VALIDATION_LIMITS.skillsMax, "skills").default([]),
    targetCompanies: uniqueCleanList(
      VALIDATION_LIMITS.targetCompaniesMax,
      "target companies"
    ).default([]),
    targetRoles: uniqueCleanList(
      VALIDATION_LIMITS.targetRolesMax,
      "target roles"
    ).default([]),
    preferredCities: uniqueCleanList(
      VALIDATION_LIMITS.preferredCitiesMax,
      "preferred cities"
    ).default([]),
    objective: z.enum(matchingObjectiveValues),
    presetOverride: z.enum(weightPresetValues).optional(),
    introduction: z.string().max(VALIDATION_LIMITS.bioMax).optional(),
    limit: z.number().int().min(1).max(20).optional().default(5),
  })
  .superRefine((data, ctx) => {
    if (data.targetCompanies.length === 0 && data.targetRoles.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["targetCompanies"],
        message: "A target company or role is required.",
      });
    }
  });

export const outreachRequestSchema = z.object({
  studentId: z.string().trim().min(1, "Student identifier is required.").max(80),
  alumniId: z.string().trim().min(1, "Alumni identifier is required.").max(80),
  channel: z.enum(outreachChannelValues),
  tone: z.enum(outreachToneValues),
  objective: z.enum(outreachPurposeValues),
  useAiRewrite: z.boolean().optional().default(false),
  studentProfile: z
    .object({
      fullName: fullNameSchema,
      campusName: z.string().trim().min(2).max(80).optional(),
      department: z.string().trim().min(2).max(80),
      graduationYear: graduationYearSchema,
      skills: uniqueCleanList(VALIDATION_LIMITS.skillsMax, "skills").default([]),
      targetCompanies: uniqueCleanList(
        VALIDATION_LIMITS.targetCompaniesMax,
        "target companies"
      ).default([]),
      targetRoles: uniqueCleanList(
        VALIDATION_LIMITS.targetRolesMax,
        "target roles"
      ).default([]),
      introduction: z.string().max(VALIDATION_LIMITS.bioMax).optional(),
      portfolioUrl: httpUrlSchema.optional(),
    })
    .optional(),
});

const scoreBreakdownSchema = z.object({
  company: z.number().min(0).max(100),
  role: z.number().min(0).max(100),
  skills: z.number().min(0).max(100),
  location: z.number().min(0).max(100),
  affinity: z.number().min(0).max(100),
});

export const interactionRequestSchema = z.object({
  studentProfileId: z.string().trim().min(1).max(80).optional().default("demo-student"),
  savedMatchId: z.string().trim().max(80).optional(),
  alumniId: z.string().trim().min(1, "Alumni identifier is required.").max(80),
  score: z.coerce.number().int().min(0).max(100),
  status: z.enum(savedStatusValues),
  channel: z.enum(handoffChannelValues).optional(),
  breakdown: scoreBreakdownSchema.optional(),
  reasons: z.array(z.string().max(240)).max(5).optional(),
  sharedSkills: z.array(z.string().max(60)).max(25).optional(),
  draftContent: z
    .string()
    .max(VALIDATION_LIMITS.messageMax, "Message must be 2,000 characters or fewer.")
    .optional(),
  draftChannel: z.enum(outreachChannelValues).optional(),
  draftTone: z.enum(outreachToneValues).optional(),
  feedback: z
    .object({
      isRelevant: z.boolean(),
      reason: z.string().max(240).optional(),
    })
    .optional(),
});

export const handoffRequestSchema = z.object({
  studentProfileId: z.string().trim().min(1).max(80).optional().default("demo-student"),
  alumniId: z.string().trim().min(1, "Alumni identifier is required.").max(80),
  savedMatchId: z.string().trim().max(80).optional(),
  channel: z.enum(handoffChannelValues),
  message: z
    .string()
    .max(VALIDATION_LIMITS.messageMax, "Message must be 2,000 characters or fewer."),
  subject: z.string().trim().max(180).optional(),
  emailClient: z.enum(["gmail", "mailto"]).optional(),
  demoTestPhone: z.string().trim().max(30).optional(),
});

export const alumniJoinSchema = z
  .object({
    fullName: fullNameSchema,
    email: z
      .string()
      .trim()
      .email("Enter a valid contact email (kept private).")
      .max(120),
    campusName: z
      .string()
      .transform((v) => collapseSpaces(v))
      .pipe(z.string().min(2, "Campus name is required.").max(80))
      .default("Sahyadri Institute of Technology (Demo Campus)"),
    graduationYear: graduationYearSchema,
    department: z
      .string()
      .transform((v) => collapseSpaces(v))
      .pipe(z.string().min(2, "Department is required.").max(80)),
    company: z
      .string()
      .transform((v) => collapseSpaces(v))
      .pipe(z.string().min(2, "Current company is required.").max(80)),
    jobTitle: z
      .string()
      .transform((v) => collapseSpaces(v))
      .pipe(z.string().min(2, "Current role is required.").max(80)),
    city: z
      .string()
      .transform((v) => collapseSpaces(v))
      .pipe(z.string().min(2, "City is required.").max(60)),
    isRemoteOpen: z.boolean().default(false),
    skills: uniqueCleanList(VALIDATION_LIMITS.skillsMax, "skills").refine(
      (items) => items.length >= 1,
      { message: "Add at least one skill." }
    ),
    helpTopics: z
      .array(z.enum(studentObjectiveValues))
      .min(1, "Select at least one help topic.")
      .max(6),
    monthlyCapacity: z.coerce
      .number()
      .int("Monthly capacity must be a whole number.")
      .min(VALIDATION_LIMITS.capacityMin, "Capacity cannot be negative.")
      .max(VALIDATION_LIMITS.capacityMax, "Monthly capacity cannot exceed 50."),
    preferredContactMethod: z
      .string()
      .transform((v) => collapseSpaces(v))
      .pipe(z.string().min(2, "Preferred contact method is required.").max(80)),
    whatsappConsent: z.boolean().optional().default(false),
    whatsappNumber: z.string().trim().max(30).optional().default(""),
    emailConsent: z.boolean().optional().default(false),
    linkedinConsent: z.boolean().optional().default(false),
    linkedinUrl: z.string().trim().max(240).optional().default(""),
    preferredChannel: z
      .enum(preferredHandoffChannelValues)
      .nullable()
      .optional()
      .default(null),
    isAvailable: z.boolean().default(true),
    visibilityConsent: z.literal(true, {
      error: "Explicit profile visibility consent is required.",
    }),
    bio: z
      .string()
      .transform((v) => collapseSpaces(v))
      .pipe(
        z.string().max(VALIDATION_LIMITS.bioMax, "Bio must be 500 characters or fewer.")
      )
      .optional()
      .default(""),
    portfolioUrl: httpUrlSchema.optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (data.whatsappConsent && data.whatsappNumber.trim()) {
      if (!normalisePhone(data.whatsappNumber)) {
        ctx.addIssue({
          code: "custom",
          path: ["whatsappNumber"],
          message: "Enter a valid phone number (8–15 digits, e.g., +91 98765 43210).",
        });
      }
    }
    if (data.linkedinConsent && data.linkedinUrl.trim()) {
      if (!isValidLinkedInProfileUrl(data.linkedinUrl)) {
        ctx.addIssue({
          code: "custom",
          path: ["linkedinUrl"],
          message:
            "Enter a valid profile URL starting with https://www.linkedin.com/in/.",
        });
      }
    }
  });

export function formatZodErrors(error: z.ZodError): {
  message: string;
  fields: Record<string, string>;
} {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  const firstMessage =
    error.issues[0]?.message ?? "Please check the highlighted form fields.";
  return {
    message: firstMessage,
    fields,
  };
}
