import { describe, expect, it } from "vitest";
import {
  buildCareerRecommendations,
  calculateDimensionScores,
  cosineAffinity,
  evaluateAssessment,
  getHollandCode,
} from "@/lib/scoring";
import { sanitizeCsvCell } from "@/lib/security";
import { QUESTIONS } from "@/data/vocational-data";

describe("RIASEC Scoring Engine", () => {
  it("normalizes extreme answers toward Investigative (I) accurately", () => {
    const answers = QUESTIONS.map((q) => ({
      questionId: q.id,
      value: q.dimensionCode === "I" ? 5 : 1,
    }));
    const scores = calculateDimensionScores(answers);

    expect(scores.I).toBe(100);
    expect(scores.R).toBe(20);
    expect(scores.A).toBe(20);
    expect(scores.S).toBe(20);
    expect(scores.E).toBe(20);
    expect(scores.C).toBe(20);

    const code = getHollandCode(scores);
    expect(code[0]).toBe("I");
  });

  it("handles zero vectors safely without NaN or division by zero", () => {
    const zero = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
    expect(cosineAffinity(zero, zero)).toBe(0);
    expect(cosineAffinity(zero, { R: 1, I: 0, A: 0, S: 0, E: 0, C: 0 })).toBe(0);
  });

  it("returns Top 5 careers sorted descending by affinity within [0, 100]", () => {
    const answers = QUESTIONS.map((q) => ({
      questionId: q.id,
      value: q.dimensionCode === "S" ? 5 : q.dimensionCode === "I" ? 4 : 2,
    }));
    const result = evaluateAssessment("test-id-1", answers);

    expect(result.topCareers).toHaveLength(5);
    for (let i = 0; i < result.topCareers.length; i++) {
      const rec = result.topCareers[i];
      expect(rec.affinity).toBeGreaterThanOrEqual(0);
      expect(rec.affinity).toBeLessThanOrEqual(100);
      expect(rec.explanationEs.length).toBeGreaterThan(10);
      expect(rec.explanationEn.length).toBeGreaterThan(10);
      if (i > 0) {
        expect(result.topCareers[i - 1].affinity).toBeGreaterThanOrEqual(rec.affinity);
      }
    }
  });

  it("recommends artistic careers when A is maximized", () => {
    const scores = { R: 20, I: 30, A: 100, S: 40, E: 40, C: 20 };
    const top = buildCareerRecommendations(scores, undefined, 3);
    const slugs = top.map((t) => t.slug);
    expect(
      slugs.some((s) =>
        ["diseno-grafico-ux", "tecnologia-multimedia", "arquitectura", "comunicacion-social"].includes(s)
      )
    ).toBe(true);
  });
});

describe("Security Helpers", () => {
  it("neutralizes CSV formula injection payloads", () => {
    expect(sanitizeCsvCell("=CMD|' /C calc'!A0")).toBe(`"'=CMD|' /C calc'!A0"`);
    expect(sanitizeCsvCell("+1+1")).toBe(`"'+1+1"`);
    expect(sanitizeCsvCell("@SUM(A1:A2)")).toBe(`"'@SUM(A1:A2)"`);
    expect(sanitizeCsvCell("Normal text")).toBe(`"Normal text"`);
  });
});
