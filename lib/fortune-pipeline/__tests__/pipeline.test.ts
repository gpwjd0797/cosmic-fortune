import { describe, expect, it } from "vitest";
import type { BirthProfile } from "../../../types/birth-profile";
import { generateFortunePipeline, FORTUNE_ENGINE_WEIGHTS } from "../index";

function profile(overrides: Partial<BirthProfile> = {}): BirthProfile {
  return {
    product: "total", nickname: null, gender: "male", birthDate: "2000-08-16", calendarType: "solar", isLeapMonth: false,
    birthTime: { hour24: 11, minute: 30 }, isBirthTimeUnknown: false,
    birthCountry: "대한민국", birthCity: "서울", timezone: "Asia/Seoul", latitude: 37.5665, longitude: 126.978,
    consentToSave: false, consentTimestamp: null,
    ...overrides,
  };
}

describe("fortune result pipeline", () => {
  it("combines all existing engines and preserves their results, weights, and validation state", () => {
    const result = generateFortunePipeline({ product: "total", profile: profile() });
    expect(result.product).toBe("total");
    expect(result.weights).toEqual({ ziwei: 0.5, saju: 0.3, astrology: 0.2 });
    expect(result.analysis).toBeNull();
    expect(result.schemaVersion).toBe("1.3.0");
    expect(result.reading.rulesetVersion).toBe("6.12.0");
    expect(result.reading.status).toBe("not-generated");
    expect(result.reading.weightMeaning).toBe("qualitative-contribution-not-score");
    if (result.reading.subjects.single === null) throw new Error("Expected a single-subject reading frame");
    expect(Object.values(result.reading.subjects.single.topics).every(({ statements }) => statements.length === 0)).toBe(true);
    expect(Object.values(result.reading.subjects.single.topics).every(({ evidence }) => evidence.length > 0)).toBe(true);
    expect(result.reading.subjects.single.synthesis).toEqual({ shared: [], complementary: [], conflicting: [], withheld: [] });
    if (result.product !== "total") throw new Error("Expected a single-person result");
    expect(result.subject.engines.ziwei.result?.status).toBe("complete");
    expect(result.subject.engines.saju.result?.status).toBe("complete");
    expect(result.subject.engines.astrology.result?.status).toBe("complete");
    expect(Object.values(result.subject.engines).every((engine) => engine.validation.independentAccuracy === "unverified")).toBe(true);
  });

  it("keeps unknown birth-time outcomes partial without inventing a time", () => {
    const result = generateFortunePipeline({
      product: "total",
      profile: profile({ birthTime: null, isBirthTimeUnknown: true }),
    });
    if (result.product !== "total") throw new Error("Expected a single-person result");
    expect(result.status).toBe("partial");
    expect(result.subject.engines.ziwei.result?.chart.lifePalace).toBeNull();
    expect(result.subject.engines.saju.result?.chart.pillars.hour).toBeNull();
    expect(result.subject.engines.astrology.result?.chart.moon).toBeNull();
    expect(result.subject.engines.ziwei.result?.input.birthTime).toBeNull();
  });

  it("preserves a rejected engine result while keeping other engine results", () => {
    const result = generateFortunePipeline({
      product: "total",
      profile: profile({ birthCountry: "United States", timezone: null }),
    });
    if (result.product !== "total") throw new Error("Expected a single-person result");
    expect(result.status).toBe("partial");
    expect(result.subject.engines.saju.status).toBe("rejected");
    expect(result.subject.engines.saju.result?.error?.code).toBe("unsupported_birth_country");
    expect(result.subject.engines.ziwei.result).not.toBeNull();
    expect(result.subject.engines.astrology.result).not.toBeNull();
  });

  it("keeps compatibility subjects independent and calculates both profiles separately", () => {
    const first = profile({ product: "compatibility", nickname: "A", birthDate: "2000-08-16" });
    const second = profile({ product: "compatibility", nickname: "B", birthDate: "1992-12-04", gender: "female" });
    const result = generateFortunePipeline({ product: "compatibility", firstPerson: first, secondPerson: second });
    if (result.product !== "compatibility") throw new Error("Expected a compatibility result");
    expect(result.subjects.firstPerson.engines.saju.result?.input.birthDate).toBe("2000-08-16");
    expect(result.subjects.secondPerson.engines.saju.result?.input.birthDate).toBe("1992-12-04");
    expect(result.subjects.firstPerson.engines.ziwei.result?.input.nickname).toBe("A");
    expect(result.subjects.secondPerson.engines.ziwei.result?.input.nickname).toBe("B");
    expect(result.reading.subjects.single).toBeNull();
    expect(result.reading.subjects.firstPerson).not.toBe(result.reading.subjects.secondPerson);
    expect(result.reading.relationship).toEqual({
      status: "not-generated",
      synthesis: { shared: [], complementary: [], conflicting: [], withheld: [] },
    });
  });

  it("rejects a product/profile mismatch without running calculations", () => {
    const result = generateFortunePipeline({ product: "new-year", profile: profile() });
    expect(result.status).toBe("rejected");
    expect(result.errors[0]?.code).toBe("product_profile_mismatch");
    expect(FORTUNE_ENGINE_WEIGHTS.ziwei + FORTUNE_ENGINE_WEIGHTS.saju + FORTUNE_ENGINE_WEIGHTS.astrology).toBe(1);
  });
});
