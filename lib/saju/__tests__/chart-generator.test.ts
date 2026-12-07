import { describe, expect, it } from "vitest";
import type { BirthProfile } from "../../../types/birth-profile";
import { generateZiweiChart } from "../../ziwei/chart-generator";
import fixture from "./fixtures/kasi-boundary-data.json";
import { generateSajuChart, normalizeSajuCalendarInput, SAJU_JIE_NAMES } from "../index";
import { BRANCHES_HANGUL, STEMS_HANGUL, ganzhiAtCycleIndex, hourBranchIndex, hourPillar, sexagenaryDayIndex } from "../ganzhi";
import { getJieEventsForYear } from "../solar-terms";

function profile(overrides: Partial<BirthProfile> = {}): BirthProfile {
  return {
    product: "total", nickname: null, gender: null, birthDate: "2000-08-16", calendarType: "solar", isLeapMonth: false,
    birthTime: { hour24: 11, minute: 30 }, isBirthTimeUnknown: false, birthCountry: "대한민국", birthCity: "서울",
    timezone: "Asia/Seoul", latitude: null, longitude: null, consentToSave: false, consentTimestamp: null,
    ...overrides,
  };
}

function profileAtKst(instantText: string): BirthProfile {
  return profile({
    birthDate: instantText.slice(0, 10),
    birthTime: { hour24: Number(instantText.slice(11, 13)), minute: Number(instantText.slice(14, 16)) },
  });
}

function shiftKstMinute(instantText: string, offsetMinutes: number): string {
  const instant = Date.parse(instantText) + offsetMinutes * 60_000;
  return new Date(instant + 9 * 3_600_000).toISOString().slice(0, 16) + ":00+09:00";
}

