import { describe, expect, it } from "vitest";
import registry from "./step-6-5-registry.json";
import lunarFixture from "../../ziwei/__tests__/fixtures/kasi-lunar-reference.json";
import sajuFixture from "../../saju/__tests__/fixtures/kasi-boundary-data.json";
import step66 from "./step-6-6-registry.json";
import astrologyReference from "../../astrology/__tests__/fixtures/astrodatabank-aa-reference.json";

describe("STEP 6.5 independent validation registry", () => {
  it("records source provenance fields and does not promote uncertain cases", () => {
    for (const source of registry.sources) {
      expect(source.url).toMatch(/^https:\/\//);
      expect(source.organization).toBeTruthy();
      expect(source.author).toBeTruthy();
      expect(source.rules).toBeTruthy();
      expect(source.accessedOn).toBe("2026-12-01");
    }
    for (const testCase of registry.unverifiedCases) {
      expect(testCase.status).toBe("UNVERIFIED");
      expect(testCase.acceptedAsAutomatedExpectedValue).toBe(false);
    }
  });

  it("limits the KASI lunar conversion claim to the actual captured fixture records", () => {
    const testCase = registry.verifiedComponentCases.find(({ id }) => id === "kasi-kor-lunar-calendar-11-records");
    expect(testCase?.status).toBe("PASS");
    expect(testCase?.fixtureRecordCount).toBe(lunarFixture.records.length);
    expect(lunarFixture.records).toHaveLength(11);
  });

  it("limits the KASI solar-term claim to the 36 published minute values", () => {
    const testCase = registry.verifiedComponentCases.find(({ id }) => id === "kasi-solar-terms-2024-2026-36");
    expect(testCase?.status).toBe("PASS");
    expect(testCase?.fixtureRecordCount).toBe(sajuFixture.jieEvents.length);
    expect(sajuFixture.jieEvents).toHaveLength(36);
  });

  it("records only the single KASI-backed day-pillar result as a day-level expected value", () => {
    const reference = registry.verifiedComponentCases.find(({ id }) => id === "kasi-day-ganzhi-2026-12-01");
    const fixtureReference = sajuFixture.dayPillarReferenceCases.find(({ solarDate }) => solarDate === "2026-12-01");
    expect(reference?.status).toBe("PASS");
    expect(reference?.referenceOutput?.dayPillar).toBe("己酉");
    expect(reference?.projectOutput).toEqual(reference?.referenceOutput);
    expect(fixtureReference?.expectedGanzhi).toBe("己酉");
  });

  it("does not count same-lineage chart engines or date-only sign references as independent cases", () => {
    expect(registry.sources.find(({ id }) => id === "mingyu-ziwei")?.grade).toBe("C");
    expect(registry.sources.find(({ id }) => id === "selfgazer-astrology-example")?.grade).toBe("C");
    expect(registry.coverage.ziwei.eligibleIndependentFullChartCases).toBe(0);
    expect(registry.coverage.astrology.eligibleIndependentInstantPositionCases).toBe(0);
    expect(registry.coverage.saju.eligibleIndependentFullChartCases).toBe(0);
  });

  it("records only the five AA birth-record Sun/Moon comparisons in the astrology scope", () => {
    expect(step66.cases).toHaveLength(5);
    expect(step66.cases.every(({ engine, status }) => engine === "astrology" && status === "PASS")).toBe(true);
    expect(step66.coverage.astrology.eligibleIndependentSunMoonCases).toBe(astrologyReference.records.length);
    expect(step66.coverage.ziwei.eligibleIndependentFullChartCases).toBe(0);
    expect(step66.coverage.saju.eligibleIndependentFullPillarCases).toBe(0);
    expect(step66.implementationChanges.calculationCodeChanged).toBe(false);
    expect(step66.implementationChanges.newDependencies).toBe(false);
  });
});
