import { describe, expect, it } from "vitest";
import { DEMO_ALUMNI } from "@/lib/demo-data/alumni";
import { DEMO_STUDENT_PREFERENCES } from "@/lib/demo-data/student";
import {
  evaluateCandidate,
  rankMatches,
  scoreCompany,
  scoreLocation,
  scoreRole,
  scoreSkills,
} from "@/lib/matching/score";
import { WEIGHT_PRESETS } from "@/lib/matching/presets";
import type { AlumniProfile } from "@/lib/matching/types";

function makeAlumnus(overrides: Partial<AlumniProfile>): AlumniProfile {
  return {
    id: "test-alumni-01",
    profileId: "profile-test-01",
    fullName: "Test Alumnus",
    email: "private.test@example.invalid",
    campusName: "Sahyadri Institute of Technology (Demo Campus)",
    department: "Computer Engineering",
    graduationYear: 2023,
    city: "Pune",
    isRemoteOpen: false,
    bio: "Fictional test alumnus.",
    company: "Microsoft",
    jobTitle: "Frontend Engineer",
    roleFamily: "frontend",
    skills: ["React", "TypeScript", "SQL"],
    helpTopics: ["interview_preparation", "understand_role"],
    industries: ["Software"],
    isOptedIn: true,
    isAvailable: true,
    monthlyCapacity: 3,
    currentRequests: 1,
    isVerified: true,
    visibility: "visible",
    preferredContactMethod: "Portal relay (private)",
    whatsappNumber: null,
    whatsappConsent: true,
    emailConsent: true,
    linkedinUrl: null,
    linkedinConsent: true,
    preferredChannel: "email",
    isDemo: true,
    ...overrides,
  };
}

