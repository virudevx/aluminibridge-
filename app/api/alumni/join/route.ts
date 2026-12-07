import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { recordPendingAlumniJoin } from "@/lib/data/repository";
import type { AlumniJoinSubmission } from "@/lib/types/domain";
import { alumniJoinSchema, formatZodErrors } from "@/lib/validation/schemas";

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

    const parsed = alumniJoinSchema.safeParse(body);
    if (!parsed.success) {
      const formatted = formatZodErrors(parsed.error);
      return NextResponse.json(
        {
          error: {
            code: "INVALID_ALUMNI_SUBMISSION",
            message: formatted.message,
            fields: formatted.fields,
          },
        },
        { status: 400 }
      );
    }

    // Explicitly omit private fields (`email`, `preferredContactMethod`, `whatsappNumber`, `linkedinUrl`)
    const publicSubmission: AlumniJoinSubmission = {
      id: `pending-alumni-${crypto.randomUUID().slice(0, 8)}`,
      fullName: parsed.data.fullName,
      campusName: parsed.data.campusName,
      graduationYear: parsed.data.graduationYear,
      department: parsed.data.department,
      company: parsed.data.company,
      jobTitle: parsed.data.jobTitle,
      city: parsed.data.city,
      isRemoteOpen: parsed.data.isRemoteOpen,
      skills: parsed.data.skills,
      helpTopics: parsed.data.helpTopics,
      monthlyCapacity: parsed.data.monthlyCapacity,
      isAvailable: parsed.data.isAvailable,
      visibilityConsent: parsed.data.visibilityConsent,
      whatsappConsent: parsed.data.whatsappConsent,
      emailConsent: parsed.data.emailConsent,
      linkedinConsent: parsed.data.linkedinConsent,
      preferredChannel: parsed.data.preferredChannel,
      verificationStatus: "pending_verification",
      bio: parsed.data.bio,
      portfolioUrl: parsed.data.portfolioUrl,
      submittedAt: new Date().toISOString(),
    };

    recordPendingAlumniJoin(publicSubmission);

    return NextResponse.json(
      {
        submission: publicSubmission,
        message:
          "Profile submitted and marked Pending verification. Private contact fields were not exposed.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "ALUMNI_JOIN_FAILED",
          message: "Could not submit your alumni opt-in right now. Please try again.",
        },
      },
      { status: 500 }
    );
  }
}
