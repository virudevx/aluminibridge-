import { CITY_BROAD_REGIONS, RELATED_ROLE_FAMILIES } from "@/lib/matching/aliases";
import { buildMatchReasons, buildSharedGraphPaths } from "@/lib/matching/explain";
import {
  inferRoleFamily,
  normalizeCity,
  normalizeCompany,
  normalizeDepartment,
  normalizeRoleTitle,
  normalizeSkillList,
  normalizeText,
} from "@/lib/matching/normalize";
import { mapObjectiveToHelpTopics, resolveWeightPreset } from "@/lib/matching/presets";
import type {
  AlumniProfile,
  ComponentEvaluation,
  MatchEngineOptions,
  MatchResponse,
  MatchingStudentInput,
  NoMatchRecovery,
  PublicAlumniProfile,
  RankedMatch,
  RoleFamily,
  ScoreBreakdown,
} from "@/lib/matching/types";

/**
 * Strips private contact columns (`email`, `preferredContactMethod`,
 * `whatsappNumber`, `linkedinUrl`) before any profile crosses a public boundary.
 */
function toSafePublicAlumni(alumnus: AlumniProfile): PublicAlumniProfile {
  const {
    email: _email,
    preferredContactMethod: _method,
    whatsappNumber: _whatsapp,
    linkedinUrl: _linkedin,
    ...publicFields
  } = alumnus;
  void _email;
  void _method;
  void _whatsapp;
  void _linkedin;
  return publicFields;
}

/**
 * Hard-eligibility gate: returns true only when an alumnus has opted in,
 * is marked available, verified, visible, and below monthly request capacity.
 */
export function isEligibleAlumnus(alumnus: AlumniProfile): boolean {
  return (
    alumnus.isOptedIn === true &&
    alumnus.isAvailable === true &&
    alumnus.currentRequests < alumnus.monthlyCapacity &&
    alumnus.visibility === "visible" &&
    alumnus.isVerified === true
  );
}

/**
 * Evaluates role title and functional role-family alignment (`[0, 1]`).
 */
export function scoreRole(
  studentTargetRoles: string[],
  alumniJobTitle: string,
  alumniRoleFamilyInput?: string
): {
  score: number;
  level: ComponentEvaluation["matchedRoleLevel"];
} {
  if (!studentTargetRoles || studentTargetRoles.length === 0) {
    return { score: 0, level: "none" };
  }

  const alumniTitleNorm = normalizeRoleTitle(alumniJobTitle);
  const alumniFamily =
    inferRoleFamily(alumniRoleFamilyInput) ?? inferRoleFamily(alumniJobTitle);

  if (!alumniTitleNorm && !alumniFamily) {
    return { score: 0, level: "none" };
  }

  let bestScore = 0;
  let bestLevel: ComponentEvaluation["matchedRoleLevel"] = "none";

  for (const targetRole of studentTargetRoles) {
    const targetNorm = normalizeRoleTitle(targetRole);
    if (!targetNorm) continue;

    if (alumniTitleNorm && targetNorm === alumniTitleNorm) {
      return { score: 1.0, level: "exact" };
    }

    const targetFamily = inferRoleFamily(targetRole);
    if (targetFamily && alumniFamily) {
      if (targetFamily === alumniFamily) {
        if (0.8 > bestScore) {
          bestScore = 0.8;
          bestLevel = "same_family";
        }
      } else if (RELATED_ROLE_FAMILIES[targetFamily]?.includes(alumniFamily)) {
        if (0.5 > bestScore) {
          bestScore = 0.5;
          bestLevel = "related_family";
        }
      }
    }
  }

  return { score: bestScore, level: bestLevel };
}

/**
 * Computes canonical normalized skill overlap using Jaccard similarity
 * boosted by verified shared-skill thresholds (`>=2` / `>=3` matching skills).
 */
