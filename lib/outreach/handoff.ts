export type HandoffChannel = "whatsapp" | "gmail" | "mailto" | "linkedin";

export interface HandoffInput {
  channel: HandoffChannel;
  message: string;
  subject?: string;
  recipient?: string | null;
  defaultCountryCode?: string;
  fallbackSearch?: { name: string; company: string };
}

export interface HandoffResult {
  url: string;
  mode: "open_url" | "copy_then_open";
  copyText?: string;
  instruction: string;
  warnings: string[];
}

export class HandoffValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "HandoffValidationError";
  }
}

const DISALLOWED_TOKENS = [/\bundefined\b/i, /\bnull\b/i, /\{\{/, /\}\}/];

function normaliseLineEndings(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

function assertValidMessage(message: string): string {
  const normalized = normaliseLineEndings(message).trim();
  if (!normalized) {
    throw new HandoffValidationError(
      "Your message is empty or contains unfilled fields. Regenerate the draft."
    );
  }
  for (const pattern of DISALLOWED_TOKENS) {
    if (pattern.test(normalized)) {
      throw new HandoffValidationError(
        "Your message is empty or contains unfilled fields. Regenerate the draft."
      );
    }
  }
  return normalized;
}

export function normalisePhone(
  raw: string,
  defaultCountryCode = "91"
): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const hadPlusPrefix = trimmed.startsWith("+");
  const hadDoubleZero = trimmed.startsWith("00");
  let digits = trimmed.replace(/\D/g, "");
  if (!digits) return null;

  if (hadDoubleZero && digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  const cleanCode = defaultCountryCode.replace(/\D/g, "");
  if (!hadPlusPrefix && !hadDoubleZero && digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  if (digits.length < 8 || digits.length > 15) {
    return null;
  }

  if (!hadPlusPrefix && !hadDoubleZero && cleanCode && digits.length <= 10) {
    digits = `${cleanCode}${digits}`;
  }

  if (digits.length < 8 || digits.length > 15) {
    return null;
  }

  return digits;
}

export function isValidLinkedInProfileUrl(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  const match = /^https:\/\/(www\.)?linkedin\.com\/in\/([A-Za-z0-9\-_%]+)\/?(\?.*)?$/i.exec(
    trimmed
  );
  return Boolean(match && match[2] && match[2].length >= 2);
}

function splitSubjectAndBody(
  subject: string,
  rawBody: string
): { subject: string; body: string } {
  const normalized = normaliseLineEndings(rawBody).trim();
  const lines = normalized.split("\n");
  const firstLine = lines[0]?.trim() ?? "";

  if (/^subject:\s*/i.test(firstLine)) {
    const parsedSubject = firstLine.replace(/^subject:\s*/i, "").trim();
    const restBody = lines.slice(1).join("\n").trimStart();
    return {
      subject: subject.trim() || parsedSubject || "Guidance request from campus student",
      body: restBody,
    };
  }

  return {
    subject: subject.trim() || "Guidance request from campus student",
    body: normalized,
  };
}

export function buildWhatsAppLink(
  message: string,
  phone?: string | null,
  defaultCountryCode = "91"
): HandoffResult {
  const normalizedMessage = assertValidMessage(message);
  const warnings: string[] = [];

  if (normalizedMessage.length > 1500) {
    warnings.push(
      "WhatsApp message exceeds 1,500 characters; long URLs may truncate on some devices."
    );
  }

  const normalizedPhone = phone
    ? normalisePhone(phone, defaultCountryCode)
    : null;

  if (!normalizedPhone) {
    warnings.push(
      "No WhatsApp number on file, you will choose the contact in WhatsApp."
    );
  }

  const encoded = encodeURIComponent(normalizedMessage);
  const url = normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;

  return {
    url,
    mode: "open_url",
    instruction:
      "WhatsApp will open with your message ready. Review it and press Send.",
    warnings,
  };
}

export function buildGmailLink(
  to: string | null,
  subject: string,
  body: string
): HandoffResult {
  const validatedRaw = assertValidMessage(body);
  const parts = splitSubjectAndBody(subject, validatedRaw);
  const cleanBody = assertValidMessage(parts.body);
  const warnings: string[] = [];

  const cleanTo = to?.trim() || null;
  if (!cleanTo) {
    warnings.push(
      "No email recipient on file; enter the alumnus email address in Gmail."
    );
  }

  const params: string[] = ["view=cm", "fs=1"];
  if (cleanTo) {
    params.push(`to=${encodeURIComponent(cleanTo)}`);
  }
  params.push(`su=${encodeURIComponent(parts.subject)}`);
  params.push(`body=${encodeURIComponent(cleanBody)}`);

  const url = `https://mail.google.com/mail/?${params.join("&")}`;

  if (url.length > 2000) {
    warnings.push(
      "Gmail compose URL exceeds 2,000 characters; your default mail app (mailto:) is recommended."
    );
  }

  return {
    url,
    mode: "open_url",
    instruction:
      "Gmail compose will open with recipient, subject, and draft filled. Review and press Send.",
    warnings,
  };
}

export function buildMailtoLink(
  to: string | null,
  subject: string,
  body: string
): HandoffResult {
  const validatedRaw = assertValidMessage(body);
  const parts = splitSubjectAndBody(subject, validatedRaw);
  const cleanBody = assertValidMessage(parts.body);
  const warnings: string[] = [];

  const cleanTo = to?.replace(/[\r\n\s]/g, "").trim() || "";
  if (!cleanTo) {
    warnings.push(
      "No email recipient on file; enter the alumnus email address in your mail client."
    );
  }

  const url = `mailto:${cleanTo}?subject=${encodeURIComponent(
    parts.subject
  )}&body=${encodeURIComponent(cleanBody)}`;

  return {
    url,
    mode: "open_url",
    instruction:
      "Your default mail app will open with the draft filled. Review and press Send.",
    warnings,
  };
}

export function buildLinkedInHandoff(
  message: string,
  profileUrl: string | null,
  fallbackSearch: { name: string; company: string }
): HandoffResult {
  const cleanMessage = assertValidMessage(message);
  const warnings: string[] = [];

  const validUrl =
    profileUrl && isValidLinkedInProfileUrl(profileUrl) ? profileUrl.trim() : null;

  let url = validUrl;
  if (!url) {
    const query = `${fallbackSearch.name} ${fallbackSearch.company}`.trim();
    url = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(
      query
    )}`;
    warnings.push(
      "No LinkedIn profile URL on file; opening LinkedIn people search instead."
    );
  }

  return {
    url,
    mode: "copy_then_open",
    copyText: cleanMessage,
    instruction:
      "Your message is copied. On the LinkedIn profile, click Message, paste, and send.",
    warnings,
  };
}

export function buildHandoff(input: HandoffInput): HandoffResult {
  switch (input.channel) {
    case "whatsapp":
      return buildWhatsAppLink(
        input.message,
        input.recipient,
        input.defaultCountryCode ?? "91"
      );
    case "gmail":
      return buildGmailLink(
        input.recipient ?? null,
        input.subject ?? "",
        input.message
      );
    case "mailto":
      return buildMailtoLink(
        input.recipient ?? null,
        input.subject ?? "",
        input.message
      );
    case "linkedin":
      return buildLinkedInHandoff(
        input.message,
        input.recipient ?? null,
        input.fallbackSearch ?? { name: "", company: "" }
      );
    default:
      throw new HandoffValidationError("Unsupported handoff channel.");
  }
}
