import { describe, expect, it } from "vitest";
import type { BirthProfile } from "../../../types/birth-profile";
import { analyzeSajuCore } from "../core-analysis";
import { makePillar, makeStem } from "../ganzhi";
import { generateSajuChart } from "../index";

function profile(isBirthTimeUnknown = false): BirthProfile {
  return {
    product: "total", nickname: null, gender: null, birthDate: "2000-08-16", calendarType: "solar", isLeapMonth: false,
    birthTime: isBirthTimeUnknown ? null : { hour24: 11, minute: 30 }, isBirthTimeUnknown,
    birthCountry: "대한민국", birthCity: "서울", timezone: "Asia/Seoul", latitude: null, longitude: null,
    consentToSave: false, consentTimestamp: null,
  };
}

describe("Saju core analysis", () => {
  it("returns the expected compact analysis for 2000-08-16 11:30 Seoul", () => {
    const result = generateSajuChart(profile());
    const analysis = result.chart.analysis;

    expect(result.chart.pillars.year?.text.hanja).toBe("庚辰");
    expect(result.chart.pillars.month?.text.hanja).toBe("甲申");
    expect(result.chart.pillars.day?.text.hanja).toBe("丙午");
    expect(result.chart.pillars.hour?.text.hanja).toBe("甲午");
    expect(analysis?.elementDistribution).toEqual({
      visible: { wood: 2, fire: 3, earth: 1, metal: 2, water: 0 },
      hidden: { wood: 1, fire: 2, earth: 4, metal: 1, water: 2 },
      visibleCharacterCount: 8,
      hiddenStemCount: 10,
    });
    expect([
      analysis?.pillars.year?.visibleStemTenGod,
      analysis?.pillars.month?.visibleStemTenGod,
      analysis?.pillars.day?.visibleStemTenGod,
      analysis?.pillars.hour?.visibleStemTenGod,
    ]).toEqual(["편재", "편인", "일간", "편인"]);
    expect(analysis?.pillars.year?.hiddenStems.map(({ stem, tenGod }) => [stem.hanja, tenGod]))
      .toEqual([["戊", "식신"], ["乙", "정인"], ["癸", "정관"]]);
    expect(analysis?.rules).toEqual({
      hiddenStemTableVersion: "common-basic-table-v1",
      hiddenStemOrder: "main-secondary-residual",
      tenGodReference: "day-master-element-polarity-v1",
      elementCounting: "unweighted-visible-and-hidden-separated",
    });
  });

  it("uses the declared hidden-stem table for all 12 branches", () => {
    const expected: readonly (readonly string[])[] = [
      ["癸"], ["己", "癸", "辛"], ["甲", "丙", "戊"], ["乙"],
      ["戊", "乙", "癸"], ["丙", "戊", "庚"], ["丁", "己"], ["己", "丁", "乙"],
      ["庚", "壬", "戊"], ["辛"], ["戊", "辛", "丁"], ["壬", "甲"],
    ];

    for (let branch = 0; branch < 12; branch += 1) {
      const stem = branch % 2;
      const analysis = analyzeSajuCore(
        { year: makePillar(stem, branch), month: null, day: null, hour: null },
        makeStem(0),
      );
      expect(analysis?.pillars.year?.hiddenStems.map(({ stem: hiddenStem }) => hiddenStem.hanja)).toEqual(expected[branch]);
    }
  });

  it("classifies all visible stems against a 甲 day master", () => {
    const expected = ["비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인"];

    for (let stem = 0; stem < 10; stem += 1) {
      const analysis = analyzeSajuCore(
        { year: makePillar(stem, stem % 12), month: null, day: null, hour: null },
        makeStem(0),
      );
      expect(analysis?.pillars.year?.visibleStemTenGod).toBe(expected[stem]);
    }
  });

  it("keeps an unknown hour out of visible counts and hour analysis", () => {
    const result = generateSajuChart(profile(true));
    expect(result.chart.pillars.hour).toBeNull();
    expect(result.chart.analysis?.pillars.hour).toBeNull();
    expect(result.chart.analysis?.elementDistribution.visibleCharacterCount).toBe(6);
  });

  it("returns no derived analysis when no day master is available", () => {
    expect(analyzeSajuCore({ year: null, month: null, day: null, hour: null }, null)).toBeNull();
  });
});
