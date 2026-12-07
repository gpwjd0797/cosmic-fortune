import { describe, expect, it } from "vitest";
import { astro } from "iztro";
import type { BirthProfile } from "../../../types/birth-profile";
import { normalizeBirthDate } from "../calendar";
import { generateZiweiChart } from "../chart-generator";
import { parseFiveElementsBureau } from "../five-elements";
import { normalizePalaces, type EngineChartData } from "../palaces";
import { toZiweiTimeIndex } from "../time";

const TIME_SAMPLES = [
  { label: "early Zi", hour24: 0, minute: 30, timeIndex: 0 },
  { label: "Chou", hour24: 1, minute: 30, timeIndex: 1 },
  { label: "Yin", hour24: 3, minute: 30, timeIndex: 2 },
  { label: "Mao", hour24: 5, minute: 30, timeIndex: 3 },
  { label: "Chen", hour24: 7, minute: 30, timeIndex: 4 },
  { label: "Si", hour24: 9, minute: 30, timeIndex: 5 },
  { label: "Wu", hour24: 11, minute: 30, timeIndex: 6 },
  { label: "Wei", hour24: 13, minute: 30, timeIndex: 7 },
  { label: "Shen", hour24: 15, minute: 30, timeIndex: 8 },
  { label: "You", hour24: 17, minute: 30, timeIndex: 9 },
  { label: "Xu", hour24: 19, minute: 30, timeIndex: 10 },
  { label: "Hai", hour24: 21, minute: 30, timeIndex: 11 },
  { label: "late Zi", hour24: 23, minute: 30, timeIndex: 12 },
] as const;

const EXPECTED_PALACES_BY_DESCENDING_BRANCH = [
  "life", "siblings", "spouse", "children", "wealth", "health",
  "travel", "friends", "career", "property", "fortune", "parents",
] as const;

const BUREAU_CASES = [
  { label: "수이국", element: "water", bureauNumber: 2 },
  { label: "목삼국", element: "wood", bureauNumber: 3 },
  { label: "금사국", element: "metal", bureauNumber: 4 },
  { label: "토오국", element: "earth", bureauNumber: 5 },
  { label: "화육국", element: "fire", bureauNumber: 6 },
] as const;

function profile(overrides: Partial<BirthProfile> = {}): BirthProfile {
  return {
    product: "total", nickname: null, gender: "male", birthDate: "2024-05-15", calendarType: "solar", isLeapMonth: false,
    birthTime: { hour24: 11, minute: 30 }, isBirthTimeUnknown: false, birthCountry: "대한민국", birthCity: "서울",
    timezone: "Asia/Seoul", latitude: 37.5665, longitude: 126.978, consentToSave: false, consentTimestamp: null,
    ...overrides,
  };
}

function generate(profileInput: BirthProfile) {
  const result = generateZiweiChart(profileInput);
  expect(result.status).not.toBe("rejected");
  return result;
}

function directEngineData(input: BirthProfile, timeIndex: number): EngineChartData {
  const normalized = normalizeBirthDate(input);
  return astro.withOptions({
    type: "solar", dateStr: normalized.solarDate, timeIndex, gender: "male", fixLeap: true, language: "ko-KR",
    config: { algorithm: "default", yearDivide: "normal", dayDivide: "current", ageDivide: "normal" },
  }).toJSON() as unknown as EngineChartData;
}

function expectAdapterMatchesIztro(input: BirthProfile, timeIndex: number) {
  const result = generate(input);
  const engine = directEngineData(input, timeIndex);
  const normalized = normalizePalaces(engine);
  expect(result.chart.lifePalace?.index).toBe(normalized.lifePalace.index);
  expect(result.chart.bodyPalace?.index).toBe(normalized.bodyPalace.index);
  expect(result.chart.fiveElementsBureau).toEqual(parseFiveElementsBureau(engine.fiveElementsClass));
  expect(result.chart.palaces.map(({ palace, index }) => [palace.code, index]).sort()).toEqual(
    normalized.palaces.map(({ palace, index }) => [palace.code, index]).sort(),
  );
  return result;
}

function wrapBranchIndex(index: number): number {
  return ((index % 12) + 12) % 12;
}

