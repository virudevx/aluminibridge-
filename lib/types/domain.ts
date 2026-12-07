export type UserRole = "student" | "alumni" | "admin";

export type StudentObjective =
  | "understand_role"
  | "interview_preparation"
  | "resume_feedback"
  | "company_culture"
  | "internship_guidance"
  | "referral_guidance";

export type WeightPresetId =
  | "default"
  | "job_search"
  | "career_exploration"
  | "relocation"
  | "interview_preparation";

export type MatchingObjectiveInput = StudentObjective | WeightPresetId;

export interface ScoreWeights {
  company: number;
  role: number;
  skills: number;
  location: number;
  affinity: number;
}

export interface WeightPreset {
  id: WeightPresetId;
  label: string;
  description: string;
  weights: ScoreWeights;
}

export interface ScoreBreakdown {
  company: number;
  role: number;
  skills: number;
  location: number;
  affinity: number;
}

export interface Profile {
  id: string;
  authUserId?: string | null;
  role: UserRole;
  fullName: string;
  email?: string;
  campusName: string;
  department: string;
  graduationYear: number;
  city?: string;
  bio?: string;
  portfolioUrl?: string;
  isDemo: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface StudentPreferences {
  id?: string;
  profileId?: string;
  fullName: string;
  email?: string;
  campusName: string;
  department: string;
  graduationYear: number;
  skills: string[];
  targetCompanies: string[];
  targetRoles: string[];
  preferredCities: string[];
  objective: MatchingObjectiveInput;
  introduction: string;
  portfolioUrl?: string;
  isDemo?: boolean;
  updatedAt?: string;
}

export type AlumniVisibility = "visible" | "hidden";

export type PreferredHandoffChannel = "whatsapp" | "email" | "linkedin";

export type HandoffChannel = "whatsapp" | "gmail" | "mailto" | "linkedin";

export type OutreachEventOutcome =
  | "link_generated"
  | "opened"
  | "confirmed_sent"
  | "refused_capacity"
  | "refused_rate_limit"
  | "refused_no_consent";

export interface AlumniProfile {
  id: string;
  profileId: string;
  fullName: string;
  /** Private field: never returned in public/client responses */
  email: string;
  campusName: string;
  department: string;
  graduationYear: number;
  city: string;
  isRemoteOpen: boolean;
  bio: string;
  portfolioUrl?: string;
  company: string;
  jobTitle: string;
  roleFamily: string;
  skills: string[];
  helpTopics: StudentObjective[];
  industries: string[];
  isOptedIn: boolean;
  isAvailable: boolean;
  monthlyCapacity: number;
  currentRequests: number;
  isVerified: boolean;
  visibility: AlumniVisibility;
  /** Private field: never returned in public/client responses */
  preferredContactMethod: string;
  /** Private field: never returned in public/client responses */
  whatsappNumber: string | null;
  whatsappConsent: boolean;
  emailConsent: boolean;
  /** Private field: never returned in public/client responses */
  linkedinUrl: string | null;
  linkedinConsent: boolean;
  preferredChannel: PreferredHandoffChannel | null;
  isDemo: boolean;
}

export type PublicAlumniProfile = Omit<
  AlumniProfile,
  "email" | "preferredContactMethod" | "whatsappNumber" | "linkedinUrl"
>;

export interface SharedGraphPath {
  id: string;
  category: "company" | "role" | "skill" | "location" | "campus" | "objective";
  label: string;
  detail: string;
  weightContribution: number;
  isStrongest: boolean;
}

export interface RankedMatch {
  alumniId: string;
  alumni: PublicAlumniProfile;
  score: number;
  breakdown: ScoreBreakdown;
  sharedSkills: string[];
  matchedTopics: StudentObjective[];
  reasons: string[];
  graphPaths: SharedGraphPath[];
  isClosestFallback?: boolean;
}

export interface NoMatchRecovery {
  isLowScoreFallback: boolean;
  message: string;
  suggestions: string[];
  suggestedCities: string[];
  suggestedRoles: string[];
  suggestedSkills: string[];
}

export interface MatchResponse {
  matches: RankedMatch[];
  meta: {
    objective: MatchingObjectiveInput;
    presetUsed: WeightPresetId;
    weights: ScoreWeights;
    candidateCount: number;
    totalEvaluated: number;
    returnedCount: number;
  };
  recovery?: NoMatchRecovery;
}

export type SavedMatchStatus =
  | "saved"
  | "draft_prepared"
  | "opened_in_channel"
  | "contacted"
  | "replied"
  | "follow_up_needed"
  | "closed";

export interface SavedMatch {
  id: string;
  studentProfileId: string;
  alumniId: string;
  alumniName: string;
  alumniCompany: string;
  alumniRole: string;
  alumniCity: string;
  score: number;
  breakdown: ScoreBreakdown;
  reasons: string[];
  sharedSkills: string[];
  status: SavedMatchStatus;
  lastChannel?: HandoffChannel | null;
  contactedAt?: string | null;
  draftContent?: string;
  draftChannel?: OutreachChannel;
  draftTone?: OutreachTone;
  createdAt: string;
  updatedAt: string;
}

export interface OutreachEvent {
  id: string;
  studentProfileId: string;
  alumniProfileId: string;
  savedMatchId?: string | null;
  channel: HandoffChannel;
  outcome: OutreachEventOutcome;
  createdAt: string;
}

export type OutreachChannel = "email" | "network_note" | "whatsapp";

export type OutreachTone = "concise" | "friendly" | "formal";

export type OutreachPurpose =
  | "advice"
  | "interview_preparation"
  | "resume_feedback"
  | "company_culture"
  | "referral_guidance";

export interface OutreachDraft {
  id: string;
  savedMatchId?: string;
  studentId: string;
  alumniId: string;
  channel: OutreachChannel;
  tone: OutreachTone;
  objective: OutreachPurpose;
  content: string;
  generationMethod: "template" | "ai";
  characterCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MatchFeedback {
  id: string;
  studentProfileId: string;
  alumniId: string;
  isRelevant: boolean;
  reason?: string;
  createdAt: string;
}

export interface AlumniJoinSubmission {
  id: string;
  fullName: string;
  campusName: string;
  graduationYear: number;
  department: string;
  company: string;
  jobTitle: string;
  city: string;
  isRemoteOpen: boolean;
  skills: string[];
  helpTopics: StudentObjective[];
  monthlyCapacity: number;
  isAvailable: boolean;
  visibilityConsent: boolean;
  whatsappConsent?: boolean;
  emailConsent?: boolean;
  linkedinConsent?: boolean;
  preferredChannel?: PreferredHandoffChannel | null;
  verificationStatus: "pending_verification";
  bio?: string;
  portfolioUrl?: string;
  submittedAt: string;
}

export const OBJECTIVE_LABELS: Record<MatchingObjectiveInput, string> = {
  understand_role: "Understand a role",
  interview_preparation: "Prepare for interviews",
  resume_feedback: "Review a résumé or portfolio",
  company_culture: "Learn about company culture",
  internship_guidance: "Seek internship guidance",
  referral_guidance: "Ask for a referral after guidance",
  default: "Balanced overview",
  job_search: "Job search",
  career_exploration: "Career exploration",
  relocation: "Relocation focus",
};

export const SAVED_STATUS_LABELS: Record<SavedMatchStatus, string> = {
  saved: "Saved",
  draft_prepared: "Draft prepared",
  opened_in_channel: "Opened in channel",
  contacted: "Contacted",
  replied: "Replied",
  follow_up_needed: "Follow-up needed",
  closed: "Closed",
};
