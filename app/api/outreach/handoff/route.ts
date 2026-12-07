import { NextResponse } from "next/server";
import { apiServerError, parseValidatedJson } from "@/lib/api/request";
import {
  getAlumniRepository,
  recordOutreachEvent,
  updateServerMatchTracking,
} from "@/lib/data/repository";
import {
  HandoffValidationError,
  buildHandoff,
  type HandoffChannel,
} from "@/lib/outreach/handoff";
import { checkAndConsumeHandoffRateLimit } from "@/lib/outreach/rate-limit";
import { handoffRequestSchema } from "@/lib/validation/schemas";

function hasChannelConsent(
  channel: HandoffChannel,
  alumnus: {
    whatsappConsent: boolean;
    emailConsent: boolean;
    linkedinConsent: boolean;
  }
): boolean {
  switch (channel) {
    case "whatsapp":
      return alumnus.whatsappConsent;
    case "gmail":
    case "mailto":
      return alumnus.emailConsent;
    case "linkedin":
      return alumnus.linkedinConsent;
    default:
      return false;
  }
}

function channelLabel(channel: HandoffChannel): string {
  switch (channel) {
    case "whatsapp":
      return "WhatsApp";
    case "gmail":
    case "mailto":
      return "Email";
    case "linkedin":
      return "LinkedIn";
  }
}

export async function POST(request: Request) {
  try {
    const parsed = await parseValidatedJson(request, handoffRequestSchema, {
      invalidCode: "INVALID_MESSAGE",
      overrideInvalidMessage: (fields) =>
        fields.message ??
        "Your message is empty or contains unfilled fields. Regenerate the draft.",
    });
    if (!parsed.ok) return parsed.response;

    const {
      studentProfileId,
      alumniId,
      savedMatchId,
      channel,
      message,
      subject,
      emailClient,
      demoTestPhone,
    } = parsed.data;

    const repo = getAlumniRepository();
    const alumnus = await repo.getPrivateAlumnusById(alumniId);

    if (!alumnus) {
      return NextResponse.json(
        {
          error: {
            code: "ALUMNI_NOT_FOUND",
            message: "We could not find this alumni profile.",
          },
        },
        { status: 404 }
      );
    }

    if (!hasChannelConsent(channel, alumnus)) {
      recordOutreachEvent({
        studentProfileId,
        alumniProfileId: alumnus.id,
        savedMatchId: savedMatchId ?? null,
        channel,
        outcome: "refused_no_consent",
      });
      return NextResponse.json(
        {
          error: {
            code: "CHANNEL_NOT_CONSENTED",
            message: `This alumnus has not opted in to ${channelLabel(
              channel
            )} messages. Try another channel.`,
          },
        },
        { status: 403 }
      );
    }

    if (alumnus.currentRequests >= alumnus.monthlyCapacity) {
      recordOutreachEvent({
        studentProfileId,
        alumniProfileId: alumnus.id,
        savedMatchId: savedMatchId ?? null,
        channel,
        outcome: "refused_capacity",
      });
      return NextResponse.json(
        {
          error: {
            code: "ALUMNI_AT_CAPACITY",
            message:
              "This alumnus has reached their monthly request limit. Try another recommended match.",
          },
        },
        { status: 409 }
      );
    }

    const rate = checkAndConsumeHandoffRateLimit(studentProfileId, alumnus.id);
    if (!rate.allowed) {
      recordOutreachEvent({
        studentProfileId,
        alumniProfileId: alumnus.id,
        savedMatchId: savedMatchId ?? null,
        channel,
        outcome: "refused_rate_limit",
      });
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message:
              "You have reached today's outreach limit. Quality beats volume, try again tomorrow.",
          },
        },
        { status: 429 }
      );
    }

    let effectiveChannel: HandoffChannel = channel;
    if (channel === "gmail" && emailClient === "mailto") {
      effectiveChannel = "mailto";
    }

    let recipient: string | null = null;
    if (effectiveChannel === "whatsapp") {
      recipient =
        alumnus.isDemo && demoTestPhone?.trim()
          ? demoTestPhone.trim()
          : alumnus.whatsappNumber;
    } else if (effectiveChannel === "gmail" || effectiveChannel === "mailto") {
      recipient = alumnus.email;
    } else if (effectiveChannel === "linkedin") {
      recipient = alumnus.linkedinUrl;
    }

    let result;
    try {
      result = buildHandoff({
        channel: effectiveChannel,
        message,
        subject: subject || `Guidance from a fellow ${alumnus.campusName} student`,
        recipient,
        fallbackSearch: {
          name: alumnus.fullName,
          company: alumnus.company,
        },
      });

      if (effectiveChannel === "gmail" && result.url.length > 2000) {
        effectiveChannel = "mailto";
        const mailtoResult = buildHandoff({
          channel: "mailto",
          message,
          subject: subject || `Guidance from a fellow ${alumnus.campusName} student`,
          recipient,
        });
        result = {
          ...mailtoResult,
          warnings: [
            ...mailtoResult.warnings,
            "Gmail compose URL exceeded 2,000 characters, so we switched to your default mail app (mailto:).",
          ],
        };
      }
    } catch (err) {
      if (err instanceof HandoffValidationError) {
        return NextResponse.json(
          {
            error: {
              code: "INVALID_MESSAGE",
              message: err.message,
            },
          },
          { status: 400 }
        );
      }
      throw err;
    }

    recordOutreachEvent({
      studentProfileId,
      alumniProfileId: alumnus.id,
      savedMatchId: savedMatchId ?? null,
      channel: effectiveChannel,
      outcome: "link_generated",
    });

    if (savedMatchId) {
      updateServerMatchTracking({
        studentProfileId,
        alumniId: alumnus.id,
        savedMatchId,
        status: "opened_in_channel",
        channel: effectiveChannel,
      });
    }

    return NextResponse.json(
      {
        url: result.url,
        mode: result.mode,
        ...(result.copyText ? { copyText: result.copyText } : {}),
        instruction: result.instruction,
        warnings: result.warnings,
        status: "opened_in_channel",
        effectiveChannel,
      },
      { status: 200 }
    );
  } catch {
    return apiServerError(
      "HANDOFF_FAILED",
      "Could not prepare outreach handoff right now. Please try again."
    );
  }
}
