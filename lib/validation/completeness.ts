import type { StudentPreferences } from "@/lib/types/domain";

export interface CompletenessResult {
  percent: number;
  missingFields: string[];
}

export function calculateProfileCompleteness(
  prefs: Partial<StudentPreferences> | null | undefined
): CompletenessResult {
  if (!prefs) {
    return {
      percent: 0,
      missingFields: [
        "Full name",
        "Department",
        "Skills",
        "Target companies or roles",
        "Preferred cities",
        "Networking objective",
      ],
    };
  }

  const checks: Array<{ label: string; weight: number; ok: boolean }> = [
    {
      label: "Full name & campus",
      weight: 15,
      ok: Boolean(prefs.fullName && prefs.fullName.trim().length >= 2),
    },
    {
      label: "Department & graduation year",
      weight: 15,
      ok: Boolean(
        prefs.department &&
          prefs.department.trim().length >= 2 &&
          prefs.graduationYear
      ),
    },
    {
      label: "Skills",
      weight: 20,
      ok: Boolean(prefs.skills && prefs.skills.length > 0),
    },
    {
      label: "Target companies or roles",
      weight: 25,
      ok: Boolean(
        (prefs.targetCompanies && prefs.targetCompanies.length > 0) ||
          (prefs.targetRoles && prefs.targetRoles.length > 0)
      ),
    },
    {
      label: "Preferred cities / remote",
      weight: 10,
      ok: Boolean(prefs.preferredCities && prefs.preferredCities.length > 0),
    },
    {
      label: "Networking objective",
      weight: 10,
      ok: Boolean(prefs.objective),
    },
    {
      label: "Short introduction or portfolio URL",
      weight: 5,
      ok: Boolean(
        (prefs.introduction && prefs.introduction.trim().length >= 10) ||
          (prefs.portfolioUrl && prefs.portfolioUrl.trim().length > 0)
      ),
    },
  ];

  const percent = checks.reduce((sum, item) => sum + (item.ok ? item.weight : 0), 0);
  const missingFields = checks.filter((item) => !item.ok).map((item) => item.label);

  return { percent: Math.min(100, percent), missingFields };
}
