import { describe, expect, it } from "vitest";
import { astro } from "iztro";
import type { BirthProfile, GenderSelection } from "../../../types/birth-profile";
import { generateZiweiChart } from "../chart-generator";
import { majorLimitDirection, normalizeMajorLimits } from "../major-limits";
import { normalizePalaces, type EngineChartData } from "../palaces";

const BUREAU_SAMPLES = [
  { date: "2000-01-01", timeIndex: 0, gender: "male", bureau: 2, label: "수이국" },
  { date: "2000-01-01", timeIndex: 7, gender: "male", bureau: 3, label: "목삼국" },
  { date: "2000-01-01", timeIndex: 3, gender: "male", bureau: 4, label: "금사국" },
  { date: "2000-01-01", timeIndex: 5, gender: "male", bureau: 5, label: "토오국" },
  { date: "2000-01-01", timeIndex: 1, gender: "male", bureau: 6, label: "화육국" },
] as const;

const DIRECTION_CASES = [
  { date: "2000-06-15", gender: "male", polarity: "yang", expected: "forward" },
  { date: "2000-06-15", gender: "female", polarity: "yang", expected: "backward" },
  { date: "2001-06-15", gender: "male", polarity: "yin", expected: "backward" },
  { date: "2001-06-15", gender: "female", polarity: "yin", expected: "forward" },
] as const;

function hourForIndex(index: number): number {
  if (index === 0) return 0;
  if (index === 12) return 23;
  return index * 2 - 1;
}

function profile(date: string, gender: GenderSelection = "male", timeIndex = 6): BirthProfile {
  return {
    product: "total", nickname: null, gender, birthDate: date, calendarType: "solar", isLeapMonth: false,
    birthTime: { hour24: hourForIndex(timeIndex), minute: 30 }, isBirthTimeUnknown: false,
    birthCountry: "대한민국", birthCity: "서울", timezone: "Asia/Seoul", latitude: 37.5665, longitude: 126.978,
    consentToSave: false, consentTimestamp: null,
  };
}

function direct(input: BirthProfile, timeIndex: number) {
  return astro.withOptions({
    type: "solar", dateStr: input.birthDate, timeIndex,
    gender: input.gender === "female" ? "female" : "male", fixLeap: true, language: "ko-KR",
    config: { algorithm: "default", yearDivide: "normal", dayDivide: "current", ageDivide: "normal" },
  });
}

function expectAdapterMatchesEngine(input: BirthProfile, timeIndex: number) {
  const result = generateZiweiChart(input);
  expect(result.status).not.toBe("rejected");
  const engine = direct(input, timeIndex);
  const data = engine.toJSON() as unknown as EngineChartData;
  const expected = normalizeMajorLimits(
    engine.decadalList() as unknown as Parameters<typeof normalizeMajorLimits>[0],
    input.gender === "female" ? "female" : "male",
    result.chart.birthYearGanzhi!.stem.polarity,
    normalizePalaces(data).palaces,
  );
  expect(result.chart.majorLimits).toEqual(expected);
  return result;
}

