import { describe, expect, it } from "vitest";
import { LunarCalendar } from "kor-lunar";
import type { BirthProfile } from "../../../types/birth-profile";
import { generateZiweiChart } from "../chart-generator";
import { normalizeBirthDate } from "../calendar";
import { parseGanzhi } from "../ganzhi";
import { majorLimitDirection } from "../major-limits";
import { FOUR_TRANSFORMATIONS } from "../rules";
import { toZiweiTimeIndex } from "../time";

function profile(overrides: Partial<BirthProfile> = {}): BirthProfile {
  return {
    product: "total", nickname: null, gender: "male", birthDate: "2000-08-16", calendarType: "solar", isLeapMonth: false,
    birthTime: { hour24: 4, minute: 30 }, isBirthTimeUnknown: false, birthCountry: "대한민국", birthCity: "서울",
    timezone: "Asia/Seoul", latitude: 37.5665, longitude: 126.978, consentToSave: false, consentTimestamp: null,
    ...overrides,
  };
}

describe("Zi Wei chart engine", () => {
  it("converts a KASI calendar solar sample into its lunar date", () => {
    const result = normalizeBirthDate(profile({ birthDate: "2025-10-06" }));
    expect(result.lunarDate).toMatchObject({ year: 2025, month: 8, day: 15, isLeapMonth: false });
  });

  it("converts a leap lunar date and keeps its leap flag", () => {
    const solar = LunarCalendar.of(2025, 6, 10, true).toSolar();
    const lunar = normalizeBirthDate(profile({ calendarType: "lunar", birthDate: "2025-06-10", isLeapMonth: true }));
    expect(solar).toEqual({ year: 2025, month: 8, day: 3 });
    expect(lunar).toMatchObject({ solarDate: "2025-08-03", lunarDate: { year: 2025, month: 6, day: 10, isLeapMonth: true } });
  });

  it("rejects a non-existent leap month", () => {
    const result = generateZiweiChart(profile({ calendarType: "lunar", birthDate: "2025-05-10", isLeapMonth: true }));
    expect(result.status).toBe("rejected");
    expect(result.error?.code).toBe("invalid_lunar_date");
  });

  it("rejects an impossible solar date and a future birth date", () => {
    const impossible = generateZiweiChart(profile({ birthDate: "2025-02-30" }));
    const future = generateZiweiChart(profile({ birthDate: "2040-01-01" }));
    expect(impossible.status).toBe("rejected");
    expect(impossible.error?.code).toBe("invalid_solar_date");
    expect(future.status).toBe("rejected");
    expect(future.error?.code).toBe("future_birth_date");
  });

  it("maps clock values to Zi Wei time indices, including early and late Zi", () => {
    expect(toZiweiTimeIndex({ hour24: 0, minute: 59 })).toBe(0);
    expect(toZiweiTimeIndex({ hour24: 1, minute: 0 })).toBe(1);
    expect(toZiweiTimeIndex({ hour24: 12, minute: 0 })).toBe(6);
    expect(toZiweiTimeIndex({ hour24: 23, minute: 0 })).toBe(12);
    expect(() => toZiweiTimeIndex({ hour24: 24, minute: 0 })).toThrow(RangeError);
  });

  it("parses year ganzhi and its polarity", () => {
    expect(parseGanzhi("경진", "庚辰")).toMatchObject({ text: { hanja: "庚辰", hangul: "경진" }, stem: { polarity: "yang" } });
  });

  it("uses yang-male/yin-female forward major limit direction", () => {
    expect(majorLimitDirection("yang", "male")).toBe("forward");
    expect(majorLimitDirection("yin", "female")).toBe("forward");
    expect(majorLimitDirection("yang", "female")).toBe("backward");
  });

  it("has a four-star transformation row for each heavenly stem", () => {
    expect(Object.keys(FOUR_TRANSFORMATIONS)).toHaveLength(10);
    expect(FOUR_TRANSFORMATIONS).toEqual({
      甲: ["廉貞", "破軍", "武曲", "太陽"], 乙: ["天機", "天梁", "紫微", "太陰"],
      丙: ["天同", "天機", "文昌", "廉貞"], 丁: ["太陰", "天同", "天機", "巨門"],
      戊: ["貪狼", "太陰", "右弼", "天機"], 己: ["武曲", "貪狼", "天梁", "文曲"],
      庚: ["太陽", "武曲", "太陰", "天同"], 辛: ["巨門", "太陽", "文曲", "文昌"],
      壬: ["天梁", "紫微", "左輔", "武曲"], 癸: ["破軍", "巨門", "太陰", "貪狼"],
    });
  });

  it("returns a structurally consistent timed chart with 12 palaces and 14 major stars", () => {
    const result = generateZiweiChart(profile());
    expect(["complete", "partial"], JSON.stringify(result.error ?? result.validation)).toContain(result.status);
    expect(result.chart.palaces).toHaveLength(12);
    expect(new Set(result.chart.palaces.map((palace) => palace.index)).size).toBe(12);
    expect(result.chart.lifePalace?.isLifePalace).toBe(true);
    expect(result.chart.bodyPalace?.isBodyPalace).toBe(true);
    expect(result.chart.fiveElementsBureau?.bureauNumber).toBeGreaterThanOrEqual(2);
    expect(result.chart.mainStars).toHaveLength(14);
    expect(new Set(result.chart.mainStars.map((star) => star.id)).size).toBe(14);
    expect(result.chart.mainStars.every((star) => result.chart.palaces.some((palace) => palace.index === star.palaceIndex))).toBe(true);
    expect(result.chart.transformations).toHaveLength(4);
    expect(result.chart.transformations.every((item) => item.palaceIndex !== null)).toBe(true);
    expect(result.chart.majorLimits.periods).toHaveLength(12);
    expect(result.chart.majorLimits.direction).toBe("forward");
    expect(result.validation.isIndependentlyChartVerified).toBe(false);
  });

  it("does not invent a time when birth time is unknown", () => {
    const result = generateZiweiChart(profile({ birthTime: null, isBirthTimeUnknown: true }));
    expect(result.status).toBe("partial");
    expect(result.chart.lifePalace).toBeNull();
    expect(result.chart.bodyPalace).toBeNull();
    expect(result.chart.palaces).toHaveLength(0);
    expect(result.chart.mainStars).toHaveLength(0);
    expect(result.chart.majorLimits.periods).toHaveLength(0);
    expect(result.uncertainty.some((item) => item.code === "birth_time_unknown")).toBe(true);
  });

  it("does not calculate major limits without a selected gender", () => {
    const result = generateZiweiChart(profile({ gender: null }));
    expect(result.chart.majorLimits.direction).toBeNull();
    expect(result.chart.majorLimits.periods).toHaveLength(0);
  });
});
