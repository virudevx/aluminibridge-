import { beforeEach, describe, expect, it } from "vitest";
import { POST as postMatches } from "@/app/api/matches/route";
import { POST as postOutreach } from "@/app/api/outreach/route";
import { POST as postHandoff } from "@/app/api/outreach/handoff/route";
import { POST as postInteractions } from "@/app/api/interactions/route";
import { POST as postAlumniJoin } from "@/app/api/alumni/join/route";
import {
  getAlumniRepository,
  resetServerOutreachStateForTests,
} from "@/lib/data/repository";
import { DEMO_STUDENT_PREFERENCES } from "@/lib/demo-data/student";
import { resetGeneralApiRateLimitsForTests } from "@/lib/api/request";
import { resetHandoffRateLimitsForTests } from "@/lib/outreach/rate-limit";

function jsonRequest(url: string, body: unknown): Request {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("API Route Contracts (Section 21.3)", () => {
  beforeEach(() => {
    resetGeneralApiRateLimitsForTests();
    resetHandoffRateLimitsForTests();
    resetServerOutreachStateForTests();
  });
  it("returns status 400 with field errors for invalid match requests", async () => {
    const res = await postMatches(
      jsonRequest("http://localhost/api/matches", {
        department: "Computer Engineering",
        graduationYear: 2027,
        skills: ["React"],
        targetCompanies: [],
        targetRoles: [],
        preferredCities: ["Pune"],
        objective: "interview_preparation",
      })
    );

    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error.code).toBe("INVALID_PREFERENCES");
    expect(data.error.fields.targetCompanies).toBeTruthy();
  });

  it("returns sorted results for a valid match request without private fields", async () => {
    const res = await postMatches(
      jsonRequest("http://localhost/api/matches", DEMO_STUDENT_PREFERENCES)
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.matches.length).toBeGreaterThan(0);
    expect(data.matches.length).toBeLessThanOrEqual(5);

    for (let i = 1; i < data.matches.length; i++) {
      expect(data.matches[i - 1].score).toBeGreaterThanOrEqual(data.matches[i].score);
    }

    const raw = JSON.stringify(data);
    expect(raw).not.toContain("@example.com");
    expect(raw).not.toContain("example.invalid");
    expect(raw).not.toContain("preferredContactMethod");
    expect(raw).not.toContain("whatsappNumber");
    expect(raw).not.toContain("linkedinUrl");
  });

  it("never returns hidden alumni in match results and rejects hidden alumni on outreach", async () => {
    const matchRes = await postMatches(
      jsonRequest("http://localhost/api/matches", {
        ...DEMO_STUDENT_PREFERENCES,
        targetCompanies: ["Google", "Microsoft"],
        limit: 20,
      })
    );
    const matchData = await matchRes.json();
    const ids = matchData.matches.map((m: { alumniId: string }) => m.alumniId);
    expect(ids).not.toContain("demo-alumni-27"); // visibility: hidden

    const outreachRes = await postOutreach(
      jsonRequest("http://localhost/api/outreach", {
        studentId: "demo-student",
        alumniId: "demo-alumni-27",
        channel: "email",
        tone: "friendly",
        objective: "interview_preparation",
      })
    );
    expect(outreachRes.status).toBe(404);
  });

  it("returns status 404 for unknown alumni ID on outreach and interactions", async () => {
    const outreachRes = await postOutreach(
      jsonRequest("http://localhost/api/outreach", {
        studentId: "demo-student",
        alumniId: "non-existent-alumni-999",
        channel: "email",
        tone: "friendly",
        objective: "advice",
      })
    );
    expect(outreachRes.status).toBe(404);

    const interactionRes = await postInteractions(
      jsonRequest("http://localhost/api/interactions", {
        alumniId: "non-existent-alumni-999",
        score: 80,
        status: "saved",
      })
    );
    expect(interactionRes.status).toBe(404);
  });

  it("returns safe 400 error messages without stack traces on malformed JSON", async () => {
    const badReq = new Request("http://localhost/api/matches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad-json",
    });

    const res = await postMatches(badReq);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("INVALID_JSON");
    expect(JSON.stringify(body)).not.toContain("SyntaxError");
    expect(JSON.stringify(body)).not.toContain("at ");
  });

  it("validates alumni opt-in consent and never exposes private email or contact method", async () => {
    const missingConsent = await postAlumniJoin(
      jsonRequest("http://localhost/api/alumni/join", {
        fullName: "Rohan Test",
        email: "private.secret@example.invalid",
        campusName: "Demo Campus",
        graduationYear: 2022,
        department: "Computer Engineering",
        company: "Atlassian",
        jobTitle: "Frontend Engineer",
        city: "Pune",
        skills: ["React"],
        helpTopics: ["interview_preparation"],
        monthlyCapacity: 3,
        preferredContactMethod: "Private Phone Relay",
        isAvailable: true,
        visibilityConsent: false,
      })
    );
    expect(missingConsent.status).toBe(400);

    const validJoin = await postAlumniJoin(
      jsonRequest("http://localhost/api/alumni/join", {
        fullName: "Rohan Test",
        email: "private.secret@example.invalid",
        campusName: "Demo Campus",
        graduationYear: 2022,
        department: "Computer Engineering",
        company: "Atlassian",
        jobTitle: "Frontend Engineer",
        city: "Pune",
        skills: ["React", "TypeScript"],
        helpTopics: ["interview_preparation"],
        monthlyCapacity: 3,
        preferredContactMethod: "Private Phone Relay",
        whatsappConsent: true,
        whatsappNumber: "+91 98765 43210",
        emailConsent: true,
        linkedinConsent: true,
        linkedinUrl: "https://www.linkedin.com/in/rohan-test/",
        preferredChannel: "whatsapp",
        isAvailable: true,
        visibilityConsent: true,
      })
    );
    expect(validJoin.status).toBe(201);
    const data = await validJoin.json();
    expect(data.submission.verificationStatus).toBe("pending_verification");
    expect(data.submission.whatsappConsent).toBe(true);
    const serialized = JSON.stringify(data);
    expect(serialized).not.toContain("private.secret@example.invalid");
    expect(serialized).not.toContain("Private Phone Relay");
    expect(serialized).not.toContain("preferredContactMethod");
    expect(serialized).not.toContain("98765");
    expect(serialized).not.toContain("linkedin.com/in/rohan-test");
  });
});

