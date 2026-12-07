import { describe, expect, it } from "vitest";
import { LunarCalendar, toLunar } from "kor-lunar";
import { lunar2solar, solar2lunar } from "lunar-lite";
import { astro } from "iztro";
import fixture from "./fixtures/kasi-lunar-reference.json";

function dateString(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

describe("KASI-published lunar calendar reference fixtures", () => {
  it("records source and lookup metadata for every expected conversion", () => {
    expect(fixture.source.organization).toContain("KASI");
    expect(fixture.source.url).toMatch(/^https:\/\//);
    expect(fixture.source.retrievedAt).toBeTruthy();
    expect(fixture.records.length).toBeGreaterThanOrEqual(10);
    for (const record of fixture.records) {
      expect(record.rawSourceData.length).toBeGreaterThan(10);
      expect(record.direction).toBe("solar-to-lunar");
      expect(typeof record.lunarDate.isLeapMonth).toBe("boolean");
    }
  });

  for (const record of fixture.records) {
    it(`${record.id}: KASI solar-to-lunar date matches kor-lunar and iztro/lunar-lite`, () => {
      const [year, month, day] = record.solarDate.split("-").map(Number);
      const kor = toLunar(year, month, day);
      const lite = solar2lunar(record.solarDate);
      const iztroDate = astro.bySolar(record.solarDate, 6, "male", true, "zh-CN").toJSON().rawDates.lunarDate;
      const expected = record.lunarDate;

      expect({ year: kor.year, month: kor.month, day: kor.day, isLeapMonth: kor.isLeapMonth }).toEqual(expected);
      expect({ year: lite.lunarYear, month: lite.lunarMonth, day: lite.lunarDay, isLeapMonth: lite.isLeap }).toEqual(expected);
      expect({ year: iztroDate.lunarYear, month: iztroDate.lunarMonth, day: iztroDate.lunarDay, isLeapMonth: iztroDate.isLeap }).toEqual(expected);
    });

    it(`${record.id}: lunar-to-solar round-trip matches KASI reference`, () => {
      const { year, month, day, isLeapMonth } = record.lunarDate;
      const kor = LunarCalendar.of(year, month, day, isLeapMonth).toSolar();
      const lite = lunar2solar(`${year}-${month}-${day}`, isLeapMonth);
      const expected = record.solarDate;

      expect(dateString(kor.year, kor.month, kor.day)).toBe(expected);
      expect(dateString(lite.solarYear, lite.solarMonth, lite.solarDay)).toBe(expected);
    });
  }
});
