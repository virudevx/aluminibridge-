import {
  renderDeterministicOutreach,
  type OutreachTemplateInput,
} from "@/lib/outreach/templates";
import { VALIDATION_LIMITS } from "@/lib/validation/schemas";

export interface GeneratedOutreachResult {
  content: string;
  generationMethod: "template" | "ai";
  characterCount: number;
  usedFallback: boolean;
}

const DISALLOWED_PATTERNS = [
  /\bplease refer me immediately\b/i,
  /\bundefined\b/i,
  /\bnull\b/i,
];

function isValidRewrittenMessage(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (trimmed.length > VALIDATION_LIMITS.messageMax) return false;
  return !DISALLOWED_PATTERNS.some((pattern) => pattern.test(trimmed));
}

export async function generateOutreachMessage(
  input: OutreachTemplateInput,
  options: { useAiRewrite?: boolean } = {}
): Promise<GeneratedOutreachResult> {
  const deterministic = renderDeterministicOutreach(input);

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!options.useAiRewrite || !apiKey) {
    return {
      content: deterministic,
      generationMethod: "template",
      characterCount: deterministic.length,
      usedFallback: Boolean(options.useAiRewrite && !apiKey),
    };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.4,
        max_tokens: 350,
        messages: [
          {
            role: "system",
            content:
              "You refine student-to-alumnus outreach drafts for clarity and politeness. Never invent facts, achievements, or mutual connections. Keep referral requests strictly guidance-first and never demand an immediate referral. Keep the message concise and under 1800 characters.",
          },
          {
            role: "user",
            content: `Polish this ${input.channel} outreach message in a ${input.tone} tone without adding any new facts:\n\n${deterministic}`,
          },
        ],
      }),
    });

    clearTimeout(timeout);

    if (!response.ok) {
      return {
        content: deterministic,
        generationMethod: "template",
        characterCount: deterministic.length,
        usedFallback: true,
      };
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rewritten = data.choices?.[0]?.message?.content?.trim() ?? "";

    if (!isValidRewrittenMessage(rewritten)) {
      return {
        content: deterministic,
        generationMethod: "template",
        characterCount: deterministic.length,
        usedFallback: true,
      };
    }

    return {
      content: rewritten,
      generationMethod: "ai",
      characterCount: rewritten.length,
      usedFallback: false,
    };
  } catch {
    return {
      content: deterministic,
      generationMethod: "template",
      characterCount: deterministic.length,
      usedFallback: true,
    };
  }
}