describe("Outreach Handoff API Contracts (Phase 6B.3)", () => {
  beforeEach(() => {
    resetGeneralApiRateLimitsForTests();
    resetHandoffRateLimitsForTests();
    resetServerOutreachStateForTests();
  });

  it("returns 403 when channel consent is false", async () => {
    const res = await postHandoff(
      jsonRequest("http://localhost/api/outreach/handoff", {
        studentProfileId: "student-test-1",
        alumniId: "demo-alumni-22", // all consents false
        channel: "whatsapp",
        message: "Hi Pranav, quick question about data science.",
      })
    );
    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.error.code).toBe("CHANNEL_NOT_CONSENTED");
  });

  it("returns 409 when alumnus is at capacity", async () => {
    const res = await postHandoff(
      jsonRequest("http://localhost/api/outreach/handoff", {
        studentProfileId: "student-test-2",
        alumniId: "demo-alumni-26", // currentRequests: 3, monthlyCapacity: 3
        channel: "whatsapp",
        message: "Hi Omkar, quick question about frontend interviews.",
      })
    );
    expect(res.status).toBe(409);
    const data = await res.json();
    expect(data.error.code).toBe("ALUMNI_AT_CAPACITY");
  });

  it("returns 429 after the 11th request in an hour from one student", async () => {
    const targets = [
      "demo-alumni-01",
      "demo-alumni-02",
      "demo-alumni-03",
      "demo-alumni-04",
    ];
    // 10 allowed requests across multiple alumni (max 3 per alumni pair/day)
    for (let i = 0; i < 10; i++) {
      const okRes = await postHandoff(
        jsonRequest("http://localhost/api/outreach/handoff", {
          studentProfileId: "rate-limit-student",
          alumniId: targets[Math.floor(i / 3)],
          channel: "whatsapp",
          message: `Hi! Valid outreach draft ${i + 1}.`,
        })
      );
      expect(okRes.status).toBe(200);
    }

    const eleventh = await postHandoff(
      jsonRequest("http://localhost/api/outreach/handoff", {
        studentProfileId: "rate-limit-student",
        alumniId: "demo-alumni-05",
        channel: "whatsapp",
        message: "Hi! Eleventh attempt in the same hour.",
      })
    );
    expect(eleventh.status).toBe(429);
    const data = await eleventh.json();
    expect(data.error.code).toBe("RATE_LIMITED");
  });

  it("returns 404 for unknown alumni ID and 400 for invalid message tokens", async () => {
    const notFoundRes = await postHandoff(
      jsonRequest("http://localhost/api/outreach/handoff", {
        studentProfileId: "student-test-3",
        alumniId: "missing-alumni-404",
        channel: "whatsapp",
        message: "Hello there!",
      })
    );
    expect(notFoundRes.status).toBe(404);

    const invalidMsgRes = await postHandoff(
      jsonRequest("http://localhost/api/outreach/handoff", {
        studentProfileId: "student-test-3",
        alumniId: "demo-alumni-01",
        channel: "gmail",
        message: "Hi {{alumniFirstName}}, quick question.",
      })
    );
    expect(invalidMsgRes.status).toBe(400);
    const body = await invalidMsgRes.json();
    expect(body.error.code).toBe("INVALID_MESSAGE");
  });

  it("returns 200 with no-recipient WhatsApp form for demo alumni and leaks no private fields outside url", async () => {
    const waRes = await postHandoff(
      jsonRequest("http://localhost/api/outreach/handoff", {
        studentProfileId: "student-test-4",
        alumniId: "demo-alumni-01",
        savedMatchId: "saved-demo-alumni-01",
        channel: "whatsapp",
        message: "Hi Riya, quick frontend question.",
      })
    );
    expect(waRes.status).toBe(200);
    const waData = await waRes.json();
    expect(waData.url.startsWith("https://wa.me/?text=")).toBe(true);
    expect(waData.status).toBe("opened_in_channel");
    expect(waData.email).toBeUndefined();
    expect(waData.whatsappNumber).toBeUndefined();
    expect(waData.linkedinUrl).toBeUndefined();

    const gmailRes = await postHandoff(
      jsonRequest("http://localhost/api/outreach/handoff", {
        studentProfileId: "student-test-4",
        alumniId: "demo-alumni-01",
        channel: "gmail",
        subject: "Campus Guidance",
        message: "Hi Riya, quick frontend question.",
      })
    );
    expect(gmailRes.status).toBe(200);
    const gmailData = await gmailRes.json();
    expect(gmailData.url).toContain("https://mail.google.com/mail/");
    expect(gmailData.email).toBeUndefined();
    expect(gmailData.linkedinUrl).toBeUndefined();
  });

  it("increments alumnus currentRequests exactly once when contacted is confirmed", async () => {
    const repo = getAlumniRepository();
    const before = await repo.getPublicAlumniById("demo-alumni-01");
    const initialRequests = before?.currentRequests ?? 1;

    const firstConfirm = await postInteractions(
      jsonRequest("http://localhost/api/interactions", {
        studentProfileId: "student-confirm-1",
        alumniId: "demo-alumni-01",
        score: 97,
        status: "contacted",
        channel: "whatsapp",
      })
    );
    expect(firstConfirm.status).toBe(200);
    const firstBody = await firstConfirm.json();
    expect(firstBody.interaction.incrementedCapacity).toBe(true);
    expect(firstBody.interaction.contactedAt).toBeTruthy();

    const afterFirst = await repo.getPublicAlumniById("demo-alumni-01");
    expect(afterFirst?.currentRequests).toBe(initialRequests + 1);

    // Repeating contacted for same student+alumnus must not double-increment
    const secondConfirm = await postInteractions(
      jsonRequest("http://localhost/api/interactions", {
        studentProfileId: "student-confirm-1",
        alumniId: "demo-alumni-01",
        score: 97,
        status: "contacted",
        channel: "gmail",
      })
    );
    const secondBody = await secondConfirm.json();
    expect(secondBody.interaction.incrementedCapacity).toBe(false);

    const afterSecond = await repo.getPublicAlumniById("demo-alumni-01");
    expect(afterSecond?.currentRequests).toBe(initialRequests + 1);
  });

  it("enforces per-endpoint rate limiting (429) and rejects malformed/oversized JSON", async () => {
    const malformedRes = await postMatches(
      new Request("http://localhost/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{bad-json",
      })
    );
    expect(malformedRes.status).toBe(400);
    const malformedBody = await malformedRes.json();
    expect(malformedBody.error.code).toBe("INVALID_JSON");

    const oversizedRes = await postMatches(
      new Request("http://localhost/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ padding: "x".repeat(20_000) }),
      })
    );
    expect(oversizedRes.status).toBe(413);
    const oversizedBody = await oversizedRes.json();
    expect(oversizedBody.error.code).toBe("PAYLOAD_TOO_LARGE");

    for (let i = 0; i < 20; i++) {
      const res = await postAlumniJoin(
        new Request("http://localhost/api/alumni/join", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "203.0.113.77",
          },
          body: JSON.stringify({}),
        })
      );
      expect(res.status).toBe(400);
    }

    const throttled = await postAlumniJoin(
      new Request("http://localhost/api/alumni/join", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "203.0.113.77",
        },
        body: JSON.stringify({}),
      })
    );
    expect(throttled.status).toBe(429);
    expect(throttled.headers.get("Retry-After")).toBe("60");
    const throttledBody = await throttled.json();
    expect(throttledBody.error.code).toBe("TOO_MANY_REQUESTS");
  });
});
