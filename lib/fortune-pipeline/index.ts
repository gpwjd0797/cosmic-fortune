import { generateAstrologyChart } from "../astrology";
import type { AstrologyChartResult } from "../astrology/types";
import { generateSajuChart } from "../saju";
import type { SajuChartResult } from "../saju/types";
import { generateZiweiChart } from "../ziwei";
import type { ZiweiChartResult } from "../ziwei/types";
import type { BirthProfile } from "../../types/birth-profile";
import { FORTUNE_READING_RULESET, mapReadingEvidence } from "./evidence-mapping";
import {
  FORTUNE_ENGINE_WEIGHTS,
  FORTUNE_READING_TOPICS,
  type EngineResult,
  type EngineStatus,
  type FortuneReadingContext,
  type FortuneReadingSubjectFrame,
  type FortunePipelineInput,
  type FortunePipelineResult,
  type FortuneSubjectResult,
  type FortuneEngineResults,
} from "./types";

export { FORTUNE_ENGINE_WEIGHTS } from "./types";
export { FORTUNE_READING_TOPICS } from "./types";
export { FORTUNE_READING_RULESET, FORTUNE_TOPIC_INTERPRETATION_RULES } from "./evidence-mapping";
export type * from "./types";

function emptyReadingSubject(): FortuneReadingSubjectFrame {
  const topics = {} as FortuneReadingSubjectFrame["topics"];
  const withheld: FortuneReadingSubjectFrame["synthesis"]["withheld"] = [];
  for (const topic of FORTUNE_READING_TOPICS) {
    topics[topic] = { status: "insufficient-evidence", evidence: [], statements: [] };
    withheld.push({ topic, reasonCode: "engine-unavailable", evidence: [] });
  }
  return {
    status: "not-generated",
    topics,
    synthesis: { shared: [], complementary: [], conflicting: [], withheld },
  };
}

function emptyReadingContext(product: FortunePipelineInput["product"]): FortuneReadingContext {
  if (product === "compatibility") {
    return {
      status: "not-generated",
      rulesetVersion: FORTUNE_READING_RULESET.version,
      weightMeaning: "qualitative-contribution-not-score",
      subjects: { single: null, firstPerson: emptyReadingSubject(), secondPerson: emptyReadingSubject() },
      relationship: { status: "not-generated", synthesis: { shared: [], complementary: [], conflicting: [], withheld: [] } },
    };
  }
  return {
    status: "not-generated",
    rulesetVersion: FORTUNE_READING_RULESET.version,
    weightMeaning: "qualitative-contribution-not-score",
    subjects: { single: emptyReadingSubject(), firstPerson: null, secondPerson: null },
    relationship: null,
  };
}

function summarize<T extends { status: EngineStatus; uncertainty: Array<{ message: string }>; error?: { code: string; message: string }; validation: { messages: string[] } }>(
  result: T,
  weight: number,
  structural: boolean,
): EngineResult<T> {
  return {
    weight,
    status: result.status,
    result,
    validation: {
      structural: structural ? "valid" : "invalid",
      independentAccuracy: "unverified",
      messages: result.validation.messages,
    },
    uncertainty: result.uncertainty.map(({ message }) => message),
    error: result.error ?? null,
  };
}

function caught<T>(engine: string, weight: number, error: unknown): EngineResult<T> {
  const message = error instanceof Error ? error.message : "계산 중 알 수 없는 오류가 발생했습니다.";
  return {
    weight,
    status: "error",
    result: null,
    validation: { structural: "invalid", independentAccuracy: "unverified", messages: [] },
    uncertainty: [],
    error: { code: `${engine}_unexpected_error`, message },
  };
}

function runEngine<T>(
  name: string,
  weight: number,
  run: () => T,
  inspect: (result: T) => EngineResult<T>,
): EngineResult<T> {
  try {
    return inspect(run());
  } catch (error) {
    return caught(name, weight, error);
  }
}

function calculateSubject(profile: BirthProfile): FortuneSubjectResult {
  const ziwei = runEngine<ZiweiChartResult>("ziwei", FORTUNE_ENGINE_WEIGHTS.ziwei,
    () => generateZiweiChart(profile), (result) => summarize(
      result, FORTUNE_ENGINE_WEIGHTS.ziwei, result.validation.isStructurallyValid,
    ));
  const saju = runEngine<SajuChartResult>("saju", FORTUNE_ENGINE_WEIGHTS.saju,
    () => generateSajuChart(profile), (result) => summarize(
      result, FORTUNE_ENGINE_WEIGHTS.saju, result.validation.isStructurallyValid,
    ));
  const astrology = runEngine<AstrologyChartResult>("astrology", FORTUNE_ENGINE_WEIGHTS.astrology,
    () => generateAstrologyChart(profile), (result) => summarize(
      result, FORTUNE_ENGINE_WEIGHTS.astrology, result.validation.isBirthInfoValid,
    ));
  return { engines: { ziwei, saju, astrology } };
}

