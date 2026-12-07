import { OBJECTIVE_LABELS, type PublicAlumniProfile } from "@/lib/types/domain";
import type {
  ComponentEvaluation,
  MatchingStudentInput,
  ScoreBreakdown,
  SharedGraphPath,
} from "@/lib/matching/types";

interface CandidateReason {
  priority: number;
  text: string;
}

export function buildMatchReasons(
  student: MatchingStudentInput,
  alumni: PublicAlumniProfile,
  evaluation: ComponentEvaluation
): string[] {
  const candidates: CandidateReason[] = [];

  if (evaluation.matchedCompany && alumni.company) {
    candidates.push({
      priority: 100,
      text: `Works at one of your target companies (${alumni.company}).`,
    });
  }

  if (evaluation.matchedRoleLevel === "exact") {
    candidates.push({
      priority: 95,
      text: `Currently works in your exact target role (${alumni.jobTitle}).`,
    });
  } else if (evaluation.matchedRoleLevel === "same_family") {
    candidates.push({
      priority: 85,
      text: `Has experience in your target role family as ${alumni.jobTitle}.`,
    });
  } else if (evaluation.matchedRoleLevel === "related_family") {
    candidates.push({
      priority: 65,
      text: `Works in a closely related engineering/product role (${alumni.jobTitle}).`,
    });
  }

  if (evaluation.sharedSkills.length > 0) {
    const shown = evaluation.sharedSkills.slice(0, 4).join(", ");
    const noun = evaluation.sharedSkills.length === 1 ? "skill" : "skills";
    candidates.push({
      priority: 90,
      text: `Shares ${evaluation.sharedSkills.length} ${noun} with your profile: ${shown}.`,
    });
  }

  if (evaluation.matchedTopics.length > 0) {
    const label = OBJECTIVE_LABELS[evaluation.matchedTopics[0]].toLowerCase();
    candidates.push({
      priority: 80,
      text: `Available to help with ${label}.`,
    });
  }

  if (evaluation.matchedLocationType === "exact" && alumni.city) {
    candidates.push({
      priority: 72,
      text: `Located in your preferred city, ${alumni.city}.`,
    });
  } else if (evaluation.matchedLocationType === "remote") {
    candidates.push({
      priority: 70,
      text: "Open to remote mentoring, matching your remote preference.",
    });
  } else if (evaluation.matchedLocationType === "region" && alumni.city) {
    candidates.push({
      priority: 55,
      text: `Located in the same broad region (${alumni.city}).`,
    });
  }

  if (evaluation.matchedDepartment && alumni.department) {
    candidates.push({
      priority: 60,
      text: `Graduated from the same department (${alumni.department}).`,
    });
  }

  const remainingSlots = Math.max(0, alumni.monthlyCapacity - alumni.currentRequests);
  if (remainingSlots > 0) {
    candidates.push({
      priority: 40,
      text: `Currently has capacity for student requests (${remainingSlots} of ${alumni.monthlyCapacity} monthly slots open).`,
    });
  }

  const sorted = candidates.sort((a, b) => b.priority - a.priority);
  const selected = sorted.slice(0, 3).map((item) => item.text);

  if (selected.length === 0) {
    selected.push(
      `Opted-in campus alumnus (${alumni.jobTitle} at ${alumni.company}) available for student guidance.`
    );
  }

  return selected;
}

export function buildSharedGraphPaths(
  student: MatchingStudentInput,
  alumni: PublicAlumniProfile,
  evaluation: ComponentEvaluation,
  breakdown: ScoreBreakdown
): SharedGraphPath[] {
  const paths: SharedGraphPath[] = [];

  if (evaluation.matchedCompany) {
    paths.push({
      id: "path-company",
      category: "company",
      label: alumni.company,
      detail: `Target company match (+${breakdown.company} pts)`,
      weightContribution: breakdown.company,
      isStrongest: false,
    });
  }

  if (evaluation.matchedRoleLevel !== "none") {
    paths.push({
      id: "path-role",
      category: "role",
      label: alumni.jobTitle,
      detail:
        evaluation.matchedRoleLevel === "exact"
          ? `Exact target role (+${breakdown.role} pts)`
          : evaluation.matchedRoleLevel === "same_family"
            ? `Same role family (+${breakdown.role} pts)`
            : `Related role family (+${breakdown.role} pts)`,
      weightContribution: breakdown.role,
      isStrongest: false,
    });
  }

  if (evaluation.sharedSkills.length > 0) {
    paths.push({
      id: "path-skills",
      category: "skill",
      label: evaluation.sharedSkills.slice(0, 3).join(" · "),
      detail: `${evaluation.sharedSkills.length} shared skill(s) (+${breakdown.skills} pts)`,
      weightContribution: breakdown.skills,
      isStrongest: false,
    });
  }

  if (evaluation.matchedLocationType !== "none") {
    paths.push({
      id: "path-location",
      category: "location",
      label:
        evaluation.matchedLocationType === "remote" ? "Remote mentoring" : alumni.city,
      detail: `Preferred location alignment (+${breakdown.location} pts)`,
      weightContribution: breakdown.location,
      isStrongest: false,
    });
  }

  if (evaluation.matchedTopics.length > 0) {
    paths.push({
      id: "path-objective",
      category: "objective",
      label: OBJECTIVE_LABELS[evaluation.matchedTopics[0]],
      detail: `Matches alumni help topics (+${breakdown.affinity} affinity pts)`,
      weightContribution: breakdown.affinity,
      isStrongest: false,
    });
  }

  if (evaluation.matchedDepartment || student.campusName) {
    paths.push({
      id: "path-campus",
      category: "campus",
      label: evaluation.matchedDepartment
        ? `${alumni.department} · ${alumni.campusName}`
        : alumni.campusName,
      detail: evaluation.matchedDepartment
        ? "Shared campus & department background"
        : "Shared campus community",
      weightContribution: evaluation.matchedDepartment ? breakdown.affinity : 2,
      isStrongest: false,
    });
  }

  const maxWeight = paths.reduce(
    (max, item) => Math.max(max, item.weightContribution),
    0
  );

  return paths.map((path) => ({
    ...path,
    isStrongest:
      maxWeight > 0 && path.weightContribution >= Math.max(10, maxWeight * 0.7),
  }));
}
