import { normalizeSkillList } from "@/lib/matching/normalize";
import type {
  OutreachChannel,
  OutreachPurpose,
  OutreachTone,
  PublicAlumniProfile,
} from "@/lib/types/domain";
import { VALIDATION_LIMITS } from "@/lib/validation/schemas";

export interface OutreachStudentContext {
  fullName: string;
  campusName: string;
  department: string;
  graduationYear: number;
  skills: string[];
  targetCompanies: string[];
  targetRoles: string[];
  introduction?: string;
  portfolioUrl?: string;
}

export interface OutreachTemplateInput {
  student: OutreachStudentContext;
  alumni: PublicAlumniProfile;
  channel: OutreachChannel;
  tone: OutreachTone;
  objective: OutreachPurpose;
}

function firstName(fullName: string): string {
  const cleaned = fullName.trim().split(/\s+/)[0];
  return cleaned || "there";
}

function pickSharedSkills(studentSkills: string[], alumniSkills: string[]): string[] {
  const sNorm = normalizeSkillList(studentSkills);
  const aNorm = normalizeSkillList(alumniSkills);
  const aSet = new Set(aNorm.canonical);

  const shared: string[] = [];
  for (const canonical of sNorm.canonical) {
    if (aSet.has(canonical)) {
      const label = sNorm.displayMap.get(canonical) ?? canonical;
      shared.push(label);
    }
  }
  return shared;
}

function buildSpecificQuestion(
  objective: OutreachPurpose,
  alumni: PublicAlumniProfile,
  targetRole: string
): string {
  switch (objective) {
    case "interview_preparation":
      return `what areas helped you most when preparing for ${alumni.jobTitle} interviews at ${alumni.company}`;
    case "resume_feedback":
      return `whether my recent projects align well with what ${alumni.company} looks for in entry-level ${targetRole} candidates`;
    case "company_culture":
      return `how teams collaborate and onboard early-career engineers at ${alumni.company}`;
    case "referral_guidance":
      return `whether my current background appears suitable for ${targetRole} opportunities—I would first value your honest feedback before considering any next steps`;
    case "advice":
    default:
      return `what skills or project habits mattered most in your transition into ${alumni.jobTitle} work at ${alumni.company}`;
  }
}

function buildObjectiveShortPhrase(objective: OutreachPurpose): string {
  switch (objective) {
    case "interview_preparation":
      return "preparing for interviews in this role";
    case "resume_feedback":
      return "framing my résumé and projects for this role";
    case "company_culture":
      return "your team culture and day-to-day workflow";
    case "referral_guidance":
      return "whether my experience looks ready for this kind of role";
    case "advice":
    default:
      return "breaking into this career path";
  }
}

function safePortfolioLine(url?: string): string {
  const trimmed = url?.trim() ?? "";
  if (!trimmed) return "";
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return "";
}

function formatStudentContextPhrase(
  introduction: string | undefined,
  dept: string
): string {
  const raw = introduction?.trim().replace(/[.!\s]+$/, "") ?? "";
  if (!raw) return `hands-on ${dept} coursework and projects`;

  // Lowercase standard prose openings (e.g. "Final-year ...") when embedded mid-sentence
  if (/^[A-Z][a-z]/.test(raw)) {
    return `${raw[0].toLowerCase()}${raw.slice(1)}`;
  }
  return raw;
}

/**
 * Generates a deterministic, editable, guidance-first outreach draft tailored
 * to the selected channel (`email`, `network_note`, `whatsapp`), tone, and objective
 * using shared campus, role, and canonical skill context without fabricated claims.
 */
