import { NextResponse } from "next/server";
import { getAlumniRepository } from "@/lib/data/repository";
import { rankMatches } from "@/lib/matching/score";
import { formatZodErrors, matchRequestSchema } from "@/lib/validation/schemas";

const MAX_BODY_BYTES = 16_384;

export async function POST(request: Request) {
  try {
    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (contentLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        {
          error: {
            code: "PAYLOAD_TOO_LARGE",
            message: "Request payload exceeds the maximum allowed size.",
          },
        },
        { status: 413 }
      );
    }

    const rawText = await request.text();
    if (rawText.length > MAX_BODY_BYTES) {
      return NextResponse.json(
        {
          error: {
            code: "PAYLOAD_TOO_LARGE",
            message: "Request payload exceeds the maximum allowed size.",
          },
        },
        { status: 413 }
      );
    }

    let body: unknown;
    try {
      body = rawText ? JSON.parse(rawText) : {};
    } catch {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_JSON",
            message: "Request body must be valid JSON.",
          },
        },
        { status: 400 }
      );
    }

    const parsed = matchRequestSchema.safeParse(body);
    if (!parsed.success) {
      const formatted = formatZodErrors(parsed.error);
      return NextResponse.json(
        {
          error: {
            code: "INVALID_PREFERENCES",
            message: formatted.message,
            fields: formatted.fields,
          },
        },
        { status: 400 }
      );
    }

    const repo = getAlumniRepository();
    const alumniPool = await repo.listAllAlumniForMatching();

    const result = rankMatches(
      {
        fullName: parsed.data.fullName,
        campusName:
          parsed.data.campusName ??
          "Sahyadri Institute of Technology (Demo Campus)",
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
    return NextResponse.json(
      {
        error: {
          code: "MATCHING_FAILED",
          message:
            "We could not calculate matches. Your preferences are still saved. Try again.",
        },
      },
      { status: 500 }
    );
  }
}
