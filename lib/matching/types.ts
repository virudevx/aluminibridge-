import type {
  AlumniProfile,
  MatchResponse,
  MatchingObjectiveInput,
  NoMatchRecovery,
  PublicAlumniProfile,
  RankedMatch,
  ScoreBreakdown,
  ScoreWeights,
  SharedGraphPath,
  StudentObjective,
  WeightPreset,
  WeightPresetId,
} from "@/lib/types/domain";

export type {
  AlumniProfile,
  MatchResponse,
  MatchingObjectiveInput,
  NoMatchRecovery,
  PublicAlumniProfile,
  RankedMatch,
  ScoreBreakdown,
  ScoreWeights,
  SharedGraphPath,
  StudentObjective,
  WeightPreset,
  WeightPresetId,
};

export type RoleFamily =
  | "frontend"
  | "backend"
  | "fullstack"
  | "data_analysis"
  | "data_science"
  | "product"
  | "design"
  | "cloud_devops";

export interface MatchingStudentInput {
  fullName?: string;
  campusName?: string;
  department: string;
  graduationYear: number;
  skills: string[];
  targetCompanies: string[];
  targetRoles: string[];
  preferredCities: string[];
  objective: MatchingObjectiveInput;
  presetOverride?: WeightPresetId;
  introduction?: string;
}

export interface ComponentEvaluation {
  companyRaw: number;
  roleRaw: number;
  skillRaw: number;
  locationRaw: number;
  affinityRaw: number;
  sharedSkills: string[];
  matchedCompany: boolean;
  matchedRoleLevel: "exact" | "same_family" | "related_family" | "none";
  matchedLocationType: "exact" | "remote" | "region" | "none";
  matchedDepartment: boolean;
  matchedGraduationWindow: boolean;
  matchedTopics: StudentObjective[];
  matchedCampusOrDomain: boolean;
}

export interface MatchEngineOptions {
  limit?: number;
}
