import {
  FORTUNE_READING_TOPICS,
  type FortuneEngineResults,
  type FortuneReadingSubjectFrame,
  type FortuneReadingTopic,
  type ReadingEvidenceReference,
  type ReadingEvidenceRole,
} from "./types";
import { FORTUNE_ENGINE_WEIGHTS } from "./types";

type EngineName = keyof FortuneEngineResults;
type Candidate = {
  engine: EngineName;
  path: string;
  ruleId: string;
  role: ReadingEvidenceRole;
  field?: "sun" | "moon" | "hour" | "day" | "month" | "year";
};

/** Policy contract for later language generation; this module does not generate prose. */
export const FORTUNE_READING_RULESET = {
  version: "6.12.0",
  weights: FORTUNE_ENGINE_WEIGHTS,
  weightMeaning: "qualitative-contribution-not-score",
  missingEvidence: "withhold-topic-without-generic-fill",
  uncertainty: "preserve-source-status-and-qualify-claims",
  conflict: "preserve-each-source-and-do-not-force-reconciliation",
  agreement: "require-explicit-cross-engine-comparison-rule",
  duplicateMeaning: "avoid-repeating-the-same-meaning-across-topics",
  negativeTone: "non-deterministic-and-non-alarming",
} as const;

/**
 * Explicit source-field associations only. These are evidence-routing choices,
 * not validated rules that infer personality, fate, or agreement between systems.
 */
const TOPIC_CANDIDATES: Record<FortuneReadingTopic, readonly Candidate[]> = {
  overallProfile: [
    { engine: "ziwei", path: "/chart/lifePalace", ruleId: "overall.ziwei.life-palace", role: "self-context" },
    { engine: "ziwei", path: "/chart/fiveElementsBureau", ruleId: "overall.ziwei.bureau-context", role: "self-context" },
    { engine: "saju", path: "/chart/dayMaster", ruleId: "overall.saju.day-master", role: "self-context" },
    { engine: "astrology", path: "/chart/sun", ruleId: "overall.astrology.sun-sign", role: "self-context", field: "sun" },
  ],
  personalityAndBehavior: [
    { engine: "ziwei", path: "/chart/mainStars", ruleId: "personality.ziwei.main-stars", role: "behavior-context" },
    { engine: "saju", path: "/chart/analysis/pillars/day", ruleId: "personality.saju.day-analysis", role: "behavior-context", field: "day" },
    { engine: "saju", path: "/chart/pillars/hour", ruleId: "personality.saju.hour-pillar", role: "behavior-context", field: "hour" },
    { engine: "saju", path: "/chart/analysis/pillars/hour", ruleId: "personality.saju.hour-analysis", role: "behavior-context", field: "hour" },
  ],
  strengthsAndGrowth: [
    { engine: "saju", path: "/chart/analysis/elementDistribution", ruleId: "growth.saju.element-distribution", role: "element-context" },
    { engine: "ziwei", path: "/chart/transformations", ruleId: "growth.ziwei.transformations", role: "element-context" },
  ],
  relationships: [
    { engine: "ziwei", path: "@palace:spouse", ruleId: "relationships.ziwei.spouse-palace", role: "relationship-context" },
    { engine: "saju", path: "/chart/pillars/day", ruleId: "relationships.saju.day-pillar", role: "relationship-context", field: "day" },
    { engine: "astrology", path: "/chart/moon", ruleId: "relationships.astrology.moon-sign", role: "relationship-context", field: "moon" },
  ],
  workAndCareer: [
    { engine: "ziwei", path: "@palace:career", ruleId: "career.ziwei.career-palace", role: "career-context" },
    { engine: "saju", path: "/chart/analysis/pillars/month", ruleId: "career.saju.month-analysis", role: "career-context", field: "month" },
  ],
  moneyDisposition: [
    { engine: "ziwei", path: "@palace:wealth", ruleId: "money.ziwei.wealth-palace", role: "wealth-context" },
    { engine: "saju", path: "/chart/analysis/pillars/year", ruleId: "money.saju.year-analysis", role: "wealth-context", field: "year" },
  ],
  lifeFlow: [
    { engine: "ziwei", path: "/chart/majorLimits", ruleId: "life-flow.ziwei.major-limits", role: "time-context" },
    { engine: "saju", path: "/chart/pillars/year", ruleId: "life-flow.saju.year-pillar", role: "time-context", field: "year" },
  ],
};

