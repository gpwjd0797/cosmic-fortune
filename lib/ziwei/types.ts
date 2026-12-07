import type { BirthProfile, CalendarType } from "../../types/birth-profile";

export type ZiweiStatus = "complete" | "partial" | "rejected";
export type HeavenlyStemIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type EarthlyBranchIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
export type FiveElement = "wood" | "fire" | "earth" | "metal" | "water";
export type TransformationName = "huaLu" | "huaQuan" | "huaKe" | "huaJi";

export interface Ganzhi {
  stemIndex: HeavenlyStemIndex;
  branchIndex: EarthlyBranchIndex;
  stem: { hanja: string; hangul: string; polarity: "yang" | "yin" };
  branch: { hanja: string; hangul: string };
  text: { hanja: string; hangul: string };
}

export interface NormalizedLunarDate {
  year: number;
  month: number;
  day: number;
  isLeapMonth: boolean;
  calendarSource: "KASI-derived kor-lunar@1.7.0";
}

export interface PalacePosition {
  index: EarthlyBranchIndex;
  branch: { hanja: string; hangul: string };
  palace: { code: string; label: string };
  heavenlyStem: { hanja: string; hangul: string };
  isLifePalace: boolean;
  isBodyPalace: boolean;
}

export interface MainStarPlacement {
  id: string;
  name: { hanja: string; hangul: string };
  palaceIndex: EarthlyBranchIndex;
  palaceName: string;
}

export interface TransformationPlacement {
  type: TransformationName;
  label: string;
  star: { id: string; hanja: string; hangul: string };
  palaceIndex: EarthlyBranchIndex | null;
  palaceName: string | null;
}

export interface MajorLimitPeriod {
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  palaceIndex: EarthlyBranchIndex;
  palaceName: string;
  heavenlyStem: { hanja: string; hangul: string };
  earthlyBranch: { hanja: string; hangul: string };
}

export interface Uncertainty {
  code:
    | "birth_time_unknown"
    | "gender_unknown"
    | "birthplace_timezone_unresolved"
    | "foreign_calendar_jurisdiction"
    | "calendar_library_disagreement"
    | "leap_month_school_convention"
    | "late_zi_day_boundary_convention"
    | "true_solar_time_not_applied"
    | "major_limit_requires_gender"
    | "chart_rules_not_independently_verified";
  message: string;
}

export interface ZiweiCalculationRules {
  rulesetVersion: string;
  ziweiLibrary: { name: "iztro"; version: "2.6.5"; algorithm: "default" };
  calendar: {
    name: "kor-lunar";
    version: "1.7.0";
    source: "KASI public lunar-solar calendar data";
    coverage: "1890-01-21 through 2050-12-31 solar dates";
  };
  calendarType: CalendarType;
  leapMonthPolicy: "fix-leap-half-month-at-day-15";
  yearBoundary: "lunar-new-year";
  ziHourPolicy: "00:00-00:59-early-zi; 23:00-23:59-late-zi";
  lateZiDayBoundary: "current-civil-date";
  clockBasis: "birthplace-local-civil-time";
  trueSolarTime: "not-applied";
  timezoneUsedForConversion: false;
  fourTransformations: "iztro-default-southern-school-table";
  majorLimitRule: "yang-year-male-or-yin-year-female-forward; otherwise-backward";
  majorLimitAge: "nominal-age-from-five-elements-bureau";
}

export interface ZiweiChartCore {
  lunarBirthDate: NormalizedLunarDate | null;
  birthYearGanzhi: Ganzhi | null;
  lifePalace: PalacePosition | null;
  bodyPalace: PalacePosition | null;
  fiveElementsBureau: {
    element: FiveElement;
    elementHangul: string;
    elementHanja: string;
    bureauNumber: 2 | 3 | 4 | 5 | 6;
    label: string;
  } | null;
  palaces: PalacePosition[];
  mainStars: MainStarPlacement[];
  transformations: TransformationPlacement[];
  majorLimits: {
    direction: "forward" | "backward" | null;
    startAge: number | null;
    periods: MajorLimitPeriod[];
  };
}

export interface ZiweiChartResult {
  status: ZiweiStatus;
  input: BirthProfile;
  solarBirthDate: string | null;
  chart: ZiweiChartCore;
  rules: ZiweiCalculationRules;
  uncertainty: Uncertainty[];
  validation: {
    isStructurallyValid: boolean;
    isIndependentlyChartVerified: false;
    messages: string[];
  };
  error?: { code: string; message: string };
}