describe("Zi Wei life/body palace and bureau adapter checks", () => {
  describe("all time indices", () => {
    it.each(TIME_SAMPLES)("maps $label to iztro time index $timeIndex", ({ hour24, minute, timeIndex }) => {
      expect(toZiweiTimeIndex({ hour24, minute })).toBe(timeIndex);
      const result = expectAdapterMatchesIztro(profile({ birthTime: { hour24, minute } }), timeIndex);
      expect(result.chart.lifePalace).not.toBeNull();
      expect(result.chart.bodyPalace).not.toBeNull();
      expect(result.chart.fiveElementsBureau).not.toBeNull();
      expect(result.chart.palaces).toHaveLength(12);
    });
  });

  describe("all regular lunar months", () => {
    it.each(Array.from({ length: 12 }, (_, index) => index + 1))("month %i agrees with iztro", (month) => {
      const input = profile({
        calendarType: "lunar", birthDate: `2024-${String(month).padStart(2, "0")}-15`, isLeapMonth: false,
      });
      const result = expectAdapterMatchesIztro(input, 6);
      expect(result.chart.palaces).toHaveLength(12);
      expect(new Set(result.chart.palaces.map(({ index }) => index)).size).toBe(12);
    });
  });

  it("places all twelve palace names in the expected reverse branch sequence", () => {
    const chart = generate(profile()).chart;
    const lifeIndex = chart.lifePalace!.index;
    const byCode = new Map(chart.palaces.map(({ palace, index }) => [palace.code, index]));
    EXPECTED_PALACES_BY_DESCENDING_BRANCH.forEach((code, offset) => {
      expect(byCode.get(code)).toBe(wrapBranchIndex(lifeIndex - offset));
    });
  });

  it.each(BUREAU_CASES)("parses $label without changing its bureau", ({ label, element, bureauNumber }) => {
    expect(parseFiveElementsBureau(label)).toMatchObject({ element, bureauNumber, label });
  });

  it.each([
    { hour24: 22, minute: 59, expected: 11 },
    { hour24: 23, minute: 0, expected: 12 },
    { hour24: 23, minute: 59, expected: 12 },
    { hour24: 0, minute: 0, expected: 0 },
    { hour24: 0, minute: 59, expected: 0 },
    { hour24: 1, minute: 0, expected: 1 },
  ])("handles clock boundary $hour24:$minute as time index $expected", ({ hour24, minute, expected }) => {
    expect(toZiweiTimeIndex({ hour24, minute })).toBe(expected);
    const result = expectAdapterMatchesIztro(profile({ birthTime: { hour24, minute } }), expected);
    expect(result.chart.palaces).toHaveLength(12);
  });

  it("allows early and late Zi to share life/body positions and bureau", () => {
    const early = generate(profile({ birthTime: { hour24: 0, minute: 30 } })).chart;
    const late = generate(profile({ birthTime: { hour24: 23, minute: 30 } })).chart;
    expect(late.lifePalace?.index).toBe(early.lifePalace?.index);
    expect(late.bodyPalace?.index).toBe(early.bodyPalace?.index);
    expect(late.fiveElementsBureau).toEqual(early.fiveElementsBureau);
    expect(late.palaces.map(({ palace, index }) => [palace.code, index]).sort()).toEqual(
      early.palaces.map(({ palace, index }) => [palace.code, index]).sort(),
    );
  });

  it("keeps Zi palace results stable across civil midnight when lunar month is unchanged", () => {
    const late = expectAdapterMatchesIztro(profile({ birthDate: "2024-05-15", birthTime: { hour24: 23, minute: 59 } }), 12).chart;
    const early = expectAdapterMatchesIztro(profile({ birthDate: "2024-05-16", birthTime: { hour24: 0, minute: 0 } }), 0).chart;
    expect(late.lifePalace?.index).toBe(early.lifePalace?.index);
    expect(late.bodyPalace?.index).toBe(early.bodyPalace?.index);
    expect(late.fiveElementsBureau).toEqual(early.fiveElementsBureau);
  });

  it("keeps life palace, body palace, bureau and twelve palaces aligned at a lunar-month boundary", () => {
    expectAdapterMatchesIztro(profile({ birthDate: "2025-06-24", birthTime: { hour24: 11, minute: 30 } }), 6);
    expectAdapterMatchesIztro(profile({ birthDate: "2025-06-25", birthTime: { hour24: 11, minute: 30 } }), 6);
  });

  it.each([15, 16])("preserves the iztro leap-month handling on leap-month day %i", (day) => {
    const input = profile({ calendarType: "lunar", birthDate: `2025-06-${day}`, isLeapMonth: true });
    const result = expectAdapterMatchesIztro(input, 6);
    expect(result.chart.lunarBirthDate).toMatchObject({ year: 2025, month: 6, day, isLeapMonth: true });
    expect(result.uncertainty.some(({ code }) => code === "leap_month_school_convention")).toBe(true);
  });

  it("uses normalized lunar year ganzhi across the 2025 lunar new year boundary", () => {
    const before = generate(profile({ birthDate: "2025-01-28", birthTime: { hour24: 11, minute: 30 } })).chart;
    const after = generate(profile({ birthDate: "2025-01-29", birthTime: { hour24: 11, minute: 30 } })).chart;
    expect(before.birthYearGanzhi?.text.hanja).toBe("甲辰");
    expect(after.birthYearGanzhi?.text.hanja).toBe("乙巳");
  });

  it("does not invent time-dependent palaces or bureau when birth time is unknown", () => {
    const result = generate(profile({ birthTime: null, isBirthTimeUnknown: true }));
    expect(result.chart.lifePalace).toBeNull();
    expect(result.chart.bodyPalace).toBeNull();
    expect(result.chart.fiveElementsBureau).toBeNull();
    expect(result.chart.palaces).toEqual([]);
    expect(result.chart.mainStars).toEqual([]);
    expect(result.chart.majorLimits.periods).toEqual([]);
  });
});