export const FORTUNE_TOPIC_INTERPRETATION_RULES = TOPIC_CANDIDATES;

function getAtPath(value: unknown, path: string): unknown {
  return path.split("/").filter(Boolean).reduce<unknown>((current, segment) => {
    if (!current || typeof current !== "object") return undefined;
    const key = segment.replaceAll("~1", "/").replaceAll("~0", "~");
    return (current as Record<string, unknown>)[key];
  }, value);
}

function sourcePath(candidate: Candidate, engines: FortuneEngineResults): string | null {
  if (!candidate.path.startsWith("@palace:")) return candidate.path;
  const code = candidate.path.slice("@palace:".length);
  const palaces = engines.ziwei.result?.chart.palaces;
  const index = palaces?.findIndex(({ palace }) => palace.code === code) ?? -1;
  return index < 0 ? null : `/chart/palaces/${index}`;
}

function hasEvidenceValue(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.values(value).some(hasEvidenceValue);
  return true;
}

function relevantUncertaintyCodes(candidate: Candidate, result: unknown): string[] {
  if (!result || typeof result !== "object") return [];
  const uncertainties = (result as { uncertainty?: Array<{ code?: string; affectedPillars?: string[]; appliesTo?: string[] }> }).uncertainty ?? [];
  return uncertainties
    .filter((item) => {
      if (!candidate.field) return true;
      if (item.affectedPillars) return item.affectedPillars.includes(candidate.field);
      if (item.appliesTo) return item.appliesTo.includes(candidate.field);
      return true;
    })
    .flatMap(({ code }) => code ? [code] : []);
}

function engineUnavailableReason(engines: FortuneEngineResults, candidates: readonly Candidate[]): "engine-unavailable" | "missing-input" | "no-supported-mapping" {
  if (!candidates.length) return "no-supported-mapping";
  if (candidates.every(({ engine }) => engines[engine].status === "rejected" || engines[engine].status === "error" || !engines[engine].result)) {
    return "engine-unavailable";
  }
  return "missing-input";
}

/** Adds references to existing, non-null result fields; never writes interpretation text. */
export function mapReadingEvidence(engines: FortuneEngineResults): FortuneReadingSubjectFrame {
  const topics = {} as FortuneReadingSubjectFrame["topics"];
  const withheld: FortuneReadingSubjectFrame["synthesis"]["withheld"] = [];

  for (const topic of FORTUNE_READING_TOPICS) {
    const candidates = TOPIC_CANDIDATES[topic];
    const evidence: ReadingEvidenceReference[] = [];
    for (const candidate of candidates) {
      const result = engines[candidate.engine].result;
      if (!result || engines[candidate.engine].status === "rejected" || engines[candidate.engine].status === "error") continue;
      const path = sourcePath(candidate, engines);
      if (!path || !hasEvidenceValue(getAtPath(result, path))) continue;
      evidence.push({
        engine: candidate.engine,
        sourcePath: path,
        ruleId: candidate.ruleId,
        role: candidate.role,
        // Calculation outputs are not upgraded by structural checks or library agreement.
        validation: "unverified",
        uncertaintyCodes: relevantUncertaintyCodes(candidate, result),
      });
    }

    topics[topic] = {
      status: evidence.length ? "not-generated" : "insufficient-evidence",
      evidence,
      statements: [],
    };
    if (!evidence.length) {
      withheld.push({ topic, reasonCode: engineUnavailableReason(engines, candidates), evidence: [] });
    }
  }

  return {
    status: "not-generated",
    topics,
    // Presence of multiple systems is not proof that they agree or conflict.
    synthesis: { shared: [], complementary: [], conflicting: [], withheld },
  };
}
