import { describe, expect, it } from "vitest";
import type { BirthProfile } from "../../../types/birth-profile";
import { generateZiweiChart } from "../chart-generator";
import { toZiweiTimeIndex } from "../time";

function profile(overrides: Partial<BirthProfile> = {}): BirthProfile {
  return {
    product: "total", nickname: "테스트", gender: "female", birthDate: "2000-08-16", calendarType: "solar", isLeapMonth: false,
    birthTime: { hour24: 11, minute: 30 }, isBirthTimeUnknown: false, birthCountry: "대한민국", birthCity: "서울",
    timezone: "Asia/Seoul", latitude: 37.5665, longitude: 126.978, consentToSave: false, consentTimestamp: null,
    ...overrides,
  };
}

function expectRejectedWithoutChart(input: BirthProfile, code: string) {
  const result = generateZiweiChart(input);
  expect(result.status).toBe("rejected");
  expect(result.error?.code).toBe(code);
  expect(result.validation.isStructurallyValid).toBe(false);
  expect(result.chart.lifePalace).toBeNull();
  expect(result.chart.bodyPalace).toBeNull();
  expect(result.chart.fiveElementsBureau).toBeNull();
  expect(result.chart.palaces).toEqual([]);
  expect(result.chart.mainStars).toEqual([]);
  expect(result.chart.transformations).toEqual([]);
  expect(result.chart.majorLimits.periods).toEqual([]);
}

