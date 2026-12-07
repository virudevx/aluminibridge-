import type {
  MatchingObjectiveInput,
  StudentObjective,
  WeightPreset,
  WeightPresetId,
} from "@/lib/matching/types";

export const WEIGHT_PRESETS: Record<WeightPresetId, WeightPreset> = {
  default: {
    id: "default",
    label: "Balanced Default",
    description:
      "Balanced weighting across company, role, skills, location, and affinity.",
    weights: {
      company: 30,
      role: 25,
      skills: 25,
      location: 10,
      affinity: 10,
    },
  },
  job_search: {
    id: "job_search",
    label: "Job Search",
    description: "Prioritises target company and role alignment for active applications.",
    weights: {
      company: 35,
      role: 30,
      skills: 20,
      location: 5,
      affinity: 10,
    },
  },
  career_exploration: {
    id: "career_exploration",
    label: "Career Exploration",
    description:
      "Emphasises role, shared skills, and mentor help topics over specific companies.",
    weights: {
      company: 15,
      role: 30,
      skills: 30,
      location: 5,
      affinity: 20,
    },
  },
  relocation: {
    id: "relocation",
    label: "Relocation Focus",
    description: "Raises preferred city and remote alignment alongside company and role.",
    weights: {
      company: 25,
      role: 20,
      skills: 20,
      location: 25,
      affinity: 10,
    },
  },
  interview_preparation: {
    id: "interview_preparation",
    label: "Interview Preparation",
    description:
      "Prioritises target company, role, and alumni available for interview prep.",
    weights: {
      company: 30,
      role: 25,
      skills: 20,
      location: 5,
      affinity: 20,
    },
  },
};

export function mapObjectiveToPresetId(
  objective: MatchingObjectiveInput
): WeightPresetId {
  switch (objective) {
    case "default":
    case "job_search":
    case "career_exploration":
    case "relocation":
    case "interview_preparation":
      return objective;
    case "understand_role":
    case "company_culture":
      return "career_exploration";
    case "internship_guidance":
    case "referral_guidance":
      return "job_search";
    case "resume_feedback":
      return "default";
    default:
      return "default";
  }
}

export function resolveWeightPreset(
  objective: MatchingObjectiveInput,
  presetOverride?: WeightPresetId
): WeightPreset {
  const id = presetOverride ?? mapObjectiveToPresetId(objective);
  return WEIGHT_PRESETS[id];
}

export function mapObjectiveToHelpTopics(
  objective: MatchingObjectiveInput
): StudentObjective[] {
  switch (objective) {
    case "understand_role":
    case "interview_preparation":
    case "resume_feedback":
    case "company_culture":
    case "internship_guidance":
    case "referral_guidance":
      return [objective];
    case "job_search":
      return ["internship_guidance", "referral_guidance", "interview_preparation"];
    case "career_exploration":
      return ["understand_role", "company_culture"];
    case "relocation":
      return ["company_culture", "understand_role"];
    default:
      return ["understand_role"];
  }
}
