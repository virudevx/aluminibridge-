import { afterEach, describe, expect, it, vi } from "vitest";
import { DEMO_ALUMNI, toPublicAlumni } from "@/lib/demo-data/alumni";
import { DEMO_STUDENT_PREFERENCES } from "@/lib/demo-data/student";
import { generateOutreachMessage } from "@/lib/outreach/generate";
import { renderDeterministicOutreach } from "@/lib/outreach/templates";

const sampleAlumni = toPublicAlumni(DEMO_ALUMNI[0]); // Riya Deshmukh at Microsoft India

describe("Outreach Generator (Section 21.2)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("1. includes student and alumni names", () => {
    const text = renderDeterministicOutreach({
      student: DEMO_STUDENT_PREFERENCES,
      alumni: sampleAlumni,
      channel: "email",
      tone: "friendly",
      objective: "interview_preparation",
    });

    expect(text).toContain("Aarav Kulkarni");
    expect(text).toContain("Riya");
    expect(text).not.toContain("..");
  });

  it("2. includes the actual company and role", () => {
    const text = renderDeterministicOutreach({
      student: DEMO_STUDENT_PREFERENCES,
      alumni: sampleAlumni,
      channel: "network_note",
      tone: "concise",
      objective: "advice",
    });

    expect(text).toContain(sampleAlumni.company);
    expect(text).toContain(sampleAlumni.jobTitle);
  });

  it("3. never includes undefined or null strings even when optional fields are missing", () => {
    const text = renderDeterministicOutreach({
      student: {
        fullName: "Neha Rao",
        campusName: "Demo Campus",
        department: "Information Technology",
        graduationYear: 2027,
        skills: [],
        targetCompanies: [],
        targetRoles: [],
        introduction: undefined,
        portfolioUrl: undefined,
      },
      alumni: sampleAlumni,
      channel: "whatsapp",
      tone: "formal",
      objective: "company_culture",
    });

    expect(text.toLowerCase()).not.toContain("undefined");
    expect(text.toLowerCase()).not.toContain("null");
  });

  it("4. omits missing portfolio URL cleanly without trailing blank labels", () => {
    const text = renderDeterministicOutreach({
      student: {
        ...DEMO_STUDENT_PREFERENCES,
        portfolioUrl: "",
      },
      alumni: sampleAlumni,
      channel: "email",
      tone: "formal",
      objective: "resume_feedback",
    });

    expect(text).not.toContain("https://");
    expect(text).not.toContain("Portfolio:");
    expect(text.trim().endsWith("Aarav Kulkarni")).toBe(true);
  });

  it("5. referral objective produces guidance-first wording and never demands immediate referral", () => {
    const text = renderDeterministicOutreach({
      student: DEMO_STUDENT_PREFERENCES,
      alumni: sampleAlumni,
      channel: "email",
      tone: "friendly",
      objective: "referral_guidance",
    });

    expect(text.toLowerCase()).not.toContain("please refer me immediately");
    expect(text.toLowerCase()).toContain("feedback");
  });

  it("6. generated messages remain within the 2,000-character limit across all channels & tones", () => {
    const channels = ["email", "network_note", "whatsapp"] as const;
    const tones = ["concise", "friendly", "formal"] as const;
    const objectives = [
      "advice",
      "interview_preparation",
      "resume_feedback",
      "company_culture",
      "referral_guidance",
    ] as const;

    for (const channel of channels) {
      for (const tone of tones) {
        for (const objective of objectives) {
          const text = renderDeterministicOutreach({
            student: DEMO_STUDENT_PREFERENCES,
            alumni: sampleAlumni,
            channel,
            tone,
            objective,
          });
          expect(text.length).toBeGreaterThan(40);
          expect(text.length).toBeLessThanOrEqual(2000);
        }
      }
    }
  });

  it("7. falls back cleanly to deterministic template when optional AI generation fails", async () => {
    vi.stubEnv("OPENAI_API_KEY", "sk-test-fake-fallback");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Simulated upstream failure"))
    );

    const result = await generateOutreachMessage(
      {
        student: DEMO_STUDENT_PREFERENCES,
        alumni: sampleAlumni,
        channel: "email",
        tone: "friendly",
        objective: "interview_preparation",
      },
      { useAiRewrite: true }
    );

    expect(result.generationMethod).toBe("template");
    expect(result.usedFallback).toBe(true);
    expect(result.content).toContain("Riya");
    expect(result.characterCount).toBe(result.content.length);
  });
});
