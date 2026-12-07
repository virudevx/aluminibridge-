import { NextResponse } from "next/server";
import {
  apiServerError,
  enforceApiRateLimit,
  parseValidatedJson,
} from "@/lib/api/request";
import {
  getAlumniRepository,
  recordOutreachEvent,
  updateServerMatchTracking,
} from "@/lib/data/repository";
import { interactionRequestSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  try {
    const rateLimited = enforceApiRateLimit(request, "interactions", 90);
    if (rateLimited) return rateLimited;

    const parsed = await parseValidatedJson(request, interactionRequestSchema, {
      invalidCode: "INVALID_INTERACTION",
    });
    if (!parsed.ok) return parsed.response;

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
    return apiServerError(
      "INTERACTION_SAVE_FAILED",
      "Could not update connection status right now. Try again."
    );
  }
}
