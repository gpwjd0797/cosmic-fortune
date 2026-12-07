import { describe, expect, it } from "vitest";
import { astro } from "iztro";
import { LunarCalendar } from "kor-lunar";
import type { BirthProfile } from "../../../types/birth-profile";
import { generateZiweiChart } from "../chart-generator";
import { normalizeMainStars, MAIN_STARS } from "../main-stars";
import type { EngineChartData } from "../palaces";
import { FOUR_TRANSFORMATIONS, TRANSFORMATION_TYPES } from "../rules";
import { transformationsForYearStem } from "../transformations";

function profile(birthDate: string, hour24 = 11, minute = 30): BirthProfile {
  return {
    product: "total", nickname: null, gender: "male", birthDate, calendarType: "solar", isLeapMonth: false,
    birthTime: { hour24, minute }, isBirthTimeUnknown: false, birthCountry: "대한민국", birthCity: "서울",
    timezone: "Asia/Seoul", latitude: 37.5665, longitude: 126.978, consentToSave: false, consentTimestamp: null,
  };
}

function direct(input: BirthProfile, timeIndex: number): EngineChartData {
  return astro.withOptions({
    type: "solar", dateStr: input.birthDate, timeIndex, gender: "male", fixLeap: true, language: "ko-KR",
    config: { algorithm: "default", yearDivide: "normal", dayDivide: "current", ageDivide: "normal" },
  }).toJSON() as unknown as EngineChartData;
}

function indexForBranch(branch: string): number {
  const indices = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
  const index = indices.indexOf(branch);
  if (index < 0) throw new Error(`Unknown branch: ${branch}`);
  return index;
}

function ziweiIndexFromRule(lunarDay: number, bureauNumber: number): number {
  let adjustment = 0;
  while ((lunarDay + adjustment) % bureauNumber !== 0) adjustment += 1;
  const quotient = (lunarDay + adjustment) / bureauNumber;
  const base = quotient - 1;
  return ((base + (adjustment % 2 === 0 ? adjustment : -adjustment)) % 12 + 12) % 12;
}

function solarDateForLunar(year: number, month: number, day: number): string {
  const solar = LunarCalendar.of(year, month, day, false).toSolar();
  return `${solar.year}-${String(solar.month).padStart(2, "0")}-${String(solar.day).padStart(2, "0")}`;
}

const BUREAU_SAMPLES = [
  { date: "2000-01-01", timeIndex: 0, bureau: "수이국", ziwei: "축", tianfu: "묘" },
  { date: "2000-01-01", timeIndex: 7, bureau: "목삼국", ziwei: "자", tianfu: "진" },
  { date: "2000-01-01", timeIndex: 3, bureau: "금사국", ziwei: "사", tianfu: "해" },
  { date: "2000-01-01", timeIndex: 5, bureau: "토오국", ziwei: "오", tianfu: "술" },
  { date: "2000-01-01", timeIndex: 1, bureau: "화육국", ziwei: "축", tianfu: "묘" },
] as const;

const MUTAGEN_LABELS = ["록", "권", "과", "기"] as const;

