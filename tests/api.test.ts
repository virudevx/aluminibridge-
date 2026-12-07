import { describe, expect, it } from "vitest";
import { POST as postMatches } from "@/app/api/matches/route";
import { POST as postOutreach } from "@/app/api/outreach/route";
import { POST as postInteractions } from "@/app/api/interactions/route";
import { POST as postAlumniJoin } from "@/app/api/alumni/join/route";
import { DEMO_STUDENT_PREFERENCES } from "@/lib/demo-data/student";

function jsonRequest(url: string, body: unknown): Request {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("API Route Contracts (Section 21.3)", () => {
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
        isAvailable: true,
        visibilityConsent: true,
      })
    );
    expect(validJoin.status).toBe(201);
    const data = await validJoin.json();
    expect(data.submission.verificationStatus).toBe("pending_verification");
    const serialized = JSON.stringify(data);
    expect(serialized).not.toContain("private.secret@example.invalid");
    expect(serialized).not.toContain("Private Phone Relay");
    expect(serialized).not.toContain("preferredContactMethod");
  });
});
