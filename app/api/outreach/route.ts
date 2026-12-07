import { NextResponse } from "next/server";
import { getAlumniRepository } from "@/lib/data/repository";
import { DEMO_STUDENT_PREFERENCES } from "@/lib/demo-data/student";
import { generateOutreachMessage } from "@/lib/outreach/generate";
import { formatZodErrors, outreachRequestSchema } from "@/lib/validation/schemas";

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

    const parsed = outreachRequestSchema.safeParse(body);
    if (!parsed.success) {
      const formatted = formatZodErrors(parsed.error);
      return NextResponse.json(
        {
          error: {
            code: "INVALID_OUTREACH_REQUEST",
            message: formatted.message,
            fields: formatted.fields,
          },
        },
        { status: 400 }
      );
    }

    const repo = getAlumniRepository();
    const alumni = await repo.getPublicAlumniById(parsed.data.alumniId);

    if (!alumni) {
      return NextResponse.json(
        {
          error: {
            code: "ALUMNI_NOT_FOUND",
            message: "The requested alumnus was not found or is not visible.",
          },
        },
        { status: 404 }
      );
    }

    const studentContext = parsed.data.studentProfile
      ? {
          fullName: parsed.data.studentProfile.fullName,
          campusName:
            parsed.data.studentProfile.campusName ??
            DEMO_STUDENT_PREFERENCES.campusName,
          department: parsed.data.studentProfile.department,
          graduationYear: parsed.data.studentProfile.graduationYear,
          skills: parsed.data.studentProfile.skills,
          targetCompanies: parsed.data.studentProfile.targetCompanies,
          targetRoles: parsed.data.studentProfile.targetRoles,
          introduction: parsed.data.studentProfile.introduction,
          portfolioUrl: parsed.data.studentProfile.portfolioUrl,
        }
      : {
          fullName: DEMO_STUDENT_PREFERENCES.fullName,
          campusName: DEMO_STUDENT_PREFERENCES.campusName,
          department: DEMO_STUDENT_PREFERENCES.department,
          graduationYear: DEMO_STUDENT_PREFERENCES.graduationYear,
          skills: DEMO_STUDENT_PREFERENCES.skills,
          targetCompanies: DEMO_STUDENT_PREFERENCES.targetCompanies,
          targetRoles: DEMO_STUDENT_PREFERENCES.targetRoles,
          introduction: DEMO_STUDENT_PREFERENCES.introduction,
          portfolioUrl: DEMO_STUDENT_PREFERENCES.portfolioUrl,
        };

    const generated = await generateOutreachMessage(
      {
        student: studentContext,
        alumni,
        channel: parsed.data.channel,
        tone: parsed.data.tone,
        objective: parsed.data.objective,
      },
      { useAiRewrite: parsed.data.useAiRewrite }
    );

    return NextResponse.json(generated, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "OUTREACH_GENERATION_FAILED",
          message: "Unable to generate an outreach draft right now. Please try again.",
        },
      },
      { status: 500 }
    );
  }
}
