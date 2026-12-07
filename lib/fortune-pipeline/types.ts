import type { AstrologyChartResult } from "../astrology/types";
import type { SajuChartResult } from "../saju/types";
import type { ZiweiChartResult } from "../ziwei/types";
import type { BirthProfile } from "../../types/birth-profile";
import type { ProductType } from "../../types/product";

export const FORTUNE_ENGINE_WEIGHTS = {
  ziwei: 0.5,
  saju: 0.3,
  astrology: 0.2,
} as const;

export type EngineStatus = "complete" | "partial" | "rejected" | "error";

export interface EngineValidationSummary {
  structural: "valid" | "invalid";
  /** Existing engines all explicitly report false; integration never upgrades this status. */
  independentAccuracy: "unverified";
  messages: string[];
}

export interface EngineResult<T> {
  weight: number;
  status: EngineStatus;
  result: T | null;
  validation: EngineValidationSummary;
  uncertainty: string[];
  error: { code: string; message: string } | null;
}

export interface FortuneEngineResults {
  ziwei: EngineResult<ZiweiChartResult>;
  saju: EngineResult<SajuChartResult>;
  astrology: EngineResult<AstrologyChartResult>;
}

export const FORTUNE_READING_TOPICS = [
  "overallProfile",
  "personalityAndBehavior",
  "strengthsAndGrowth",
  "relationships",
  "workAndCareer",
  "moneyDisposition",
  "lifeFlow",
] as const;

export type FortuneReadingTopic = (typeof FORTUNE_READING_TOPICS)[number];
export type ReadingEvidenceValidation = "verified" | "partially-verified" | "unverified";
export type ReadingEvidenceRole = "self-context" | "behavior-context" | "element-context" | "relationship-context" | "career-context" | "wealth-context" | "time-context";
export type ReadingGenerationStatus = "not-generated" | "partial" | "ready";
export type ReadingTopicStatus = "not-generated" | "insufficient-evidence" | "draft" | "ready";

/** Points to an existing calculation result; it does not itself make an interpretation. */
export interface ReadingEvidenceReference {
  engine: keyof FortuneEngineResults;
  /** JSON Pointer relative to that engine's result in the corresponding FortuneSubjectResult. */
  sourcePath: string;
  /** Stable rule identifier and non-scoring role for future interpretation; neither asserts accuracy. */
  ruleId: string;
  role: ReadingEvidenceRole;
  validation: ReadingEvidenceValidation;
  uncertaintyCodes: string[];
}

export interface ReadingStatement {
  id: string;
  topic: FortuneReadingTopic;
  /** Plain-language sentence, populated only by a future interpretation step. */
  text: string;
  evidence: ReadingEvidenceReference[];
}

export interface ReadingRelation {
  topic: FortuneReadingTopic;
  statementIds: string[];
  evidence: ReadingEvidenceReference[];
}

export interface ReadingWithheldItem {
  topic: FortuneReadingTopic;
  reasonCode: "missing-input" | "engine-unavailable" | "unverified-calculation" | "no-supported-mapping";
  evidence: ReadingEvidenceReference[];
}

export interface FortuneReadingSubjectFrame {
  status: ReadingGenerationStatus;
  topics: Record<FortuneReadingTopic, { status: ReadingTopicStatus; evidence: ReadingEvidenceReference[]; statements: ReadingStatement[] }>;
  synthesis: {
    shared: ReadingRelation[];
    complementary: ReadingRelation[];
    conflicting: ReadingRelation[];
    withheld: ReadingWithheldItem[];
  };
}

export type FortuneReadingContext =
  | {
      status: ReadingGenerationStatus;
      rulesetVersion: "6.12.0";
      weightMeaning: "qualitative-contribution-not-score";
      subjects: { single: FortuneReadingSubjectFrame; firstPerson: null; secondPerson: null };
      relationship: null;
    }
  | {
      status: ReadingGenerationStatus;
      rulesetVersion: "6.12.0";
      weightMeaning: "qualitative-contribution-not-score";
      subjects: { single: null; firstPerson: FortuneReadingSubjectFrame; secondPerson: FortuneReadingSubjectFrame };
      relationship: { status: ReadingGenerationStatus; synthesis: FortuneReadingSubjectFrame["synthesis"] };
    };

export interface FortuneSubjectResult {
  engines: FortuneEngineResults;
}

export type FortunePipelineInput =
  | { product: "total" | "new-year"; profile: BirthProfile }
  | { product: "compatibility"; firstPerson: BirthProfile; secondPerson: BirthProfile };

interface FortunePipelineBase {
  schemaVersion: "1.3.0";
  product: ProductType;
  status: "complete" | "partial" | "rejected";
  weights: typeof FORTUNE_ENGINE_WEIGHTS;
  reading: FortuneReadingContext;
  /** Scoring and generated interpretation are intentionally out of scope. */
  analysis: null;
  errors: Array<{ person: "firstPerson" | "secondPerson" | null; engine: keyof FortuneEngineResults | null; code: string; message: string }>;
}

export interface SingleFortunePipelineResult extends FortunePipelineBase {
  product: "total" | "new-year";
  subject: FortuneSubjectResult;
}

export interface CompatibilityFortunePipelineResult extends FortunePipelineBase {
  product: "compatibility";
  subjects: {
    firstPerson: FortuneSubjectResult;
    secondPerson: FortuneSubjectResult;
  };
}

export type FortunePipelineResult = SingleFortunePipelineResult | CompatibilityFortunePipelineResult;
