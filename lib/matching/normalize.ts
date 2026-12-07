import {
  CITY_ALIASES,
  COMPANY_ALIASES,
  ROLE_FAMILY_DICTIONARY,
  SKILL_ALIASES,
} from "@/lib/matching/aliases";
import type { RoleFamily } from "@/lib/matching/types";

export function normalizeText(value: string | null | undefined): string {
  if (!value) return "";
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export function stripSkillPunctuation(value: string): string {
  return value
    .toLowerCase()
    .replace(/[.\-_/()]/g, "")
    .replace(/\s+/g, "")
    .trim();
}

export function normalizeSkill(value: string | null | undefined): string {
  const lowered = normalizeText(value);
  if (!lowered) return "";

  const directAlias = SKILL_ALIASES[lowered];
  if (directAlias) return directAlias;

  const stripped = stripSkillPunctuation(lowered);
  if (!stripped) return "";

  return SKILL_ALIASES[stripped] ?? stripped;
}

export function normalizeSkillList(skills: string[] | null | undefined): {
  canonical: string[];
  displayMap: Map<string, string>;
} {
  const displayMap = new Map<string, string>();
  const canonical: string[] = [];

  for (const raw of skills ?? []) {
    const trimmed = raw.trim().replace(/\s+/g, " ");
    const norm = normalizeSkill(trimmed);
    if (!norm) continue;
    if (!displayMap.has(norm)) {
      displayMap.set(norm, trimmed);
      canonical.push(norm);
    }
  }

  return { canonical, displayMap };
}

export function normalizeCompany(value: string | null | undefined): string {
  const lowered = normalizeText(value);
  if (!lowered) return "";
  if (COMPANY_ALIASES[lowered]) return COMPANY_ALIASES[lowered];

  const clean = lowered
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return COMPANY_ALIASES[clean] ?? clean;
}

export function normalizeCity(value: string | null | undefined): string {
  const lowered = normalizeText(value);
  if (!lowered) return "";
  if (CITY_ALIASES[lowered]) return CITY_ALIASES[lowered];

  const clean = lowered
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return CITY_ALIASES[clean] ?? clean;
}

export function normalizeRoleTitle(value: string | null | undefined): string {
  return normalizeText(value).replace(/[-_]/g, " ").replace(/\s+/g, " ");
}

export function inferRoleFamily(
  roleOrFamily: string | null | undefined
): RoleFamily | null {
  const normalized = normalizeRoleTitle(roleOrFamily);
  if (!normalized) return null;

  if (normalized in ROLE_FAMILY_DICTIONARY) {
    return normalized as RoleFamily;
  }

  for (const [family, titles] of Object.entries(ROLE_FAMILY_DICTIONARY) as Array<
    [RoleFamily, string[]]
  >) {
    if (titles.some((t) => normalizeRoleTitle(t) === normalized)) {
      return family;
    }
  }

  if (
    normalized.includes("frontend") ||
    normalized.includes("react") ||
    normalized.includes("ui engineer")
  ) {
    return "frontend";
  }
  if (
    normalized.includes("backend") ||
    normalized.includes("api") ||
    normalized.includes("server")
  ) {
    return "backend";
  }
  if (normalized.includes("full stack") || normalized.includes("software")) {
    return "fullstack";
  }
  if (normalized.includes("analytics") || normalized.includes("analyst")) {
    return "data_analysis";
  }
  if (
    normalized.includes("data scien") ||
    normalized.includes("machine learning") ||
    normalized.includes("ml ")
  ) {
    return "data_science";
  }
  if (normalized.includes("product manager") || normalized.includes("apm")) {
    return "product";
  }
  if (
    normalized.includes("designer") ||
    normalized.includes("ux") ||
    normalized.includes("ui")
  ) {
    return "design";
  }
  if (
    normalized.includes("cloud") ||
    normalized.includes("devops") ||
    normalized.includes("sre") ||
    normalized.includes("reliability")
  ) {
    return "cloud_devops";
  }

  return null;
}

export function normalizeDepartment(value: string | null | undefined): string {
  return normalizeText(value).replace(/&/g, "and");
}
