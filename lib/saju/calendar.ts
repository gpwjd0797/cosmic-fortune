import { LunarCalendar, SolarTable, toLunar } from "kor-lunar";
import type { BirthProfile } from "../../types/birth-profile";
import type { SajuNormalizedBirth } from "./types";

export interface SajuCalendarInput {
  solarDate: string;
  lunarDate: NonNullable<SajuNormalizedBirth["lunarDate"]>;
}

export class SajuInputError extends Error {
  constructor(public readonly code: string, message: string) {
    super(message);
    this.name = "SajuInputError";
  }
}

function parseDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new SajuInputError("invalid_birth_date_format", "생년월일은 YYYY-MM-DD 형식이어야 합니다.");
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (!SolarTable.isValidDate(year, month, day)) {
    throw new SajuInputError("invalid_birth_date", "실제로 존재하는 생년월일을 입력해 주세요.");
  }
  if (!SolarTable.isDateInRange(year, month, day)) {
    throw new SajuInputError("calendar_date_out_of_range", "지원하는 달력 자료 범위는 1890년부터 2050년까지입니다.");
  }
  return { year, month, day };
}

function formatDate(date: { year: number; month: number; day: number }) {
  return `${String(date.year).padStart(4, "0")}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;
}

export function normalizeSajuCalendarInput(profile: BirthProfile): SajuCalendarInput {
  const input = parseDate(profile.birthDate);
  try {
    if (profile.calendarType === "solar") {
      if (profile.isLeapMonth) throw new SajuInputError("solar_date_marked_leap", "양력 날짜에는 윤달을 선택할 수 없습니다.");
      const lunar = toLunar(input.year, input.month, input.day);
      return {
        solarDate: formatDate(input),
        lunarDate: {
          year: lunar.year,
          month: lunar.month,
          day: lunar.day,
          isLeapMonth: lunar.isLeapMonth,
          source: "kor-lunar@1.7.0",
        },
      };
    }
    if (profile.calendarType !== "lunar") {
      throw new SajuInputError("invalid_calendar_type", "달력 유형은 양력 또는 음력이어야 합니다.");
    }
    if (!LunarCalendar.isValid(input.year, input.month, input.day, profile.isLeapMonth)) {
      throw new SajuInputError("invalid_lunar_date", "해당 연도에 존재하는 음력 날짜와 윤달 여부를 선택해 주세요.");
    }
    const lunar = LunarCalendar.of(input.year, input.month, input.day, profile.isLeapMonth);
    const solar = lunar.toSolar();
    const fields = lunar.toLunarDate();
    return {
      solarDate: formatDate(solar),
      lunarDate: {
        year: fields.year,
        month: fields.month,
        day: fields.day,
        isLeapMonth: fields.isLeapMonth,
        source: "kor-lunar@1.7.0",
      },
    };
  } catch (error) {
    if (error instanceof SajuInputError) throw error;
    throw new SajuInputError("calendar_conversion_failed", "입력한 생년월일을 달력 날짜로 변환하지 못했습니다.");
  }
}

export function isKoreanBirthCountry(country: string): boolean {
  return ["대한민국", "한국", "KR", "Korea", "South Korea", "Republic of Korea"].includes(country.trim());
}

export function parseSajuSolarDate(solarDate: string) {
  return parseDate(solarDate);
}
