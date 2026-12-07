import { describe, expect, it } from "vitest";
import {
  inferRoleFamily,
  normalizeCity,
  normalizeCompany,
  normalizeSkill,
  normalizeSkillList,
} from "@/lib/matching/normalize";

describe("Matching normalization", () => {
  it("normalizes skill aliases and strips punctuation cleanly", () => {
    expect(normalizeSkill("React.js")).toBe("react");
    expect(normalizeSkill("react")).toBe("react");
    expect(normalizeSkill("  JS ")).toBe("javascript");
    expect(normalizeSkill("JavaScript")).toBe("javascript");
    expect(normalizeSkill("TS")).toBe("typescript");
    expect(normalizeSkill("Next.js")).toBe("nextjs");
    expect(normalizeSkill("Node.js")).toBe("nodejs");
  });

  it("deduplicates normalized skills while preserving readable display names", () => {
    const result = normalizeSkillList(["React.js", "react", "TypeScript", "TS", "  "]);
    expect(result.canonical).toEqual(["react", "typescript"]);
    expect(result.displayMap.get("react")).toBe("React.js");
  });

  it("treats known company aliases as equal", () => {
    expect(normalizeCompany("Microsoft India")).toBe("microsoft");
    expect(normalizeCompany("Microsoft")).toBe("microsoft");
    expect(normalizeCompany("Tata Consultancy Services")).toBe("tcs");
    expect(normalizeCompany("TCS")).toBe("tcs");
    expect(normalizeCompany("Google India")).toBe("google");
    expect(normalizeCompany("Google")).toBe("google");
  });

  it("normalizes city aliases consistently", () => {
    expect(normalizeCity("Bangalore")).toBe("bengaluru");
    expect(normalizeCity("Bengaluru")).toBe("bengaluru");
    expect(normalizeCity("Gurugram")).toBe("delhi ncr");
    expect(normalizeCity("Noida")).toBe("delhi ncr");
    expect(normalizeCity("  Pune  ")).toBe("pune");
  });

  it("maps role titles into deterministic role families", () => {
    expect(inferRoleFamily("React Developer")).toBe("frontend");
    expect(inferRoleFamily("UI Engineer")).toBe("frontend");
    expect(inferRoleFamily("API Engineer")).toBe("backend");
    expect(inferRoleFamily("Software Engineer")).toBe("fullstack");
    expect(inferRoleFamily("Site Reliability Engineer")).toBe("cloud_devops");
  });
});
