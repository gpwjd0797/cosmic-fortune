import type { ProductType } from "@/types/product";

export type CalendarType = "solar" | "lunar";
export type GenderSelection = "female" | "male" | "unspecified";
export type TimePeriod = "AM" | "PM";

export interface BirthTime {
  hour24: number;
  minute: number;
}

/** 폼에서만 유지되는 임시 상태입니다. 브라우저 저장소나 서버에는 기록하지 않습니다. */
export interface BirthInfoDraft {
  nickname: string;
  gender: GenderSelection | null;
  birthDate: string;
  calendarType: CalendarType | "";
  isLeapMonth: boolean | null;
  timePeriod: TimePeriod;
  hour: string;
  minute: string;
  isBirthTimeUnknown: boolean;
  birthCountry: string;
  birthCity: string;
  timezone: string | null;
  latitude: number | null;
  longitude: number | null;
  consentToSave: boolean;
}

/** 검증을 통과한 뒤 향후 계산 엔진에 전달할 데이터 모양입니다. */
export interface BirthProfile {
  product: ProductType;
  nickname: string | null;
  gender: GenderSelection | null;
  birthDate: string;
  calendarType: CalendarType;
  isLeapMonth: boolean;
  birthTime: BirthTime | null;
  isBirthTimeUnknown: boolean;
  birthCountry: string;
  birthCity: string;
  timezone: string | null;
  latitude: number | null;
  longitude: number | null;
  consentToSave: boolean;
  consentTimestamp: string | null;
}

export interface CompatibilityBirthProfiles {
  firstPerson: BirthProfile;
  secondPerson: BirthProfile;
}