describe("Saju calculation engine", () => {
  it("matches all 36 KASI jie instants to the minute", () => {
    for (const expected of fixture.jieEvents) {
      const actual = getJieEventsForYear(expected.year).find(({ name }) => name === expected.name);
      expect(actual?.kstMinute, `${expected.year} ${expected.name}`).toBe(expected.atKst.slice(0, 16));
    }
  });

  it("changes year pillar at the published Li Chun minute", () => {
    const expectedByYear: Record<number, readonly [string, string]> = {
      2024: ["癸卯", "甲辰"],
      2025: ["甲辰", "乙巳"],
      2026: ["乙巳", "丙午"],
    };
    for (const edge of fixture.liChunYearBoundaryCases) {
      const before = generateSajuChart(profileAtKst(shiftKstMinute(edge.at, -1)));
      const at = generateSajuChart(profileAtKst(edge.at));
      const after = generateSajuChart(profileAtKst(shiftKstMinute(edge.at, 1)));
      const [previousYearPillar, currentYearPillar] = expectedByYear[edge.year];
      expect(before.chart.pillars.year?.text.hanja).toBe(previousYearPillar);
      expect(at.chart.pillars.year?.text.hanja).toBe(currentYearPillar);
      expect(after.chart.pillars.year?.text.hanja).toBe(currentYearPillar);
    }
  });

  it.each(fixture.jieEvents.map((event) => [event.year, event.name, event.atKst, SAJU_JIE_NAMES.indexOf(event.name as (typeof SAJU_JIE_NAMES)[number])] as const))(
    "%i %s changes month branch at the minute boundary",
    (year, _name, atText, monthIndex) => {
      const before = generateSajuChart(profileAtKst(shiftKstMinute(atText, -1)));
      const at = generateSajuChart(profileAtKst(atText));
      const after = generateSajuChart(profileAtKst(shiftKstMinute(atText, 1)));
      const newBranch = BRANCHES_HANGUL[(2 + monthIndex) % 12];
      const oldBranch = BRANCHES_HANGUL[(1 + monthIndex + 12) % 12];
      expect(at.chart.pillars.month?.branch.hangul, `${year} ${_name}`).toBe(newBranch);
      expect(after.chart.pillars.month?.branch.hangul, `${year} ${_name}`).toBe(newBranch);
      expect(before.chart.pillars.month?.branch.hangul, `${year} ${_name}`).toBe(oldBranch);
    },
  );

  it("uses the civil day and 60-cycle reference from KASI", () => {
    for (const ref of fixture.dayPillarReferenceCases) {
      const [year, month, day] = ref.solarDate.split("-").map(Number);
      const actualIndex = sexagenaryDayIndex(year, month, day);
      expect(ganzhiAtCycleIndex(actualIndex).text.hanja).toBe(ref.expectedGanzhi);
    }
  });

  it("generates one full, valid 60-cycle and wraps back to 甲子", () => {
    const cycle = Array.from({ length: 60 }, (_, index) => ganzhiAtCycleIndex(index).text.hanja);
    expect(new Set(cycle).size).toBe(60);
    expect(cycle[0]).toBe("甲子");
    expect(cycle[59]).toBe("癸亥");
    expect(ganzhiAtCycleIndex(60).text.hanja).toBe(cycle[0]);
  });

  it("maps each hour to one of the 12 two-hour branches", () => {
    const actual = Array.from({ length: 24 }, (_, hour) => hourBranchIndex(hour));
    expect(actual).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 0]);
    expect(new Set(actual).size).toBe(12);
    expect(STEMS_HANGUL).toHaveLength(10);
  });

  it("calculates hour stem from day stem and hour branch", () => {
    expect(hourPillar(0, 23).text.hanja).toBe("甲子");
    expect(hourPillar(1, 23).text.hanja).toBe("丙子");
    expect(hourPillar(2, 23).text.hanja).toBe("戊子");
    expect(hourPillar(3, 23).text.hanja).toBe("庚子");
    expect(hourPillar(4, 23).text.hanja).toBe("壬子");
    expect(hourPillar(0, 1).branch.hanja).toBe("丑");
  });

  it("keeps the existing 2000-08-16 11:30 calculation as an internal regression snapshot (not independent evidence)", () => {
    const result = generateSajuChart(profile());
    expect(result.status).toBe("complete");
    expect({
      year: result.chart.pillars.year?.text.hanja,
      month: result.chart.pillars.month?.text.hanja,
      day: result.chart.pillars.day?.text.hanja,
      hour: result.chart.pillars.hour?.text.hanja,
    }).toEqual({ year: "庚辰", month: "甲申", day: "丙午", hour: "甲午" });
  });

  it("matches the traditional hour-stem table for all 12 branches and five day-stem groups", () => {
    const expectedByDayStemGroup = [
      ["甲子", "乙丑", "丙寅", "丁卯", "戊辰", "己巳", "庚午", "辛未", "壬申", "癸酉", "甲戌", "乙亥"],
      ["丙子", "丁丑", "戊寅", "己卯", "庚辰", "辛巳", "壬午", "癸未", "甲申", "乙酉", "丙戌", "丁亥"],
      ["戊子", "己丑", "庚寅", "辛卯", "壬辰", "癸巳", "甲午", "乙未", "丙申", "丁酉", "戊戌", "己亥"],
      ["庚子", "辛丑", "壬寅", "癸卯", "甲辰", "乙巳", "丙午", "丁未", "戊申", "己酉", "庚戌", "辛亥"],
      ["壬子", "癸丑", "甲寅", "乙卯", "丙辰", "丁巳", "戊午", "己未", "庚申", "辛酉", "壬戌", "癸亥"],
    ];
    const hoursForBranch = Array.from({ length: 12 }, (_, branch) => (branch * 2 + 23) % 24);

    for (let dayStemGroup = 0; dayStemGroup < expectedByDayStemGroup.length; dayStemGroup += 1) {
      for (let branch = 0; branch < 12; branch += 1) {
        expect(hourPillar(dayStemGroup, hoursForBranch[branch]).text.hanja)
          .toBe(expectedByDayStemGroup[dayStemGroup][branch]);
      }
    }
  });

  it("keeps the default midnight rule and supports late-Zi as an explicit option", () => {
    const input = profile({ birthDate: "2025-03-15", birthTime: { hour24: 23, minute: 0 } });
    const midnight = generateSajuChart(input);
    const ziStart = generateSajuChart(input, { dayBoundary: "zi-hour-start" });
    expect(midnight.rules.dayBoundary).toBe("civil-midnight");
    expect(ziStart.rules.dayBoundary).toBe("zi-hour-start");
    expect(midnight.chart.pillars.day?.text.hanja).not.toBe(ziStart.chart.pillars.day?.text.hanja);
  });

  it("advances the day pillar at civil midnight", () => {
    const before = generateSajuChart(profile({ birthDate: "2025-03-15", birthTime: { hour24: 23, minute: 59 } }));
    const after = generateSajuChart(profile({ birthDate: "2025-03-16", birthTime: { hour24: 0, minute: 0 } }));
    expect(before.rules.dayBoundary).toBe("civil-midnight");
    expect(before.chart.pillars.day?.text.hanja).not.toBe(after.chart.pillars.day?.text.hanja);
  });

  it("does not invent an hour pillar when birth time is unknown", () => {
    const result = generateSajuChart(profile({ birthTime: null, isBirthTimeUnknown: true }));
    expect(result.status).toBe("partial");
    expect(result.chart.pillars.hour).toBeNull();
    expect(result.chart.pillars.day).not.toBeNull();
    expect(result.uncertainty.some(({ code }) => code === "birth_time_unknown")).toBe(true);
  });

  it("withholds year and month on a Jie day if time is unknown", () => {
    const result = generateSajuChart(profile({ birthDate: "2025-02-03", birthTime: null, isBirthTimeUnknown: true }));
    expect(result.status).toBe("partial");
    expect(result.chart.pillars.year).toBeNull();
    expect(result.chart.pillars.month).toBeNull();
    expect(result.chart.pillars.day).not.toBeNull();
    expect(result.chart.pillars.hour).toBeNull();
  });

  it.each([
    ["2024-02-10", false, "2024-02-10"],
    ["2025-06-25", false, "2025-06-25"],
    ["2025-07-25", true, "2025-07-25"],
  ])("converts Korean lunar dates before calculating pillars", (solarDate, isLeapMonth, expectedSolarDate) => {
    const lunarStart = solarDate === "2024-02-10" ? "2024-01-01" : "2025-06-01";
    const calendarType = "lunar" as const;
    const normalized = normalizeSajuCalendarInput(profile({ birthDate: lunarStart, calendarType, isLeapMonth }));
    expect(normalized.solarDate).toBe(expectedSolarDate);
    const result = generateSajuChart(profile({ birthDate: lunarStart, calendarType, isLeapMonth }));
    expect(result.status).toBe("complete");
    expect(result.normalizedBirth.solarDate).toBe(expectedSolarDate);
  });

  it.each([
    ["not-a-date", "invalid_birth_date_format"],
    ["2000-02-30", "invalid_birth_date"],
  ])("rejects malformed or impossible dates", (birthDate, code) => {
    const result = generateSajuChart(profile({ birthDate }));
    expect(result.status).toBe("rejected");
    expect(result.error?.code).toBe(code);
    expect(result.chart.pillars).toEqual({ year: null, month: null, day: null, hour: null });
  });

  it("rejects invalid time and unsupported country rather than guessing", () => {
    expect(generateSajuChart(profile({ birthTime: { hour24: 24, minute: 0 } })).error?.code).toBe("invalid_birth_time");
    expect(generateSajuChart(profile({ birthCountry: "United States" })).error?.code).toBe("unsupported_birth_country");
    expect(generateSajuChart(profile({ birthDate: "2025-05-10", calendarType: "lunar", isLeapMonth: true })).error?.code).toBe("invalid_lunar_date");
  });

  it("does not change the existing Zi Wei engine interface or output", () => {
    const input = profile({ birthDate: "2000-08-16", gender: "female" });
    expect(generateSajuChart(input).status).toBe("complete");
    expect(generateZiweiChart(input).status).toBe("complete");
  });

  it("marks the generated chart as not independently verified", () => {
    const result = generateSajuChart(profile());
    expect(result.validation.isIndependentlyVerified).toBe(false);
    expect(result.uncertainty.some(({ code }) => code === "independent_chart_validation_missing")).toBe(true);
  });
});
