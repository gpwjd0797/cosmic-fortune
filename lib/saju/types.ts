import type { BirthProfile } from "../../types/birth-profile";

export type SajuStatus = "complete" | "partial" | "rejected";
export type SajuPillarName = "year" | "month" | "day" | "hour";
export type SajuElement = "wood" | "fire" | "earth" | "metal" | "water";
export type SajuPolarity = "yang" | "yin";
export type SajuTenGod = "비견" | "겁재" | "식신" | "상관" | "편재" | "정재" | "편관" | "정관" | "편인" | "정인";
export type SajuHiddenStemRole = "main" | "secondary" | "residual";

export type SajuStemHanja = "甲" | "乙" | "丙" | "丁" | "戊" | "己" | "庚" | "辛" | "壬" | "癸";
export type SajuBranchHanja = "子" | "丑" | "寅" | "卯" | "辰" | "巳" | "午" | "未" | "申" | "酉" | "戌" | "亥";

export interface SajuStem {
  index: number;
  hanja: SajuStemHanja;
  hangul: string;
  polarity: SajuPolarity;
  element: SajuElement;
}

export interface SajuBranch {
  index: number;
  hanja: SajuBranchHanja;
  hangul: string;
  polarity: SajuPolarity;
  element: SajuElement;
}

export interface SajuPillar {
  stem: SajuStem;
  branch: SajuBranch;
  text: { hanja: string; hangul: string };
}

export interface SajuNormalizedBirth {
  solarDate: string | null;
  localDateTime: string | null;
  timezone: string | null;
  lunarDate: {
    year: number;
    month: number;
    day: number;
    isLeapMonth: boolean;
    source: string;
  } | null;
}

export interface SajuChart {
  pillars: Record<SajuPillarName, SajuPillar | null>;
  dayMaster: SajuStem | null;
  analysis: SajuCoreAnalysis | null;
}

export interface SajuCorePillarAnalysis {
  visibleStemTenGod: SajuTenGod | "일간" | null;
  hiddenStems: Array<{
    stem: SajuStem;
    role: SajuHiddenStemRole;
    tenGod: SajuTenGod;
  }>;
}

export interface SajuCoreAnalysis {
  pillars: Record<SajuPillarName, SajuCorePillarAnalysis | null>;
  elementDistribution: {
    /** Visible count across present pillar stems and branches; no hidden stems or weighting. */
    visible: Record<SajuElement, number>;
    /** Raw occurrences in the hidden-stem table; intentionally unweighted. */
    hidden: Record<SajuElement, number>;
    visibleCharacterCount: number;
    hiddenStemCount: number;
  };
  rules: {
    hiddenStemTableVersion: string;
    hiddenStemOrder: "main-secondary-residual";
    tenGodReference: "day-master-element-polarity-v1";
    elementCounting: "unweighted-visible-and-hidden-separated";
  };
}

export interface SajuCalculationRules {
  rulesetVersion: string;
  engine: { name: string; version: string } | null;
  calendarSource: string;
  yearBoundary: "ipchun-exact-instant" | "lunar-new-year" | "unconfirmed";
  monthBoundary: "twelve-jeol-exact-instant" | "lunar-month" | "unconfirmed";
  dayBoundary: "civil-midnight" | "zi-hour-start" | "unconfirmed";
  clockBasis: "korea-standard-time" | "birthplace-local-civil-time" | "unconfirmed";
  timezoneId: string | null;
  trueSolarTime: "not-applied" | "mean-solar-time" | "apparent-solar-time" | "unconfirmed";
  leapMonthTreatment: "convert-to-solar-date" | "unconfirmed";
}

export type SajuUncertaintyCode =
  | "birth_time_unknown"
  | "timezone_unresolved"
  | "foreign_lunar_calendar_unverified"
  | "solar_term_boundary_unverified"
  | "day_boundary_convention_unconfirmed"
  | "true_solar_time_not_applied"
  | "calendar_data_range"
  | "independent_chart_validation_missing";

export interface SajuUncertainty {
  code: SajuUncertaintyCode;
  message: string;
  affectedPillars: SajuPillarName[];
}

/** 사주 계산의 입력과 결과를 자미두수 타입과 독립적으로 보관합니다. */
export interface SajuChartResult {
  status: SajuStatus;
  input: BirthProfile;
  normalizedBirth: SajuNormalizedBirth;
  chart: SajuChart;
  rules: SajuCalculationRules;
  uncertainty: SajuUncertainty[];
  validation: {
    isStructurallyValid: boolean;
    isIndependentlyVerified: false;
    messages: string[];
  };
  error?: { code: string; message: string };
}
