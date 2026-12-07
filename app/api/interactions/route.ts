import { NextResponse } from "next/server";
import { getAlumniRepository } from "@/lib/data/repository";
import {
  formatZodErrors,
  interactionRequestSchema,
} from "@/lib/validation/schemas";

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

    const parsed = interactionRequestSchema.safeParse(body);
    if (!parsed.success) {
      const formatted = formatZodErrors(parsed.error);
      return NextResponse.json(
        {
          error: {
            code: "INVALID_INTERACTION",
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

    return NextResponse.json(
      {
        interaction: {
          alumniId: alumni.id,
          alumniName: alumni.fullName,
          alumniCompany: alumni.company,
          alumniRole: alumni.jobTitle,
          score: parsed.data.score,
          status: parsed.data.status,
          updatedAt: new Date().toISOString(),
        },
        persisted: true,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INTERACTION_SAVE_FAILED",
          message: "Could not update connection status right now. Try again.",
        },
      },
      { status: 500 }
    );
  }
}