export function scoreSkills(
  studentSkills: string[],
  alumniSkills: string[]
): {
  score: number;
  sharedSkills: string[];
} {
  const studentNorm = normalizeSkillList(studentSkills);
  const alumniNorm = normalizeSkillList(alumniSkills);

  if (studentNorm.canonical.length === 0 || alumniNorm.canonical.length === 0) {
    return { score: 0, sharedSkills: [] };
  }

  const alumniSet = new Set(alumniNorm.canonical);
  const sharedCanonical = studentNorm.canonical.filter((skill) => alumniSet.has(skill));

  if (sharedCanonical.length === 0) {
    return { score: 0, sharedSkills: [] };
  }

  const unionSet = new Set([...studentNorm.canonical, ...alumniNorm.canonical]);
  const jaccard = unionSet.size > 0 ? sharedCanonical.length / unionSet.size : 0;

  let usabilityScore = jaccard;
  if (sharedCanonical.length >= 3) {
    usabilityScore = Math.max(jaccard, 0.75);
  } else if (sharedCanonical.length === 2) {
    usabilityScore = Math.max(jaccard, 0.55);
  }

  const sharedSkills = sharedCanonical.map(
    (norm) => studentNorm.displayMap.get(norm) ?? alumniNorm.displayMap.get(norm) ?? norm
  );

  return {
    score: Math.min(1, Math.max(0, usabilityScore)),
    sharedSkills,
  };
}

/**
 * Scores target-company alignment with fallback credit when strong role
 * or skill overlap exists for alumni outside explicit company filters.
 */
export function scoreCompany(
  studentTargetCompanies: string[],
  alumniCompany: string,
  roleRawScore: number,
  skillRawScore: number
): {
  score: number;
  matchedCompany: boolean;
} {
  const alumniCompanyNorm = normalizeCompany(alumniCompany);
  if (!alumniCompanyNorm) {
    return { score: 0, matchedCompany: false };
  }

  const targetsNorm = (studentTargetCompanies ?? [])
    .map(normalizeCompany)
    .filter(Boolean);

  if (targetsNorm.includes(alumniCompanyNorm)) {
    return { score: 1.0, matchedCompany: true };
  }

  if (roleRawScore >= 0.5 && skillRawScore > 0) {
    return { score: 0.2, matchedCompany: false };
  }

  return { score: 0, matchedCompany: false };
}

export function scoreLocation(
  studentPreferredCities: string[],
  alumniCity: string | null | undefined,
  isRemoteOpen: boolean
): {
  score: number;
  matchType: ComponentEvaluation["matchedLocationType"];
} {
  const targets = (studentPreferredCities ?? []).map(normalizeCity).filter(Boolean);
  if (targets.length === 0) {
    return { score: 0, matchType: "none" };
  }

  const alumniCityNorm = normalizeCity(alumniCity);
  const acceptsRemote = targets.includes("remote");
  const alumniSupportsRemote = isRemoteOpen || alumniCityNorm === "remote";

  if (alumniCityNorm && targets.includes(alumniCityNorm)) {
    return {
      score: 1.0,
      matchType: alumniCityNorm === "remote" ? "remote" : "exact",
    };
  }

  if (acceptsRemote && alumniSupportsRemote) {
    return { score: 1.0, matchType: "remote" };
  }

  if (alumniCityNorm) {
    const alumniRegion = CITY_BROAD_REGIONS[alumniCityNorm];
    if (alumniRegion) {
      const sameRegion = targets.some(
        (city) => CITY_BROAD_REGIONS[city] === alumniRegion
      );
      if (sameRegion) {
        return { score: 0.6, matchType: "region" };
      }
    }
  }

  return { score: 0, matchType: "none" };
}

export function scoreAffinityAndHelpTopics(
  student: MatchingStudentInput,
  alumnus: AlumniProfile
): {
  score: number;
  matchedDepartment: boolean;
  matchedGraduationWindow: boolean;
  matchedTopics: AlumniProfile["helpTopics"];
  matchedCampusOrDomain: boolean;
} {
  let raw = 0;

  const studentDept = normalizeDepartment(student.department);
  const alumniDept = normalizeDepartment(alumnus.department);
  const matchedDepartment = Boolean(
    studentDept && alumniDept && studentDept === alumniDept
  );
  if (matchedDepartment) {
    raw += 0.3;
  }

  const yearDiff = Math.abs(
    (student.graduationYear || 0) - (alumnus.graduationYear || 0)
  );
  const matchedGraduationWindow =
    student.graduationYear > 0 && alumnus.graduationYear > 0 && yearDiff <= 5;
  if (matchedGraduationWindow) {
    raw += 0.2;
  }

  const desiredTopics = mapObjectiveToHelpTopics(student.objective);
  const matchedTopics = alumnus.helpTopics.filter((topic) =>
    desiredTopics.includes(topic)
  );
  if (matchedTopics.length > 0) {
    raw += 0.4;
  }

  const studentCampus = normalizeText(student.campusName);
  const alumniCampus = normalizeText(alumnus.campusName);
  const introText = normalizeText(student.introduction);
  const industryMatch = alumnus.industries.some((industry) =>
    introText.includes(normalizeText(industry))
  );
  const sameCampus = Boolean(
    studentCampus && alumniCampus && studentCampus === alumniCampus
  );
  const matchedCampusOrDomain = sameCampus || industryMatch;
  if (matchedCampusOrDomain) {
    raw += 0.1;
  }

  return {
    score: Math.min(1, Math.max(0, Number(raw.toFixed(4)))),
    matchedDepartment,
    matchedGraduationWindow,
    matchedTopics,
    matchedCampusOrDomain,
  };
}

