import { NextResponse } from "next/server";
import type { z } from "zod";
import { formatZodErrors } from "@/lib/validation/schemas";

const DEFAULT_MAX_BODY_BYTES = 16_384;
const MINUTE_MS = 60_000;
const apiRateBuckets = new Map<string, number[]>();

export type ParsedRequestResult<T> =
  { ok: true; data: T } | { ok: false; response: NextResponse };

/**
 * Parses, size-guards, and Zod-validates an incoming JSON API request.
 * Returns structured 400/413 error responses without exposing stack traces.
 */
export async function parseValidatedJson<T>(
  request: Request,
  schema: z.ZodType<T>,
  options: {
    invalidCode: string;
    overrideInvalidMessage?: (fields: Record<string, string>, fallback: string) => string;
    maxBytes?: number;
  }
): Promise<ParsedRequestResult<T>> {
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BODY_BYTES;
  const contentLength = Number(request.headers.get("content-length") ?? "0");

  if (contentLength > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: {
            code: "PAYLOAD_TOO_LARGE",
            message: "Request payload exceeds the maximum allowed size.",
          },
        },
        { status: 413 }
      ),
    };
  }

  const rawText = await request.text();
  if (rawText.length > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: {
            code: "PAYLOAD_TOO_LARGE",
            message: "Request payload exceeds the maximum allowed size.",
          },
        },
        { status: 413 }
      ),
    };
  }

  let body: unknown;
  try {
    body = rawText ? JSON.parse(rawText) : {};
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: {
            code: "INVALID_JSON",
            message: "Request body must be valid JSON.",
          },
        },
        { status: 400 }
      ),
    };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const formatted = formatZodErrors(parsed.error);
    const message = options.overrideInvalidMessage
      ? options.overrideInvalidMessage(formatted.fields, formatted.message)
      : formatted.message;

    return {
      ok: false,
      response: NextResponse.json(
        {
          error: {
            code: options.invalidCode,
            message,
            fields: formatted.fields,
          },
        },
        { status: 400 }
      ),
    };
  }

  return { ok: true, data: parsed.data };
}

/**
 * Lightweight per-client sliding window guard for write/compute endpoints.
 * Falls back cleanly in single-instance / Demo Mode runtimes.
 */
export function enforceApiRateLimit(
  request: Request,
  bucketPrefix: string,
  maxPerMinute = 60
): NextResponse | null {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const key = `${bucketPrefix}::${forwarded || "local"}`;
  const now = Date.now();
  const recent = (apiRateBuckets.get(key) ?? []).filter((ts) => ts > now - MINUTE_MS);

  if (recent.length >= maxPerMinute) {
    apiRateBuckets.set(key, recent);
    return NextResponse.json(
      {
        error: {
          code: "TOO_MANY_REQUESTS",
          message:
            "Too many requests in a short window. Please wait a moment and try again.",
        },
      },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }

  recent.push(now);
  apiRateBuckets.set(key, recent);
  return null;
}

export function resetGeneralApiRateLimitsForTests(): void {
  apiRateBuckets.clear();
}

export function apiServerError(code: string, message: string): NextResponse {
  return NextResponse.json(
    {
      error: {
        code,
        message,
      },
    },
    { status: 500 }
  );
}