describe("14 major star placement adapter", () => {
  it.each(BUREAU_SAMPLES)("matches iztro for $bureau in $date at index $timeIndex", ({ date, timeIndex, bureau, ziwei, tianfu }) => {
    const input = profile(date, timeIndex === 0 ? 0 : timeIndex * 2 - 1, 30);
    const result = generateZiweiChart(input);
    const engine = direct(input, timeIndex);
    expect(result.status).not.toBe("rejected");
    expect(result.chart.fiveElementsBureau?.label).toBe(bureau);
    const stars = normalizeMainStars(engine);
    expect(result.chart.mainStars).toEqual(stars);
    expect(stars.find((star) => star.id === "ziwei")?.palaceIndex).toBe(indexForBranch(ziwei));
    expect(stars.find((star) => star.id === "tianfu")?.palaceIndex).toBe(indexForBranch(tianfu));
    const calculatedZiweiIndex = ziweiIndexFromRule(engine.rawDates.lunarDate.lunarDay, result.chart.fiveElementsBureau!.bureauNumber);
    expect(indexForBranch(ziwei)).toBe((calculatedZiweiIndex + 2) % 12);
    expect(indexForBranch(tianfu)).toBe(((12 - calculatedZiweiIndex) % 12 + 2) % 12);
  });

  it.each([
    { year: 2000, month: 1, day: 1 },
    { year: 2000, month: 1, day: 29 },
    { year: 2000, month: 1, day: 30 },
    { year: 2000, month: 12, day: 29 },
  ])("checks Ziwei/Tianfu rule at lunar date $year-$month-$day", ({ year, month, day }) => {
    const input = profile(solarDateForLunar(year, month, day));
    const result = generateZiweiChart(input);
    const engine = direct(input, 6);
    const bureau = result.chart.fiveElementsBureau!;
    const ziwei = result.chart.mainStars.find(({ id }) => id === "ziwei")!;
    const tianfu = result.chart.mainStars.find(({ id }) => id === "tianfu")!;
    const ziweiRuleIndex = ziweiIndexFromRule(day, bureau.bureauNumber);
    expect(engine.rawDates.lunarDate.lunarDay).toBe(day);
    expect(ziwei.palaceIndex).toBe((ziweiRuleIndex + 2) % 12);
    expect(tianfu.palaceIndex).toBe(((12 - ziweiRuleIndex) % 12 + 2) % 12);
    expect(result.chart.mainStars).toEqual(normalizeMainStars(engine));
  });

  const sample = profile("2000-01-01", 0, 30);
  const sampleIndex = 0;
  const sampleResult = generateZiweiChart(sample);
  const sampleEngine = direct(sample, sampleIndex);
  const directPlacements = normalizeMainStars(sampleEngine);

  it.each(MAIN_STARS)("places %s in the same branch as iztro", (star) => {
    const adapted = sampleResult.chart.mainStars.find((placement) => placement.id === star.id);
    const expected = directPlacements.find((placement) => placement.id === star.id);
    expect(adapted).toEqual(expected);
  });

  it("preserves the documented two star-family sequences and branch offsets", () => {
    const positions = new Map(directPlacements.map(({ name, palaceIndex }) => [name.hanja, palaceIndex]));
    const ziwei = positions.get("紫微")!;
    const tianfu = positions.get("天府")!;
    const wrap = (n: number) => ((n % 12) + 12) % 12;
    const ziweiOffsets: Array<[string, number]> = [["紫微", 0], ["天機", -1], ["太陽", -3], ["武曲", -4], ["天同", -5], ["廉貞", -8]];
    const tianfuOffsets: Array<[string, number]> = [["天府", 0], ["太陰", 1], ["貪狼", 2], ["巨門", 3], ["天相", 4], ["天梁", 5], ["七殺", 6], ["破軍", 10]];
    for (const [star, offset] of ziweiOffsets) expect(positions.get(star)).toBe(wrap(ziwei + offset));
    for (const [star, offset] of tianfuOffsets) expect(positions.get(star)).toBe(wrap(tianfu + offset));
  });

  it("has exactly one of every major star and every placement maps to one of twelve palaces", () => {
    const placements = sampleResult.chart.mainStars;
    expect(placements).toHaveLength(14);
    expect(new Set(placements.map(({ id }) => id)).size).toBe(14);
    expect(placements.map(({ id }) => id).sort()).toEqual(MAIN_STARS.map(({ id }) => id).sort());
    expect(placements.every(({ palaceIndex }) => palaceIndex >= 0 && palaceIndex < 12)).toBe(true);
    expect(sampleResult.chart.palaces.some(({ index }) => index === placements.find(({ id }) => id === "ziwei")?.palaceIndex)).toBe(true);
  });

  it.each(sampleEngine.palaces)("maps stars in palace $name / $earthlyBranch to the same 12-palace branch", (palace) => {
    const branchIndex = indexForBranch(palace.earthlyBranch);
    const expectedIds = normalizeMainStars(sampleEngine).filter(({ palaceIndex }) => palaceIndex === branchIndex).map(({ id }) => id).sort();
    const actualIds = sampleResult.chart.mainStars.filter(({ palaceIndex }) => palaceIndex === branchIndex).map(({ id }) => id).sort();
    expect(actualIds).toEqual(expectedIds);
  });
});

describe("four transformations by birth-year stem", () => {
  it.each(Object.entries(FOUR_TRANSFORMATIONS))("maps the %s row to four distinct transformation types", (stem, expectedStars) => {
    const placements = transformationsForYearStem(stem, []);
    expect(placements.map(({ type }) => type)).toEqual(TRANSFORMATION_TYPES);
    expect(placements.map(({ star }) => star.hanja)).toEqual(expectedStars);
    expect(placements.every(({ palaceIndex, palaceName }) => palaceIndex === null && palaceName === null)).toBe(true);
  });

  it.each([
    ["2000-06-15", "庚"], ["2001-06-15", "辛"], ["2002-06-15", "壬"], ["2003-06-15", "癸"],
    ["2004-06-15", "甲"], ["2005-06-15", "乙"], ["2006-06-15", "丙"], ["2007-06-15", "丁"],
    ["2008-06-15", "戊"], ["2009-06-15", "己"],
  ] as const)("matches iztro's natal mutagen target positions for %s / stem %s", (date, stem) => {
    const input = profile(date);
    const result = generateZiweiChart(input);
    const engine = direct(input, 6);
    expect(result.status).not.toBe("rejected");
    expect(result.chart.birthYearGanzhi?.stem.hanja).toBe(stem);

    const targets = FOUR_TRANSFORMATIONS[stem];
    const expected = transformationsForYearStem(stem, [], engine);
    expect(result.chart.transformations).toEqual(expected);
    expect(result.chart.transformations.map(({ star }) => star.hanja)).toEqual(targets);

    const natalMutagens = engine.palaces.flatMap((palace) =>
      [...palace.majorStars, ...palace.minorStars, ...palace.adjectiveStars]
        .filter((star) => star.mutagen)
        .map((star) => ({ name: star.name, mutagen: star.mutagen, branchIndex: indexForBranch(palace.earthlyBranch) })),
    );
    expect(natalMutagens).toHaveLength(4);
    const actual = result.chart.transformations.map(({ star, palaceIndex }) => ({ star: star.hanja, branchIndex: palaceIndex }));
    const expectedFromEngine = targets.map((hanja, index) => {
      const starHangul = result.chart.transformations[index].star.hangul;
      const mutation = MUTAGEN_LABELS[index];
      const found = natalMutagens.find(({ name, mutagen }) => name === starHangul && mutagen === mutation);
      expect(found, `${stem} ${mutation} target ${hanja} should be marked by iztro`).toBeTruthy();
      return { star: hanja, branchIndex: found?.branchIndex ?? null };
    });
    expect(actual).toEqual(expectedFromEngine);
  });
});
