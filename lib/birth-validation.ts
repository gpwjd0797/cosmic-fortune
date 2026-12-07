import type { BirthInfoDraft } from "@/types/birth-profile";
import { findKoreanProvince } from "./birthplaces";

export type BirthInfoField = keyof BirthInfoDraft;
export type BirthInfoErrors = Partial<Record<BirthInfoField, string>>;

export function getLocalDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isValidCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day <= daysInMonth;
}

export function validateBirthInfo(
  draft: BirthInfoDraft,
  today = getLocalDateString(),
): BirthInfoErrors {
  const errors: BirthInfoErrors = {};

  if (Array.from(draft.nickname.trim()).length > 30) {
    errors.nickname = "이름 또는 별명은 30자 이내로 입력해 주세요.";
  }

  if (!draft.birthDate) {
    errors.birthDate = "생년월일을 입력해 주세요.";
  } else if (!isValidCalendarDate(draft.birthDate)) {
    errors.birthDate = "달력에 있는 올바른 날짜를 선택해 주세요.";
  } else if (draft.birthDate > today) {
    errors.birthDate = "미래 날짜는 선택할 수 없어요.";
  }

  if (!draft.calendarType) {
    errors.calendarType = "양력 또는 음력을 선택해 주세요.";
  } else if (draft.calendarType === "lunar" && draft.isLeapMonth === null) {
    errors.isLeapMonth = "음력 윤달 여부를 선택해 주세요.";
  }

  if (!draft.isBirthTimeUnknown) {
    const hour = Number(draft.hour);
    const minute = Number(draft.minute);

    if (!Number.isInteger(hour) || hour < 1 || hour > 12) {
      errors.hour = "출생 시각의 시를 1시부터 12시 사이로 입력해 주세요.";
    }
    if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
      errors.minute = "분은 0부터 59 사이로 입력해 주세요.";
    }
  }

  const province = findKoreanProvince(draft.birthCity);
  if (!province || draft.birthCountry !== "대한민국") {
    errors.birthCity = "목록에서 대한민국 17개 시·도 중 하나를 선택해 주세요.";
  } else if (draft.timezone !== province.timezone
    || draft.latitude !== province.latitude
    || draft.longitude !== province.longitude) {
    errors.birthCity = "선택한 시·도의 위치 정보가 올바르지 않습니다. 목록에서 다시 선택해 주세요.";
  }

  return errors;
}
