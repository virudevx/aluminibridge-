import { NextResponse } from "next/server";
import {
  apiServerError,
  enforceApiRateLimit,
  parseValidatedJson,
} from "@/lib/api/request";
import { getAlumniRepository } from "@/lib/data/repository";
import { rankMatches } from "@/lib/matching/score";
import { matchRequestSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  try {
    const rateLimited = enforceApiRateLimit(request, "matches", 120);
    if (rateLimited) return rateLimited;

    const parsed = await parseValidatedJson(request, matchRequestSchema, {
      invalidCode: "INVALID_PREFERENCES",
    });
    if (!parsed.ok) return parsed.response;

    const repo = getAlumniRepository();
    const alumniPool = await repo.listAllAlumniForMatching();

    const result = rankMatches(
      {
        fullName: parsed.data.fullName,
        campusName:
          parsed.data.campusName ?? "Sahyadri Institute of Technology (Demo Campus)",
        department: parsed.data.department,
        graduationYear: parsed.data.graduationYear,
        skills: parsed.data.skills,
        targetCompanies: parsed.data.targetCompanies,
        targetRoles: parsed.data.targetRoles,
        preferredCities: parsed.data.preferredCities,
        objective: parsed.data.objective,
        presetOverride: parsed.data.presetOverride,
        introduction: parsed.data.introduction,
      },
      alumniPool,
      { limit: parsed.data.limit }
    );

    return NextResponse.json(result, { status: 200 });
  } catch {
    return apiServerError(
      "MATCHING_FAILED",
      "We could not calculate matches. Your preferences are still saved. Try again."
    );
  }
}
