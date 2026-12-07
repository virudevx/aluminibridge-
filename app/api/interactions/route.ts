import { NextResponse } from "next/server";
import {
  getAlumniRepository,
  recordOutreachEvent,
  updateServerMatchTracking,
} from "@/lib/data/repository";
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

    const { record, incrementedCapacity } = updateServerMatchTracking({
      studentProfileId: parsed.data.studentProfileId,
      alumniId: alumni.id,
      savedMatchId: parsed.data.savedMatchId,
      status: parsed.data.status,
      channel: parsed.data.channel ?? null,
    });

    if (parsed.data.channel && parsed.data.status === "opened_in_channel") {
      recordOutreachEvent({
        studentProfileId: parsed.data.studentProfileId,
        alumniProfileId: alumni.id,
        savedMatchId: record.savedMatchId,
        channel: parsed.data.channel,
        outcome: "opened",
      });
    } else if (parsed.data.channel && parsed.data.status === "contacted") {
      recordOutreachEvent({
        studentProfileId: parsed.data.studentProfileId,
        alumniProfileId: alumni.id,
        savedMatchId: record.savedMatchId,
        channel: parsed.data.channel,
        outcome: "confirmed_sent",
      });
    }

    return NextResponse.json(
      {
        interaction: {
          savedMatchId: record.savedMatchId,
          alumniId: alumni.id,
          alumniName: alumni.fullName,
          alumniCompany: alumni.company,
          alumniRole: alumni.jobTitle,
          score: parsed.data.score,
          status: record.status,
          lastChannel: record.lastChannel,
          contactedAt: record.contactedAt,
          incrementedCapacity,
          updatedAt: record.updatedAt,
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
