import {
  CAREERS,
  DIMENSION_CODES,
  DIMENSION_MAP,
  QUESTIONS,
} from "@/data/vocational-data";
import type {
  AssessmentResultPayload,
  CareerItem,
  CareerRecommendation,
  DimensionCode,
  QuestionItem,
} from "@/lib/types";

export interface AnswerInput {
  questionId: string;
  value: number; // 1..5
}

/**
 * Pure deterministic RIASEC scoring engine.
 * Normalizes each dimension score to [0, 100] based on Likert 1..5 answers.
 */
export function calculateDimensionScores(
  answers: AnswerInput[],
  questionList: QuestionItem[] = QUESTIONS
): Record<DimensionCode, number> {
  const questionById = new Map(questionList.map((q) => [q.id, q]));
  const weightedSum: Record<DimensionCode, number> = {
    R: 0,
    I: 0,
    A: 0,
    S: 0,
    E: 0,
    C: 0,
  };
  const maxPossible: Record<DimensionCode, number> = {
    R: 0,
    I: 0,
    A: 0,
    S: 0,
    E: 0,
    C: 0,
  };

  for (const ans of answers) {
    const q = questionById.get(ans.questionId);
    if (!q) continue;
    const clamped = Math.max(1, Math.min(5, Math.round(ans.value)));
    const w = q.weight > 0 ? q.weight : 1;
    weightedSum[q.dimensionCode] += clamped * w;
    maxPossible[q.dimensionCode] += 5 * w;
  }

  const scores = {} as Record<DimensionCode, number>;
  for (const code of DIMENSION_CODES) {
    if (maxPossible[code] === 0) {
      scores[code] = 0;
    } else {
      const pct = (weightedSum[code] / maxPossible[code]) * 100;
      scores[code] = Math.round(Math.max(0, Math.min(100, pct)) * 10) / 10;
    }
  }
  return scores;
}

/**
 * Computes cosine similarity between user RIASEC vector and career vector,
 * returning an affinity percentage in [0, 100]. Safe against zero vectors.
 */
export function cosineAffinity(
  userScores: Record<DimensionCode, number>,
  careerWeights: Record<DimensionCode, number>
): number {
  let dot = 0;
  let normU = 0;
  let normC = 0;

  for (const code of DIMENSION_CODES) {
    const u = Math.max(0, userScores[code] ?? 0);
    const c = Math.max(0, careerWeights[code] ?? 0);
    dot += u * c;
    normU += u * u;
    normC += c * c;
  }

  const denom = Math.sqrt(normU) * Math.sqrt(normC);
  if (denom === 0) return 0;

  const sim = Math.max(0, Math.min(1, dot / denom));
  return Math.round(sim * 1000) / 10;
}

export function getHollandCode(scores: Record<DimensionCode, number>): string {
  return [...DIMENSION_CODES]
    .sort((a, b) => scores[b] - scores[a] || a.localeCompare(b))
    .slice(0, 3)
    .join("");
}

export function buildCareerRecommendations(
  userScores: Record<DimensionCode, number>,
  careers: CareerItem[] = CAREERS,
  topN = 5
): CareerRecommendation[] {
  const userRanked = [...DIMENSION_CODES].sort((a, b) => userScores[b] - userScores[a]);

  const ranked = careers.map((career) => {
    const affinity = cosineAffinity(userScores, career.weights);

    // Find top overlapping dimensions (high for both user and career)
    const matchingDimensions = [...DIMENSION_CODES]
      .sort(
        (a, b) =>
          (userScores[b] / 100) * career.weights[b] -
          (userScores[a] / 100) * career.weights[a]
      )
      .slice(0, 2);

    const d1 = DIMENSION_MAP[matchingDimensions[0]];
    const d2 = DIMENSION_MAP[matchingDimensions[1]];

    const explanationEs = `Tu perfil destaca en ${d1.nameEs} (${userScores[d1.code]}%) y ${d2.nameEs} (${userScores[d2.code]}%), dimensiones clave para ${career.nameEs}.`;
    const explanationEn = `Your profile stands out in ${d1.nameEn} (${userScores[d1.code]}%) and ${d2.nameEn} (${userScores[d2.code]}%), which are core dimensions for ${career.nameEn}.`;

    return {
      slug: career.slug,
      affinity,
      matchingDimensions,
      explanationEs,
      explanationEn,
      _topMatchTieBreak: userRanked.indexOf(matchingDimensions[0]),
    };
  });

  return ranked
    .sort(
      (a, b) =>
        b.affinity - a.affinity || a._topMatchTieBreak - b._topMatchTieBreak
    )
    .slice(0, topN)
    .map(({ _topMatchTieBreak: _, ...rest }) => rest);
}

/**
 * Deterministic (mock) AI narrative generator. Used by default at zero cost
 * and as a safe fallback whenever no external AI provider is configured.
 */
export function buildMockNarrative(
  hollandCode: string,
  scores: Record<DimensionCode, number>,
  topCareers: CareerRecommendation[]
): { es: string; en: string } {
  const letters = hollandCode.split("") as DimensionCode[];
  const namesEs = letters.map((c) => DIMENSION_MAP[c].nameEs).join(", ");
  const namesEn = letters.map((c) => DIMENSION_MAP[c].nameEn).join(", ");
  const primary = DIMENSION_MAP[letters[0]];
  const topCareer = topCareers[0];

  const es = `Tu código vocacional RIASEC es ${hollandCode} (${namesEs}). Tu mayor fortaleza está en la dimensión ${primary.nameEs} (${scores[primary.code]}%), lo que sugiere que disfrutas ${primary.descriptionEs.toLowerCase()} Tu principal afinidad (${topCareer?.affinity ?? 0}%) apunta hacia opciones donde puedes combinar tus intereses naturales con habilidades de alto impacto.`;
  const en = `Your RIASEC vocational code is ${hollandCode} (${namesEn}). Your strongest dimension is ${primary.nameEn} (${scores[primary.code]}%), meaning ${primary.descriptionEn.toLowerCase()} Your top match (${topCareer?.affinity ?? 0}%) points toward paths where you can combine your natural interests with high-impact skills.`;

  return { es, en };
}

export function evaluateAssessment(
  assessmentId: string,
  answers: AnswerInput[],
  questionList: QuestionItem[] = QUESTIONS,
  careers: CareerItem[] = CAREERS
): AssessmentResultPayload {
  const dimensionScores = calculateDimensionScores(answers, questionList);
  const hollandCode = getHollandCode(dimensionScores);
  const topCareers = buildCareerRecommendations(dimensionScores, careers, 5);
  const narrative = buildMockNarrative(hollandCode, dimensionScores, topCareers);

  return {
    assessmentId,
    hollandCode,
    dimensionScores,
    topCareers,
    aiNarrativeEs: narrative.es,
    aiNarrativeEn: narrative.en,
    completedAt: new Date().toISOString(),
  };
}
