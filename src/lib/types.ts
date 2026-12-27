export type Locale = "es" | "en";
export type DimensionCode = "R" | "I" | "A" | "S" | "E" | "C";
export type EducationLevel = "university" | "technological" | "technical";
export type DemandLevel = "high" | "medium" | "growing";

export interface VocationalDimension {
  code: DimensionCode;
  nameEs: string;
  nameEn: string;
  descriptionEs: string;
  descriptionEn: string;
  colorHex: string;
}

export interface QuestionItem {
  id: string;
  sectionNumber: number;
  sortOrder: number;
  dimensionCode: DimensionCode;
  textEs: string;
  textEn: string;
  weight: number;
}

export interface CareerItem {
  slug: string;
  nameEs: string;
  nameEn: string;
  areaEs: string;
  areaEn: string;
  level: EducationLevel;
  descriptionEs: string;
  descriptionEn: string;
  durationSemesters: number;
  demandLevel: DemandLevel;
  subjectsEs: string[];
  subjectsEn: string[];
  skillsEs: string[];
  skillsEn: string[];
  workEnvironmentsEs: string[];
  workEnvironmentsEn: string[];
  relatedSlugs: string[];
  weights: Record<DimensionCode, number>;
}

export interface CareerRecommendation {
  slug: string;
  affinity: number; // 0..100
  matchingDimensions: DimensionCode[];
  explanationEs: string;
  explanationEn: string;
}

export interface AssessmentResultPayload {
  assessmentId: string;
  hollandCode: string;
  dimensionScores: Record<DimensionCode, number>;
  topCareers: CareerRecommendation[];
  aiNarrativeEs: string;
  aiNarrativeEn: string;
  completedAt: string;
}
