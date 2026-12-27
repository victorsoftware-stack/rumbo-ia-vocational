import { z } from "zod";

export const answerSchema = z.object({
  questionId: z.string().min(1).max(64),
  value: z.number().int().min(1).max(5),
});

export const evaluateRequestSchema = z.object({
  assessmentId: z.string().min(1).max(120).optional(),
  answers: z.array(answerSchema).min(6).max(100),
});

export const pdfRequestSchema = z.object({
  locale: z.enum(["es", "en"]).default("es"),
  result: z.object({
    hollandCode: z.string().length(3),
    dimensionScores: z.object({
      R: z.number().min(0).max(100),
      I: z.number().min(0).max(100),
      A: z.number().min(0).max(100),
      S: z.number().min(0).max(100),
      E: z.number().min(0).max(100),
      C: z.number().min(0).max(100),
    }),
    answers: z.array(answerSchema).min(6).max(100).optional(),
  }),
});

/**
 * Neutralizes CSV/Spreadsheet formula injection (OWASP recommendation).
 */
export function sanitizeCsvCell(value: string): string {
  const trimmed = String(value ?? "");
  const dangerous = /^[=+\-@\t\r]/;
  const safe = dangerous.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${safe.replaceAll('"', '""')}"`;
}

/**
 * Lightweight in-memory rate limiter suitable for single-instance / edge guardrails.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  limit = 30,
  windowMs = 60_000
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = buckets.get(key);

  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }

  if (entry.count >= limit) {
    return { allowed: false, remaining: 0 };
  }

  entry.count += 1;
  return { allowed: true, remaining: limit - entry.count };
}
