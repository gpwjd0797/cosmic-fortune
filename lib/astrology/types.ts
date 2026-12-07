import type { BirthProfile } from "../../types/birth-profile";

export type AstrologyStatus = "complete" | "partial" | "rejected";
export type ZodiacSignId =
  | "aries" | "taurus" | "gemini" | "cancer" | "leo" | "virgo"
  | "libra" | "scorpio" | "sagittarius" | "capricorn" | "aquarius" | "pisces";

export interface AstrologySign {
  id: ZodiacSignId;
  name: string;
  symbol: string;
  /** Null when birth time is unknown and only a sign-stable local day can be established. */
  eclipticLongitudeDegrees: number | null;
}

export type AstrologyUncertaintyCode =
  | "birth_time_unknown"
  | "timezone_unresolved"
  | "timezone_inferred_from_country"
  | "local_time_unresolved"
  | "sun_sign_changes_during_local_day"
  | "ascendant_not_implemented"
  | "independent_accuracy_validation_limited";

export interface AstrologyUncertainty {
  code: AstrologyUncertaintyCode;
  message: string;
  appliesTo: Array<"sun" | "moon" | "ascendant">;
}

export interface AstrologyChartResult {
  status: AstrologyStatus;
  input: BirthProfile;
  normalizedBirth: {
    solarDate: string | null;
    localDateTime: string | null;
    timezone: string | null;
    timezoneSource: "input" | "country-default" | null;
  };
  chart: {
    sun: AstrologySign | null;
    moon: AstrologySign | null;
    /** Rising sign is intentionally not calculated in this minimal release. */
    ascendant: null;
  };
  rules: {
    zodiac: "tropical";
    longitudeConvention: "apparent-geocentric-ecliptic-of-date";
    lunarCalendar: "kor-lunar@1.7.0";
    ephemeris: { name: "astronomy-engine"; version: "2.1.19" };
    unknownTimeSun: "return-only-if-sign-is-stable-for-entire-local-day";
    ascendant: "not-implemented";
  };
  uncertainty: AstrologyUncertainty[];
  validation: {
    isBirthInfoValid: boolean;
    isIndependentlyVerified: false;
    messages: string[];
  };
  error?: { code: string; message: string };
}
