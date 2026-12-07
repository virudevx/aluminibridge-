import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  apiServerError,
  enforceApiRateLimit,
  parseValidatedJson,
} from "@/lib/api/request";
import { recordPendingAlumniJoin } from "@/lib/data/repository";
import type { AlumniJoinSubmission } from "@/lib/types/domain";
import { alumniJoinSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  try {
    const rateLimited = enforceApiRateLimit(request, "alumni-join", 20);
    if (rateLimited) return rateLimited;

    const parsed = await parseValidatedJson(request, alumniJoinSchema, {
      invalidCode: "INVALID_ALUMNI_SUBMISSION",
    });
    if (!parsed.ok) return parsed.response;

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
    return apiServerError(
      "ALUMNI_JOIN_FAILED",
      "Could not submit your alumni opt-in right now. Please try again."
    );
  }
}
