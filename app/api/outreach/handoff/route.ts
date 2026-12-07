import { NextResponse } from "next/server";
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
import { formatZodErrors, handoffRequestSchema } from "@/lib/validation/schemas";

const MAX_BODY_BYTES = 16_384;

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

    const parsed = handoffRequestSchema.safeParse(body);
    if (!parsed.success) {
      const formatted = formatZodErrors(parsed.error);
      return NextResponse.json(
        {
          error: {
            code: "INVALID_MESSAGE",
            message:
              formatted.fields.message ??
              "Your message is empty or contains unfilled fields. Regenerate the draft.",
            fields: formatted.fields,
          },
        },
        { status: 400 }
      );
    }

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

    // 1. Alumnus exists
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

    // 2. Channel consent gate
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

    // 3. Capacity gate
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

    // 4. Rate limit gate (10/student/hour, 3/student-alumnus/day)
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

    // 5. Message validation & deep-link construction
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
        subject:
          subject || `Guidance from a fellow ${alumnus.campusName} student`,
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
          subject:
            subject || `Guidance from a fellow ${alumnus.campusName} student`,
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

    // 6. Log outreach event (no message content, no private contact value)
    recordOutreachEvent({
      studentProfileId,
      alumniProfileId: alumnus.id,
      savedMatchId: savedMatchId ?? null,
      channel: effectiveChannel,
      outcome: "link_generated",
    });

    // 7. Mark saved match as opened_in_channel if tracked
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
    return NextResponse.json(
      {
        error: {
          code: "HANDOFF_FAILED",
          message: "Could not prepare outreach handoff right now. Please try again.",
        },
      },
      { status: 500 }
    );
  }
}