export function renderDeterministicOutreach(input: OutreachTemplateInput): string {
  const { student, alumni, channel, tone, objective } = input;

  const alumniFirst = firstName(alumni.fullName);
  const studentFull = student.fullName.trim() || "Student";
  const studentFirst = firstName(studentFull);
  const campus = student.campusName.trim() || alumni.campusName;
  const dept = student.department.trim() || alumni.department;
  const gradYear = student.graduationYear || 2027;
  const targetRole =
    student.targetRoles.find((r) => r.trim().length > 0)?.trim() || alumni.jobTitle;

  const shared = pickSharedSkills(student.skills, alumni.skills);
  const primarySkill =
    shared[0] ?? student.skills.find((s) => s.trim().length > 0)?.trim() ?? dept;
  const skillsPhrase =
    shared.length >= 2
      ? `${shared[0]} and ${shared[1]}`
      : shared.length === 1
        ? shared[0]
        : `${dept} coursework`;

  const specificQuestion = buildSpecificQuestion(objective, alumni, targetRole);
  const shortObjective = buildObjectiveShortPhrase(objective);
  const studentContext = formatStudentContextPhrase(student.introduction, dept);
  const portfolioLine = safePortfolioLine(student.portfolioUrl);

  let raw = "";

  if (channel === "network_note") {
    if (tone === "formal") {
      raw = `Hello ${alumniFirst}, I am ${studentFull}, a ${gradYear} ${dept} student at ${campus}. Your work as ${alumni.jobTitle} at ${alumni.company} aligns closely with my interest in ${targetRole} roles and my focus on ${primarySkill}. If your schedule permits, may I ask one brief question about ${shortObjective}?`;
    } else if (tone === "concise") {
      raw = `Hi ${alumniFirst}, I'm ${studentFirst} (${gradYear} ${dept}, ${campus}). Seeing your ${alumni.jobTitle} role at ${alumni.company} and shared ${primarySkill} focus stood out as I prepare for ${targetRole} roles. Could I ask one quick question about ${shortObjective}?`;
    } else {
      raw = `Hi ${alumniFirst}, I'm ${studentFirst}, a ${gradYear} ${dept} student from ${campus}. I found your experience as ${alumni.jobTitle} at ${alumni.company} especially relevant as I'm preparing for ${targetRole} roles and working with ${primarySkill}. If you have a moment, could I ask one or two quick questions about ${shortObjective}? Thank you!`;
    }
  } else if (channel === "whatsapp") {
    if (tone === "formal") {
      raw = `Hello ${alumniFirst}, I hope you are doing well. I am ${studentFull}, a ${gradYear} ${dept} student at ${campus}. I came across your campus alumni profile as ${alumni.jobTitle} at ${alumni.company}. Because I am preparing for ${targetRole} roles with experience in ${skillsPhrase}, I would be grateful to ask ${specificQuestion}. No rush at all—thank you for your time.`;
    } else if (tone === "concise") {
      raw = `Hi ${alumniFirst}, I'm ${studentFirst} from ${campus} (${gradYear} ${dept}). I'm targeting ${targetRole} roles and building with ${skillsPhrase}. Seeing your journey as ${alumni.jobTitle} at ${alumni.company}, I'd love your quick view on ${specificQuestion}. Thanks!${portfolioLine ? `\nPortfolio: ${portfolioLine}` : ""}`;
    } else {
      raw = `Hi ${alumniFirst}! I'm ${studentFirst}, a ${gradYear} ${dept} student at ${campus}. I saw your alumni profile as ${alumni.jobTitle} at ${alumni.company} while preparing for ${targetRole} roles. Your background with ${skillsPhrase} really resonated since I'm currently focusing on ${studentContext}. When you have a spare minute, I'd love to ask ${specificQuestion}. Completely understand if you're busy—thank you!${portfolioLine ? `\nLink: ${portfolioLine}` : ""}`;
    }
  } else {
    // Email channel
    const subjectPrefix =
      tone === "formal"
        ? `Subject: Career guidance request from a fellow ${campus} student`
        : tone === "concise"
          ? `Subject: Quick question from a ${campus} ${dept} student`
          : `Subject: Guidance from a fellow ${campus} student`;

    const greeting = tone === "friendly" ? `Hi ${alumniFirst},` : `Hello ${alumniFirst},`;

    const opening =
      tone === "concise"
        ? `I'm ${studentFull}, a ${gradYear} ${dept} student at ${campus}, reaching out after seeing your alumni profile as ${alumni.jobTitle} at ${alumni.company} while exploring ${targetRole} roles.`
        : `I'm ${studentFull}, a ${gradYear} ${dept} student at ${campus}. I came across your alumni profile while researching ${targetRole} opportunities at ${alumni.company}.`;

    const sharedContextPara =
      shared.length > 0
        ? `Your experience with ${skillsPhrase} stood out because I am currently building those same skills through ${studentContext}.`
        : `Your path as ${alumni.jobTitle} stood out as I am building my foundation through ${studentContext}.`;

    const referralSafeExtra =
      objective === "referral_guidance"
        ? " I would first value your feedback on whether my experience appears suitable for this kind of role before considering any application steps."
        : "";

    const closingNote =
      tone === "concise"
        ? `I would appreciate your brief thoughts on ${specificQuestion}.${referralSafeExtra}\n\nThank you for your time—even a two-line reply would help.`
        : `I would value your perspective on ${specificQuestion}.${referralSafeExtra}\n\nIf you have 10–15 minutes sometime, I would be grateful for a short conversation or even a brief reply by email. I understand you may be busy, so there is no pressure.`;

    const signatureLines = [
      tone === "formal" ? "Sincerely," : "Thank you,",
      studentFull,
      ...(portfolioLine ? [portfolioLine] : []),
    ].join("\n");

    raw = `${subjectPrefix}\n\n${greeting}\n\n${opening}\n\n${sharedContextPara} ${closingNote}\n\n${signatureLines}`;
  }

  const sanitized = raw.replace(/\bundefined\b|\bnull\b/gi, "").trim();
  if (sanitized.length <= VALIDATION_LIMITS.messageMax) {
    return sanitized;
  }
  return `${sanitized.slice(0, VALIDATION_LIMITS.messageMax - 3).trimEnd()}...`;
}
