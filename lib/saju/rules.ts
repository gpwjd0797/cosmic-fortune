import type { SajuCalculationRules } from "./types";

export const SAJU_RULESET_VERSION = "cosmic-saju-0.1.0";

/** Product defaults approved for the first Saju implementation. */
export const SAJU_DEFAULT_RULES = {
  rulesetVersion: SAJU_RULESET_VERSION,
  yearBoundary: "ipchun-exact-instant",
  monthBoundary: "twelve-jeol-exact-instant",
  dayBoundary: "civil-midnight",
  clockBasis: "korea-standard-time",
  timezoneId: "Asia/Seoul",
  trueSolarTime: "not-applied",
  leapMonthTreatment: "convert-to-solar-date",
} as const satisfies Pick<
  SajuCalculationRules,
  | "rulesetVersion"
  | "yearBoundary"
  | "monthBoundary"
  | "dayBoundary"
  | "clockBasis"
  | "timezoneId"
  | "trueSolarTime"
  | "leapMonthTreatment"
>;

export type SajuDayBoundary = SajuCalculationRules["dayBoundary"];

export type SajuRuleOverrides = Partial<Pick<
  SajuCalculationRules,
  "yearBoundary" | "monthBoundary" | "dayBoundary" | "clockBasis" | "timezoneId" | "trueSolarTime" | "leapMonthTreatment"
>>;

export function resolveSajuRules(overrides: SajuRuleOverrides = {}) {
  return { ...SAJU_DEFAULT_RULES, ...overrides };
}
