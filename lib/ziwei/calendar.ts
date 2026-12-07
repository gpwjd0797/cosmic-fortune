import { LunarCalendar, SolarTable, toLunar } from "kor-lunar";
import type { BirthProfile } from "../../types/birth-profile";
import type { NormalizedLunarDate } from "./types";

export class ZiweiInputError extends Error {
  constructor(public readonly code: string, message: string) { super(message); this.name = "ZiweiInputError"; }
}

export interface NormalizedBirthDate {
  solarDate: string;
  lunarDate: NormalizedLunarDate;
  birthYearGanzhiHangul: string;
  birthYearGanzhiHanja: string;
}

function parseDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new ZiweiInputError("invalid_birth_date_format", "생년월일은 YYYY-MM-DD 형식이어야 합니다.");
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}
function formatDate({ year, month, day }: { year: number; month: number; day: number }) {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
function convertError(error: unknown): never {
  if (error instanceof ZiweiInputError) throw error;
  throw new ZiweiInputError("calendar_date_out_of_range", "지원하는 달력 데이터 범위를 벗어난 날짜입니다. 1890년부터 2050년까지 지원합니다.");
}

export function normalizeBirthDate(profile: BirthProfile): NormalizedBirthDate {
  const input = parseDate(profile.birthDate);
  try {
    if (profile.calendarType === "solar") {
      if (profile.isLeapMonth) throw new ZiweiInputError("solar_date_marked_leap", "양력에는 윤달을 선택할 수 없습니다.");
      if (!SolarTable.isDateInRange(input.year, input.month, input.day)) throw new ZiweiInputError("calendar_date_out_of_range", "지원하는 양력 날짜 범위는 1890년부터 2050년까지입니다.");
      if (!SolarTable.isValidDate(input.year, input.month, input.day)) throw new ZiweiInputError("invalid_solar_date", "실제로 존재하는 날짜를 입력해 주세요.");
      const lunar = toLunar(input.year, input.month, input.day);
      return {
        solarDate: formatDate(input),
        lunarDate: { year: lunar.year, month: lunar.month, day: lunar.day, isLeapMonth: lunar.isLeapMonth, calendarSource: "KASI-derived kor-lunar@1.7.0" },
        birthYearGanzhiHangul: lunar.secha,
        birthYearGanzhiHanja: lunar.sechaHanja,
      };
    }
    if (profile.calendarType !== "lunar") throw new ZiweiInputError("invalid_calendar_type", "달력 유형은 양력 또는 음력이어야 합니다.");
    if (!LunarCalendar.isValid(input.year, input.month, input.day, profile.isLeapMonth)) throw new ZiweiInputError("invalid_lunar_date", "해당 연도에 존재하는 음력 날짜와 윤달 여부를 선택해 주세요.");
    const lunar = LunarCalendar.of(input.year, input.month, input.day, profile.isLeapMonth);
    const solar = lunar.toSolar();
    const fields = lunar.toLunarDate();
    return {
      solarDate: formatDate(solar),
      lunarDate: { year: fields.year, month: fields.month, day: fields.day, isLeapMonth: fields.isLeapMonth, calendarSource: "KASI-derived kor-lunar@1.7.0" },
      birthYearGanzhiHangul: fields.secha,
      birthYearGanzhiHanja: fields.sechaHanja,
    };
  } catch (error) { return convertError(error); }
}

export function isKoreanCalendarJurisdiction(country: string): boolean {
  return ["대한민국", "한국", "KR", "Korea", "South Korea", "Republic of Korea"].includes(country.trim());
}

export function getCalendarDisagreement(expected: NormalizedLunarDate, actual: { lunarYear: number; lunarMonth: number; lunarDay: number; isLeap: boolean }): boolean {
  return expected.year !== actual.lunarYear || expected.month !== actual.lunarMonth || expected.day !== actual.lunarDay || expected.isLeapMonth !== actual.isLeap;
}
