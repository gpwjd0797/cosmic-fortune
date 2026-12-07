import type { ZiweiCalculationRules, TransformationName } from "./types";

export const ZIWEI_RULESET_VERSION = "cosmic-ziwei-1.0.0";
export const ZIWEI_RULES = {
  algorithm: "default",
  leapMonthPolicy: "fix-leap-half-month-at-day-15",
  yearBoundary: "lunar-new-year",
  ziHourPolicy: "00:00-00:59-early-zi; 23:00-23:59-late-zi",
  lateZiDayBoundary: "current-civil-date",
  clockBasis: "birthplace-local-civil-time",
  trueSolarTime: "not-applied",
  fourTransformations: "iztro-default-southern-school-table",
  majorLimitRule: "yang-year-male-or-yin-year-female-forward; otherwise-backward",
  majorLimitAge: "nominal-age-from-five-elements-bureau",
} as const;

// Southern-school table bundled by iztro's default configuration.
export const FOUR_TRANSFORMATIONS: Readonly<Record<string, readonly [string, string, string, string]>> = {
  甲: ["廉貞", "破軍", "武曲", "太陽"], 乙: ["天機", "天梁", "紫微", "太陰"],
  丙: ["天同", "天機", "文昌", "廉貞"], 丁: ["太陰", "天同", "天機", "巨門"],
  戊: ["貪狼", "太陰", "右弼", "天機"], 己: ["武曲", "貪狼", "天梁", "文曲"],
  庚: ["太陽", "武曲", "太陰", "天同"], 辛: ["巨門", "太陽", "文曲", "文昌"],
  壬: ["天梁", "紫微", "左輔", "武曲"], 癸: ["破軍", "巨門", "太陰", "貪狼"],
};
export const TRANSFORMATION_TYPES = ["huaLu", "huaQuan", "huaKe", "huaJi"] as const satisfies readonly TransformationName[];
export const TRANSFORMATION_LABELS: Readonly<Record<TransformationName, string>> = {
  huaLu: "化祿", huaQuan: "化權", huaKe: "化科", huaJi: "化忌",
};

export function describeAppliedRules(calendarType: ZiweiCalculationRules["calendarType"]): ZiweiCalculationRules {
  return {
    rulesetVersion: ZIWEI_RULESET_VERSION,
    ziweiLibrary: { name: "iztro", version: "2.6.5", algorithm: ZIWEI_RULES.algorithm },
    calendar: { name: "kor-lunar", version: "1.7.0", source: "KASI public lunar-solar calendar data", coverage: "1890-01-21 through 2050-12-31 solar dates" },
    calendarType,
    leapMonthPolicy: ZIWEI_RULES.leapMonthPolicy,
    yearBoundary: ZIWEI_RULES.yearBoundary,
    ziHourPolicy: ZIWEI_RULES.ziHourPolicy,
    lateZiDayBoundary: ZIWEI_RULES.lateZiDayBoundary,
    clockBasis: ZIWEI_RULES.clockBasis,
    trueSolarTime: ZIWEI_RULES.trueSolarTime,
    timezoneUsedForConversion: false,
    fourTransformations: ZIWEI_RULES.fourTransformations,
    majorLimitRule: ZIWEI_RULES.majorLimitRule,
    majorLimitAge: ZIWEI_RULES.majorLimitAge,
  };
}