export function evaluateCandidate(
  student: MatchingStudentInput,
  alumnus: AlumniProfile,
  weights: ReturnType<typeof resolveWeightPreset>["weights"]
): RankedMatch {
  const roleEval = scoreRole(student.targetRoles, alumnus.jobTitle, alumnus.roleFamily);
  const skillEval = scoreSkills(student.skills, alumnus.skills);
  const companyEval = scoreCompany(
    student.targetCompanies,
    alumnus.company,
    roleEval.score,
    skillEval.score
  );
  const locationEval = scoreLocation(
    student.preferredCities,
    alumnus.city,
    alumnus.isRemoteOpen
  );
  const affinityEval = scoreAffinityAndHelpTopics(student, alumnus);

  const breakdown: ScoreBreakdown = {
    company: Math.round(companyEval.score * weights.company),
    role: Math.round(roleEval.score * weights.role),
    skills: Math.round(skillEval.score * weights.skills),
    location: Math.round(locationEval.score * weights.location),
    affinity: Math.round(affinityEval.score * weights.affinity),
  };

  const sum =
    breakdown.company +
    breakdown.role +
    breakdown.skills +
    breakdown.location +
    breakdown.affinity;

  const score = Math.min(100, Math.max(0, Math.round(sum)));

  const evaluation: ComponentEvaluation = {
    companyRaw: companyEval.score,
    roleRaw: roleEval.score,
    skillRaw: skillEval.score,
    locationRaw: locationEval.score,
    affinityRaw: affinityEval.score,
    sharedSkills: skillEval.sharedSkills,
    matchedCompany: companyEval.matchedCompany,
    matchedRoleLevel: roleEval.level,
    matchedLocationType: locationEval.matchType,
    matchedDepartment: affinityEval.matchedDepartment,
    matchedGraduationWindow: affinityEval.matchedGraduationWindow,
    matchedTopics: affinityEval.matchedTopics,
    matchedCampusOrDomain: affinityEval.matchedCampusOrDomain,
  };

  const publicAlumni = toSafePublicAlumni(alumnus);
  const reasons = buildMatchReasons(student, publicAlumni, evaluation);
  const graphPaths = buildSharedGraphPaths(student, publicAlumni, evaluation, breakdown);

  return {
    alumniId: alumnus.id,
    alumni: publicAlumni,
    score,
    breakdown,
    sharedSkills: skillEval.sharedSkills,
    matchedTopics: affinityEval.matchedTopics,
    reasons,
    graphPaths,
  };
}

/**
 * Suggests concrete city, role, and skill expansions when all eligible alumni
 * fall at or below the low-confidence threshold (`<= 35`).
 */