describe("end-to-end Zi Wei chart pipeline", () => {
  it("builds the full result from a solar birth profile through all chart stages", () => {
    const input = profile();
    const result = generateZiweiChart(input);
    expect(result.status).toBe("complete");
    expect(result.input).toEqual(input);
    expect(result.solarBirthDate).toBe(input.birthDate);
    expect(result.chart.lunarBirthDate).not.toBeNull();
    expect(result.chart.birthYearGanzhi).not.toBeNull();
    expect(result.chart.lifePalace).not.toBeNull();
    expect(result.chart.bodyPalace).not.toBeNull();
    expect(result.chart.fiveElementsBureau).not.toBeNull();
    expect(result.chart.palaces).toHaveLength(12);
    expect(result.chart.mainStars).toHaveLength(14);
    expect(result.chart.transformations).toHaveLength(4);
    expect(result.chart.majorLimits.direction).not.toBeNull();
    expect(result.chart.majorLimits.startAge).not.toBeNull();
    expect(result.chart.majorLimits.periods).toHaveLength(12);
    expect(result.rules.rulesetVersion).toBe("cosmic-ziwei-1.0.0");
    expect(result.rules.ziweiLibrary).toMatchObject({ name: "iztro", version: "2.6.5" });
    expect(result.rules.calendar).toMatchObject({ name: "kor-lunar", version: "1.7.0" });
    expect(result.validation.isIndependentlyChartVerified).toBe(false);
    expect(result.uncertainty.some(({ code }) => code === "chart_rules_not_independently_verified")).toBe(true);
  });

  it("converts a regular lunar input and returns the corresponding solar date", () => {
    const result = generateZiweiChart(profile({ birthDate: "2025-06-10", calendarType: "lunar", isLeapMonth: false }));
    expect(result.status).toBe("complete");
    expect(result.solarBirthDate).toBe("2025-07-04");
    expect(result.chart.lunarBirthDate).toMatchObject({ year: 2025, month: 6, day: 10, isLeapMonth: false });
    expect(result.chart.mainStars).toHaveLength(14);
  });

  it("retains a leap-month input and marks the selected leap-month convention", () => {
    const result = generateZiweiChart(profile({ birthDate: "2025-06-10", calendarType: "lunar", isLeapMonth: true }));
    expect(result.status).toBe("complete");
    expect(result.solarBirthDate).toBe("2025-08-03");
    expect(result.chart.lunarBirthDate).toMatchObject({ year: 2025, month: 6, day: 10, isLeapMonth: true });
    expect(result.uncertainty.some(({ code }) => code === "leap_month_school_convention")).toBe(true);
  });

  it.each([
    { hour24: 0, minute: 0, index: 0, uncertain: false },
    { hour24: 23, minute: 59, index: 12, uncertain: true },
  ])("handles Zi-hour input $hour24:$minute with index $index", ({ hour24, minute, index, uncertain }) => {
    const result = generateZiweiChart(profile({ birthTime: { hour24, minute } }));
    expect(result.status).toBe("complete");
    expect(toZiweiTimeIndex({ hour24, minute })).toBe(index);
    expect(result.chart.mainStars).toHaveLength(14);
    expect(result.uncertainty.some(({ code }) => code === "late_zi_day_boundary_convention")).toBe(uncertain);
    expect(result.solarBirthDate).toBe("2000-08-16");
  });

  it("keeps the entered civil date at 23:59 and then accepts the next date at 00:00", () => {
    const late = generateZiweiChart(profile({ birthDate: "2000-08-16", birthTime: { hour24: 23, minute: 59 } }));
    const early = generateZiweiChart(profile({ birthDate: "2000-08-17", birthTime: { hour24: 0, minute: 0 } }));
    expect(late.solarBirthDate).toBe("2000-08-16");
    expect(early.solarBirthDate).toBe("2000-08-17");
    expect(late.uncertainty.some(({ code }) => code === "late_zi_day_boundary_convention")).toBe(true);
    expect(early.uncertainty.some(({ code }) => code === "late_zi_day_boundary_convention")).toBe(false);
  });

  it("returns only date/year data when birth time is unknown", () => {
    const result = generateZiweiChart(profile({ birthTime: null, isBirthTimeUnknown: true }));
    expect(result.status).toBe("partial");
    expect(result.chart.lunarBirthDate).not.toBeNull();
    expect(result.chart.birthYearGanzhi).not.toBeNull();
    expect(result.chart.lifePalace).toBeNull();
    expect(result.chart.bodyPalace).toBeNull();
    expect(result.chart.fiveElementsBureau).toBeNull();
    expect(result.chart.palaces).toEqual([]);
    expect(result.chart.mainStars).toEqual([]);
    expect(result.chart.transformations).toHaveLength(4);
    expect(result.chart.transformations.every(({ palaceIndex, palaceName }) => palaceIndex === null && palaceName === null)).toBe(true);
    expect(result.chart.majorLimits.periods).toEqual([]);
    expect(result.uncertainty.some(({ code }) => code === "birth_time_unknown")).toBe(true);
  });

  it.each([
    { input: profile({ birthCountry: "" }), code: "birthplace_required" },
    { input: profile({ birthCity: "" }), code: "birthplace_required" },
    { input: profile({ birthDate: "2000-02-30" }), code: "invalid_solar_date" },
    { input: profile({ birthDate: "not-a-date" }), code: "invalid_birth_date_format" },
    { input: profile({ birthTime: { hour24: 24, minute: 0 } }), code: "invalid_birth_time" },
    { input: profile({ birthTime: { hour24: 10, minute: 60 } }), code: "invalid_birth_time" },
    { input: profile({ birthTime: { hour24: 10.5, minute: 0 } }), code: "invalid_birth_time" },
    { input: profile({ birthTime: null, isBirthTimeUnknown: false }), code: "birth_time_required" },
    { input: (() => { const incomplete = { ...profile() } as Partial<BirthProfile>; delete incomplete.birthTime; return incomplete as BirthProfile; })(), code: "birth_time_required" },
    { input: profile({ calendarType: "lunar", birthDate: "2025-05-10", isLeapMonth: true }), code: "invalid_lunar_date" },
    { input: profile({ timezone: "Invalid/Zone" }), code: "invalid_timezone" },
  ])("rejects invalid pipeline input ($code) without producing a chart", ({ input, code }) => {
    expectRejectedWithoutChart(input, code);
  });

  it("returns a partial result if timezone metadata is absent, and records the uncertainty", () => {
    const result = generateZiweiChart(profile({ timezone: null }));
    expect(result.status).toBe("partial");
    expect(result.chart.mainStars).toHaveLength(14);
    expect(result.uncertainty.some(({ code }) => code === "birthplace_timezone_unresolved")).toBe(true);
  });

  it("does not infer major limits when gender is unspecified", () => {
    const result = generateZiweiChart(profile({ gender: "unspecified" }));
    expect(result.status).toBe("partial");
    expect(result.chart.majorLimits).toEqual({ direction: null, startAge: null, periods: [] });
    expect(result.uncertainty.some(({ code }) => code === "major_limit_requires_gender")).toBe(true);
  });
});