function getStatus(subjects: FortuneSubjectResult[]): FortunePipelineResult["status"] {
  const statuses = subjects.flatMap((subject) => Object.values(subject.engines).map(({ status }) => status));
  if (statuses.every((status) => status === "rejected" || status === "error")) return "rejected";
  if (statuses.every((status) => status === "complete")) return "complete";
  return "partial";
}

function collectErrors(subjects: Array<{ person: "firstPerson" | "secondPerson" | null; subject: FortuneSubjectResult }>) {
  return subjects.flatMap(({ person, subject }) => Object.entries(subject.engines).flatMap(([engine, result]) =>
    result.error ? [{ person, engine: engine as keyof FortuneEngineResults, ...result.error }] : [],
  ));
}

function rejectedInput(product: "total" | "new-year" | "compatibility"): FortunePipelineResult {
  const error = { person: null, engine: null, code: "product_profile_mismatch", message: "상품 유형과 전달한 출생정보의 상품 유형이 일치하지 않습니다." } as const;
  const emptyEngine = <T>(weight: number): EngineResult<T> => ({
    weight,
    status: "rejected",
    result: null,
    validation: { structural: "invalid", independentAccuracy: "unverified", messages: [error.message] },
    uncertainty: [],
    error: { code: error.code, message: error.message },
  });
  const makeSubject = (): FortuneSubjectResult => ({ engines: {
    ziwei: emptyEngine<ZiweiChartResult>(FORTUNE_ENGINE_WEIGHTS.ziwei),
    saju: emptyEngine<SajuChartResult>(FORTUNE_ENGINE_WEIGHTS.saju),
    astrology: emptyEngine<AstrologyChartResult>(FORTUNE_ENGINE_WEIGHTS.astrology),
  } });
  const base = { schemaVersion: "1.3.0" as const, status: "rejected" as const, weights: FORTUNE_ENGINE_WEIGHTS, reading: emptyReadingContext(product), analysis: null, errors: [error] };
  return product === "compatibility"
    ? { ...base, product: "compatibility", subjects: { firstPerson: makeSubject(), secondPerson: makeSubject() } }
    : { ...base, product, subject: makeSubject() };
}

function profileMatchesProduct(profile: BirthProfile, product: FortunePipelineInput["product"]): boolean {
  return profile.product === product;
}

/** Runs existing calculators only; it does not score, interpret, store, or call external APIs. */
export function generateFortunePipeline(input: FortunePipelineInput): FortunePipelineResult {
  if (input.product === "compatibility") {
    if (!profileMatchesProduct(input.firstPerson, input.product) || !profileMatchesProduct(input.secondPerson, input.product)) return rejectedInput(input.product);
    const firstPerson = calculateSubject(input.firstPerson);
    const secondPerson = calculateSubject(input.secondPerson);
    const subjects = [firstPerson, secondPerson];
    return {
      schemaVersion: "1.3.0", product: input.product, status: getStatus(subjects), weights: FORTUNE_ENGINE_WEIGHTS,
      reading: {
        status: "not-generated", rulesetVersion: FORTUNE_READING_RULESET.version, weightMeaning: "qualitative-contribution-not-score",
        subjects: { single: null, firstPerson: mapReadingEvidence(firstPerson.engines), secondPerson: mapReadingEvidence(secondPerson.engines) },
        relationship: { status: "not-generated", synthesis: { shared: [], complementary: [], conflicting: [], withheld: [] } },
      },
      analysis: null, subjects: { firstPerson, secondPerson },
      errors: collectErrors(subjects.map((subject, index) => ({ person: index === 0 ? "firstPerson" : "secondPerson", subject }))),
    };
  }
  if (!profileMatchesProduct(input.profile, input.product)) return rejectedInput(input.product);
  const subject = calculateSubject(input.profile);
  return {
    schemaVersion: "1.3.0", product: input.product, status: getStatus([subject]), weights: FORTUNE_ENGINE_WEIGHTS,
    reading: {
      status: "not-generated", rulesetVersion: FORTUNE_READING_RULESET.version, weightMeaning: "qualitative-contribution-not-score",
      subjects: { single: mapReadingEvidence(subject.engines), firstPerson: null, secondPerson: null },
      relationship: null,
    },
    analysis: null, subject,
    errors: collectErrors([{ person: null, subject }]),
  };
}