export function buildNoMatchRecovery(
  student: MatchingStudentInput,
  eligibleAlumni: AlumniProfile[],
  isLowScoreFallback: boolean
): NoMatchRecovery | undefined {
  if (!isLowScoreFallback && eligibleAlumni.length > 0) {
    return undefined;
  }

  const cityCounts = new Map<string, number>();
  const skillCounts = new Map<string, number>();
  const roleSet = new Set<string>();

  for (const alumnus of eligibleAlumni) {
    if (alumnus.city) {
      cityCounts.set(alumnus.city, (cityCounts.get(alumnus.city) ?? 0) + 1);
    }
    if (alumnus.jobTitle) {
      roleSet.add(alumnus.jobTitle);
    }
    for (const skill of alumnus.skills) {
      skillCounts.set(skill, (skillCounts.get(skill) ?? 0) + 1);
    }
  }

  const existingCities = new Set(student.preferredCities.map(normalizeCity));
  const suggestedCities = [...cityCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([city]) => city)
    .filter((city) => !existingCities.has(normalizeCity(city)))
    .slice(0, 3);

  const existingRoles = new Set(student.targetRoles.map(normalizeRoleTitle));
  const studentFamilies = new Set(
    student.targetRoles
      .map(inferRoleFamily)
      .filter((fam): fam is RoleFamily => fam !== null)
  );

  const suggestedRoles = [...roleSet]
    .filter((role) => !existingRoles.has(normalizeRoleTitle(role)))
    .sort((a, b) => {
      const aFam = inferRoleFamily(a);
      const bFam = inferRoleFamily(b);
      const aRelated = aFam && studentFamilies.has(aFam) ? 1 : 0;
      const bRelated = bFam && studentFamilies.has(bFam) ? 1 : 0;
      return bRelated - aRelated;
    })
    .slice(0, 3);

  const existingSkills = new Set(normalizeSkillList(student.skills).canonical);
  const suggestedSkills = [...skillCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([skill]) => skill)
    .filter(
      (skill) => !existingSkills.has(normalizeSkillList([skill]).canonical[0] ?? "")
    )
    .slice(0, 4);

  const suggestions: string[] = [];
  if (suggestedCities.length > 0) {
    suggestions.push(
      `Consider adding ${suggestedCities.join(", ")} or Remote to broaden location matches.`
    );
  }
  if (suggestedRoles.length > 0) {
    suggestions.push(`Consider related roles such as ${suggestedRoles.join(", ")}.`);
  }
  if (suggestedSkills.length > 0) {
    suggestions.push(
      `Add transferable skills you have practiced (e.g., ${suggestedSkills.join(", ")}).`
    );
  }

  return {
    isLowScoreFallback: true,
    message:
      "No exact high-confidence match scored above 35. Showing closest available alumni based on related roles, transferable skills, and mentoring capacity.",
    suggestions,
    suggestedCities,
    suggestedRoles,
    suggestedSkills,
  };
}

/**
 * Ranks eligible, opted-in alumni against a student's context and objective preset,
 * returning top matches with deterministic score breakdowns, reasons, and graph paths.
 */
export function rankMatches(
  student: MatchingStudentInput,
  alumniPool: AlumniProfile[],
  options: MatchEngineOptions = {}
): MatchResponse {
  const limit = Math.max(1, Math.min(20, options.limit ?? 5));
  const preset = resolveWeightPreset(student.objective, student.presetOverride);

  const eligible = alumniPool.filter(isEligibleAlumnus);

  const evaluated = eligible.map((alumnus) =>
    evaluateCandidate(student, alumnus, preset.weights)
  );

  evaluated.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;

    const aRatio = a.alumni.currentRequests / Math.max(1, a.alumni.monthlyCapacity);
    const bRatio = b.alumni.currentRequests / Math.max(1, b.alumni.monthlyCapacity);
    if (aRatio !== bRatio) return aRatio - bRatio;

    if (b.sharedSkills.length !== a.sharedSkills.length) {
      return b.sharedSkills.length - a.sharedSkills.length;
    }

    return a.alumni.fullName.localeCompare(b.alumni.fullName);
  });

  const topMatches = evaluated.slice(0, limit);
  const topScore = topMatches[0]?.score ?? 0;
  const isLowScoreFallback = topMatches.length === 0 || topScore <= 35;

  const finalMatches = isLowScoreFallback
    ? topMatches.map((m) => ({ ...m, isClosestFallback: true }))
    : topMatches;

  const recovery = buildNoMatchRecovery(student, eligible, isLowScoreFallback);

  return {
    matches: finalMatches,
    meta: {
      objective: student.objective,
      presetUsed: preset.id,
      weights: preset.weights,
      candidateCount: eligible.length,
      totalEvaluated: alumniPool.length,
      returnedCount: finalMatches.length,
    },
    ...(recovery ? { recovery } : {}),
  };
}
