import { describe, expect, it } from "vitest";
import type { BirthProfile } from "../../../types/birth-profile";
import { generateFortunePipeline } from "../index";
import { FORTUNE_READING_RULESET, FORTUNE_TOPIC_INTERPRETATION_RULES, mapReadingEvidence } from "../evidence-mapping";

function profile(overrides: Partial<BirthProfile> = {}): BirthProfile {
  return {
    product: "total", nickname: null, gender: "male", birthDate: "2000-08-16", calendarType: "solar", isLeapMonth: false,
    birthTime: { hour24: 11, minute: 30 }, isBirthTimeUnknown: false,
    birthCountry: "대한민국", birthCity: "서울", timezone: "Asia/Seoul", latitude: 37.5665, longitude: 126.978,
    consentToSave: false, consentTimestamp: null, ...overrides,
  };
}

function singleResult(overrides: Partial<BirthProfile> = {}) {
  const result = generateFortunePipeline({ product: "total", profile: profile(overrides) });
  if (result.product !== "total") throw new Error("Expected single subject result");
  return result;
}

describe("topic evidence mapping", () => {
  it("connects only present calculation fields and keeps interpretation ungenerated", () => {
    const result = singleResult();
    const frame = result.reading.subjects.single;
    if (!frame) throw new Error("Expected reading frame");

    expect(Object.values(frame.topics).every(({ evidence }) => evidence.length > 0)).toBe(true);
    expect(Object.values(frame.topics).flatMap(({ evidence }) => evidence).every(({ validation }) => validation === "unverified")).toBe(true);
    expect(Object.values(frame.topics).every(({ statements }) => statements.length === 0)).toBe(true);
    expect(frame.topics.overallProfile.evidence.map(({ engine, sourcePath }) => `${engine}:${sourcePath}`)).toEqual([
      "ziwei:/chart/lifePalace", "ziwei:/chart/fiveElementsBureau", "saju:/chart/dayMaster", "astrology:/chart/sun",
    ]);
    expect(frame.topics.workAndCareer.evidence.some(({ engine }) => engine === "astrology")).toBe(false);
    expect(result.schemaVersion).toBe("1.3.0");
    expect(result.reading.rulesetVersion).toBe("6.12.0");
    expect(frame.topics.overallProfile.evidence[0]).toMatchObject({
      ruleId: "overall.ziwei.life-palace", role: "self-context", validation: "unverified",
    });
  });

  it("does not create references to missing birth-time-dependent data", () => {
    const result = singleResult({ birthTime: null, isBirthTimeUnknown: true });
    const frame = result.reading.subjects.single;
    if (!frame) throw new Error("Expected reading frame");

    const evidence = Object.values(frame.topics).flatMap(({ evidence }) => evidence);
    expect(evidence.some(({ engine, sourcePath }) => engine === "ziwei" && ["/chart/lifePalace", "/chart/bodyPalace", "/chart/mainStars"].includes(sourcePath))).toBe(false);
    expect(evidence.some(({ engine, sourcePath }) => engine === "astrology" && sourcePath === "/chart/moon")).toBe(false);
    expect(result.subject.engines.saju.result?.chart.pillars.hour).toBeNull();
  });

  it("keeps evidence from available engines when one engine is unavailable", () => {
    const result = singleResult();
    const engines = {
      ...result.subject.engines,
      ziwei: { ...result.subject.engines.ziwei, status: "error" as const, result: null },
    };
    const frame = mapReadingEvidence(engines);
    expect(frame.topics.overallProfile.evidence.map(({ engine }) => engine)).toEqual(["saju", "astrology"]);
    expect(frame.topics.relationships.evidence.some(({ engine }) => engine === "astrology")).toBe(true);
    expect(frame.topics.workAndCareer.evidence.some(({ engine }) => engine === "ziwei")).toBe(false);
    expect(frame.topics.workAndCareer.evidence.some(({ engine }) => engine === "saju")).toBe(true);
    expect(frame.status).toBe("not-generated");
  });

  it("marks topics without any usable mapped data as insufficient and withheld", () => {
    const result = singleResult({ birthTime: null, isBirthTimeUnknown: true });
    const engines = Object.fromEntries(Object.entries(result.subject.engines).map(([name, engine]) => [
      name, { ...engine, status: "error" as const, result: null },
    ])) as typeof result.subject.engines;
    const frame = mapReadingEvidence(engines);
    expect(Object.values(frame.topics).every(({ status, evidence }) => status === "insufficient-evidence" && evidence.length === 0)).toBe(true);
    expect(frame.synthesis.withheld).toHaveLength(7);
    expect(frame.synthesis.withheld.every(({ reasonCode }) => reasonCode === "engine-unavailable")).toBe(true);
  });

  it("does not label differing system values as agreement or conflict without comparison rules", () => {
    const result = singleResult();
    const astrology = result.subject.engines.astrology;
    if (!astrology.result?.chart.sun) throw new Error("Expected computed sun sign");
    const altered = {
      ...result.subject.engines,
      astrology: {
        ...astrology,
        result: { ...astrology.result, chart: { ...astrology.result.chart, sun: { ...astrology.result.chart.sun, id: "pisces" as const } } },
      },
    };
    const frame = mapReadingEvidence(altered);
    expect(frame.synthesis.shared).toEqual([]);
    expect(frame.synthesis.complementary).toEqual([]);
    expect(frame.synthesis.conflicting).toEqual([]);
  });

  it("defines topic rules and safety policies without converting weights into scores", () => {
    expect(Object.keys(FORTUNE_TOPIC_INTERPRETATION_RULES)).toHaveLength(7);
    expect(FORTUNE_READING_RULESET.weights).toEqual({ ziwei: 0.5, saju: 0.3, astrology: 0.2 });
    expect(FORTUNE_READING_RULESET.weightMeaning).toBe("qualitative-contribution-not-score");
    expect(FORTUNE_READING_RULESET.missingEvidence).toBe("withhold-topic-without-generic-fill");
    expect(FORTUNE_READING_RULESET.conflict).toBe("preserve-each-source-and-do-not-force-reconciliation");
    expect(FORTUNE_READING_RULESET.agreement).toBe("require-explicit-cross-engine-comparison-rule");
    expect(FORTUNE_TOPIC_INTERPRETATION_RULES.workAndCareer.some(({ engine }) => engine === "astrology")).toBe(false);
    expect(FORTUNE_TOPIC_INTERPRETATION_RULES.lifeFlow.some(({ engine }) => engine === "astrology")).toBe(false);
  });
});