describe("Explainable Matching Engine (Section 21.1)", () => {
  it("1. exact target-company match receives the expected company score", () => {
    const companyEval = scoreCompany(["Microsoft", "Atlassian"], "Microsoft", 1.0, 0.8);
    expect(companyEval.score).toBe(1.0);
    expect(companyEval.matchedCompany).toBe(true);

    const candidate = evaluateCandidate(
      {
        department: "Computer Engineering",
        graduationYear: 2027,
        skills: ["React"],
        targetCompanies: ["Microsoft"],
        targetRoles: ["Frontend Engineer"],
        preferredCities: ["Pune"],
        objective: "default",
      },
      makeAlumnus({ company: "Microsoft" }),
      WEIGHT_PRESETS.default.weights
    );
    expect(candidate.breakdown.company).toBe(30);
  });

  it("2. company aliases are treated as equal", () => {
    const msft = scoreCompany(["Microsoft"], "Microsoft India", 0.5, 0.5);
    const tcs = scoreCompany(["TCS"], "Tata Consultancy Services", 0.5, 0.5);
    const google = scoreCompany(["Google"], "Google India", 0.5, 0.5);

    expect(msft.score).toBe(1.0);
    expect(tcs.score).toBe(1.0);
    expect(google.score).toBe(1.0);
  });

  it("3. same role family scores below an exact role and above an unrelated role", () => {
    const exact = scoreRole(["Frontend Engineer"], "Frontend Engineer", "frontend");
    const sameFamily = scoreRole(["Frontend Engineer"], "UI Engineer", "frontend");
    const relatedFamily = scoreRole(
      ["Frontend Engineer"],
      "Software Engineer",
      "fullstack"
    );
    const unrelated = scoreRole(["Frontend Engineer"], "Data Scientist", "data_science");

    expect(exact.score).toBe(1.0);
    expect(sameFamily.score).toBe(0.8);
    expect(relatedFamily.score).toBe(0.5);
    expect(unrelated.score).toBe(0);
    expect(sameFamily.score).toBeLessThan(exact.score);
    expect(sameFamily.score).toBeGreaterThan(unrelated.score);
  });

  it("4. skill normalisation treats React.js and react as equivalent", () => {
    const res = scoreSkills(["React.js", "JS"], ["react", "JavaScript"]);
    expect(res.score).toBeGreaterThan(0.5);
    expect(res.sharedSkills).toHaveLength(2);
  });

  it("5. unavailable or unopted/hidden/unverified alumni are excluded", () => {
    const result = rankMatches(DEMO_STUDENT_PREFERENCES, DEMO_ALUMNI, { limit: 20 });
    const returnedIds = result.matches.map((m) => m.alumniId);

    expect(returnedIds).not.toContain("demo-alumni-24"); // isOptedIn: false
    expect(returnedIds).not.toContain("demo-alumni-25"); // isAvailable: false
    expect(returnedIds).not.toContain("demo-alumni-27"); // visibility: hidden
    expect(returnedIds).not.toContain("demo-alumni-28"); // isVerified: false
  });

  it("6. alumni at full capacity are excluded", () => {
    const result = rankMatches(DEMO_STUDENT_PREFERENCES, DEMO_ALUMNI, { limit: 20 });
    const returnedIds = result.matches.map((m) => m.alumniId);
    expect(returnedIds).not.toContain("demo-alumni-26"); // currentRequests === monthlyCapacity
  });

  it("7. missing city data does not crash scoring", () => {
    const loc = scoreLocation(["Pune", "Bengaluru"], undefined, false);
    expect(loc.score).toBe(0);

    const evaluated = evaluateCandidate(
      {
        department: "Computer Engineering",
        graduationYear: 2027,
        skills: ["React"],
        targetCompanies: ["Microsoft"],
        targetRoles: ["Frontend Engineer"],
        preferredCities: ["Pune"],
        objective: "default",
      },
      makeAlumnus({ city: "" }),
      WEIGHT_PRESETS.default.weights
    );
    expect(evaluated.score).toBeGreaterThanOrEqual(0);
    expect(evaluated.score).toBeLessThanOrEqual(100);
  });

  it("8. an empty skill list returns a valid zero skill score", () => {
    const emptyStudent = scoreSkills([], ["React", "TypeScript"]);
    const emptyAlumni = scoreSkills(["React", "TypeScript"], []);

    expect(emptyStudent.score).toBe(0);
    expect(emptyStudent.sharedSkills).toEqual([]);
    expect(emptyAlumni.score).toBe(0);
    expect(emptyAlumni.sharedSkills).toEqual([]);
  });

  it("9. scores remain between 0 and 100 across presets and extremes", () => {
    for (const preset of Object.keys(WEIGHT_PRESETS) as Array<
      keyof typeof WEIGHT_PRESETS
    >) {
      const result = rankMatches(
        { ...DEMO_STUDENT_PREFERENCES, presetOverride: preset },
        DEMO_ALUMNI,
        { limit: 20 }
      );
      for (const match of result.matches) {
        expect(match.score).toBeGreaterThanOrEqual(0);
        expect(match.score).toBeLessThanOrEqual(100);
        expect(Number.isInteger(match.score)).toBe(true);
      }
    }
  });

  it("10. ranking is stable when scores tie (availability ratio, shared skills, name)", () => {
    const pool: AlumniProfile[] = [
      makeAlumnus({
        id: "tie-c",
        fullName: "Zara Tied",
        currentRequests: 2,
        monthlyCapacity: 4, // 0.5 ratio
      }),
      makeAlumnus({
        id: "tie-b",
        fullName: "Beta Tied",
        currentRequests: 1,
        monthlyCapacity: 4, // 0.25 ratio
      }),
      makeAlumnus({
        id: "tie-a",
        fullName: "Alpha Tied",
        currentRequests: 1,
        monthlyCapacity: 4, // 0.25 ratio, alphabetically earlier
      }),
    ];

    const res = rankMatches(
      {
        department: "Computer Engineering",
        graduationYear: 2027,
        skills: ["React", "TypeScript", "SQL"],
        targetCompanies: ["Microsoft"],
        targetRoles: ["Frontend Engineer"],
        preferredCities: ["Pune"],
        objective: "interview_preparation",
      },
      pool
    );

    expect(res.matches.map((m) => m.alumniId)).toEqual(["tie-a", "tie-b", "tie-c"]);
  });

  it("11. changing the objective changes the weight breakdown and ranking context", () => {
    const jobSearch = rankMatches(
      { ...DEMO_STUDENT_PREFERENCES, objective: "job_search" },
      DEMO_ALUMNI
    );
    const relocation = rankMatches(
      { ...DEMO_STUDENT_PREFERENCES, objective: "relocation" },
      DEMO_ALUMNI
    );

    expect(jobSearch.meta.weights.company).toBe(35);
    expect(jobSearch.meta.weights.location).toBe(5);
    expect(relocation.meta.weights.company).toBe(25);
    expect(relocation.meta.weights.location).toBe(25);
    expect(jobSearch.matches[0].breakdown.company).not.toBe(
      relocation.matches[0].breakdown.company
    );
  });

  it("12. explanations are based only on true matching fields and never leak private fields", () => {
    const result = rankMatches(DEMO_STUDENT_PREFERENCES, DEMO_ALUMNI);
    const top = result.matches[0];

    expect(top.reasons.length).toBeGreaterThanOrEqual(2);
    expect(top.reasons.some((r) => r.includes("Microsoft"))).toBe(true);

    // Ensure private fields are stripped
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain("@example.com");
    expect(serialized).not.toContain("example.invalid");
    expect(serialized).not.toContain("preferredContactMethod");
    expect(serialized).not.toContain("whatsappNumber");
    expect(serialized).not.toContain("linkedinUrl");
  });

  it("13. triggers closest-available recovery suggestions when no candidate scores above 35", () => {
    const impossibleContext = rankMatches(
      {
        department: "Civil Engineering",
        graduationYear: 2027,
        skills: ["AutoCAD"],
        targetCompanies: ["NonExistentCorp"],
        targetRoles: ["Structural Engineer"],
        preferredCities: ["Jaipur"],
        objective: "understand_role",
      },
      DEMO_ALUMNI
    );

    expect(impossibleContext.recovery?.isLowScoreFallback).toBe(true);
    expect(impossibleContext.recovery?.suggestions.length).toBeGreaterThan(0);
    expect(impossibleContext.matches.length).toBeGreaterThan(0);
    expect(impossibleContext.matches[0].isClosestFallback).toBe(true);
  });
});
