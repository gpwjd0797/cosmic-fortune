import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { BirthProfile } from "../../../types/birth-profile";
import { generateZiweiChart } from "../chart-generator";

const reference = JSON.parse(readFileSync(new URL("./fixtures/afs-case-1-ms-a.json", import.meta.url), "utf8")) as {
  input: { solarDate: string; publishedLocalTimeRange: string; gender: "female" };
  expectedResult: {
    lifePalaceBranch: string;
    fiveElementsBureau: string;
    mainStarsByBranch: Record<string, string[]>;
    transformationsByBranch: Array<{ type: string; star: string; branch: string }>;
  };
};

const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];

describe("AFSI published Zi Wei case: independently sourced field comparison", () => {
  it("matches only the source-visible life palace, bureau, 14 main stars and transformations", () => {
    const input: BirthProfile = {
      product: "total", nickname: null, gender: reference.input.gender,
      birthDate: reference.input.solarDate, calendarType: "solar", isLeapMonth: false,
      birthTime: { hour24: 16, minute: 0 }, isBirthTimeUnknown: false,
      birthCountry: "United States", birthCity: "unspecified in source", timezone: null,
      latitude: null, longitude: null, consentToSave: false, consentTimestamp: null,
    };

    const result = generateZiweiChart(input);
    expect(result.status).toBe("partial");
    expect(result.chart.lunarBirthDate).toMatchObject({ year: 1946, month: 4, day: 22, isLeapMonth: false });
    expect(result.chart.lifePalace?.branch.hanja).toBe(reference.expectedResult.lifePalaceBranch);
    expect(result.chart.fiveElementsBureau?.elementHanja).toBe("火");
    expect(result.chart.fiveElementsBureau?.bureauNumber).toBe(6);

    const actualByBranch = Object.fromEntries(BRANCHES.map((branch, index) => [
      branch,
      result.chart.mainStars.filter((star) => star.palaceIndex === index).map((star) => star.name.hanja).sort(),
    ]));
    const expectedByBranch = Object.fromEntries(Object.entries(reference.expectedResult.mainStarsByBranch).map(([branch, stars]) => [branch, [...stars].sort()]));
    expect(actualByBranch).toEqual(expectedByBranch);

    const actualTransformations = result.chart.transformations.map(({ type, star, palaceIndex }) => ({
      type, star: star.hanja, branch: palaceIndex === null ? null : BRANCHES[palaceIndex],
    }));
    expect(actualTransformations).toEqual(reference.expectedResult.transformationsByBranch);
    expect(result.validation.isIndependentlyChartVerified).toBe(false);
  });
});