describe("major-limit direction and decade sequence", () => {
  it.each(DIRECTION_CASES)("applies $polarity year / $gender as $expected", ({ date, gender, polarity, expected }) => {
    expect(majorLimitDirection(polarity, gender)).toBe(expected);
    const result = expectAdapterMatchesEngine(profile(date, gender), 6);
    expect(result.chart.birthYearGanzhi?.stem.polarity).toBe(polarity);
    expect(result.chart.majorLimits.direction).toBe(expected);
  });

  it.each(BUREAU_SAMPLES)("starts $label at virtual age $bureau", ({ date, timeIndex, gender, bureau, label }) => {
    const result = expectAdapterMatchesEngine(profile(date, gender, timeIndex), timeIndex);
    expect(result.chart.fiveElementsBureau?.label).toBe(label);
    expect(result.chart.majorLimits.startAge).toBe(bureau);
    expect(result.chart.majorLimits.periods).toHaveLength(12);
  });

  it.each(BUREAU_SAMPLES.flatMap((sample) => Array.from({ length: 12 }, (_, index) => ({ ...sample, index }))) as Array<
    (typeof BUREAU_SAMPLES)[number] & { index: number }
  >)("has continuous ten-year period $index for bureau $bureau", ({ date, timeIndex, gender, bureau, index }) => {
    const result = generateZiweiChart(profile(date, gender, timeIndex));
    const period = result.chart.majorLimits.periods[index];
    expect(period.startAge).toBe(bureau + index * 10);
    expect(period.endAge).toBe(period.startAge + 9);
    expect(period.startYear).toBe(result.chart.lunarBirthDate!.year + period.startAge - 1);
    expect(period.endYear).toBe(period.startYear + 9);
    if (index > 0) expect(period.startAge).toBe(result.chart.majorLimits.periods[index - 1].endAge + 1);
  });

  it.each(DIRECTION_CASES)("moves each of twelve palace slots $expected for $polarity/$gender", ({ date, gender, expected }) => {
    const result = expectAdapterMatchesEngine(profile(date, gender), 6);
    const periods = result.chart.majorLimits.periods;
    const step = expected === "forward" ? 1 : -1;
    const wrap = (value: number) => ((value % 12) + 12) % 12;
    expect(periods).toHaveLength(12);
    periods.forEach((period, index) => {
      const expectedBranch = wrap(periods[0].palaceIndex + step * index);
      expect(period.palaceIndex).toBe(expectedBranch);
      expect(result.chart.palaces.some((palace) => palace.index === period.palaceIndex && palace.palace.label === period.palaceName)).toBe(true);
    });
    expect(new Set(periods.map(({ palaceIndex }) => palaceIndex)).size).toBe(12);
  });

  it("uses the life palace as the first period palace", () => {
    const result = generateZiweiChart(profile("2000-06-15", "male"));
    expect(result.chart.majorLimits.periods[0].palaceIndex).toBe(result.chart.lifePalace?.index);
    expect(result.chart.majorLimits.periods[0].palaceName).toBe("명궁");
  });

  it("keeps the first age and the next decade boundary inclusive and contiguous", () => {
    const result = generateZiweiChart(profile("2000-06-15", "male"));
    const [first, second, third] = result.chart.majorLimits.periods;
    expect(first.endAge).toBe(first.startAge + 9);
    expect(second.startAge).toBe(first.endAge + 1);
    expect(third.startAge).toBe(second.endAge + 1);
    expect(second.startAge - 1).toBe(first.endAge);
  });

  it("does not provide periods when birth time is unknown", () => {
    const result = generateZiweiChart({ ...profile("2000-06-15"), birthTime: null, isBirthTimeUnknown: true });
    expect(result.chart.majorLimits).toEqual({ direction: null, startAge: null, periods: [] });
  });

  it("does not provide periods when gender is unspecified", () => {
    const result = generateZiweiChart(profile("2000-06-15", "unspecified"));
    expect(result.chart.majorLimits).toEqual({ direction: null, startAge: null, periods: [] });
  });

  it("rejects a missing birth time instead of guessing it", () => {
    const result = generateZiweiChart({ ...profile("2000-06-15"), birthTime: null, isBirthTimeUnknown: false });
    expect(result.status).toBe("rejected");
    expect(result.error?.code).toBe("birth_time_required");
    expect(result.chart.majorLimits.periods).toEqual([]);
  });

  it("maps iztro decade records onto the matching natal palaces", () => {
    const input = profile("2000-06-15", "female");
    const result = generateZiweiChart(input);
    const engine = direct(input, 6);
    const engineDecades = engine.decadalList();
    const palaceByBranch = new Map(result.chart.palaces.map(({ branch, palace }) => [branch.hangul, palace.label]));
    expect(engineDecades).toHaveLength(12);
    engineDecades.forEach((decade, index) => {
      expect(result.chart.majorLimits.periods[index].palaceName).toBe(palaceByBranch.get(decade.earthlyBranch));
    });
  });
});
