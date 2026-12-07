import type { BirthProfile } from "../../types/birth-profile";
import { normalizeSajuCalendarInput, isKoreanBirthCountry, SajuInputError } from "./calendar";
import { dayPillar, hourPillar, monthPillar, shiftSolarDate, yearPillar } from "./ganzhi";
import { resolveSajuRules } from "./rules";
import { analyzeSajuCore } from "./core-analysis";
import { getJieEventsAroundYear, getKoreanLocalInstant, getKstCivilDateAtInstant, getKstProbeInstant, type SajuJieEvent } from "./solar-terms";
import type { SajuCalculationRules, SajuChartResult, SajuPillar, SajuUncertainty } from "./types";

const ENGINE_VERSION = "0.1.0";
const KST = "Asia/Seoul";
const KNOWN_TZ_ALIAS = "KST";
const emptyPillars = () => ({ year: null, month: null, day: null, hour: null });

function makeRules(dayBoundary: "civil-midnight" | "zi-hour-start" = "civil-midnight"): SajuCalculationRules {
  return {
    ...resolveSajuRules({ dayBoundary }),
    engine: { name: "COSMIC FORTUNE Saju Engine", version: ENGINE_VERSION },
    calendarSource: "kor-lunar@1.7.0; lunar-typescript@1.8.7 solar terms converted from China Standard Time (UTC+08:00) to instants and minute-rounded to KASI precision",
  };
}

function invalidResult(profile: BirthProfile, code: string, message: string): SajuChartResult {
  return {
    status: "rejected",
    input: profile,
    normalizedBirth: { solarDate: null, localDateTime: null, timezone: null, lunarDate: null },
    chart: { pillars: emptyPillars(), dayMaster: null, analysis: null },
    rules: makeRules(),
    uncertainty: [],
    validation: { isStructurallyValid: false, isIndependentlyVerified: false, messages: [message] },
    error: { code, message },
  };
}

function validateProfile(profile: BirthProfile): void {
  if (!profile || typeof profile !== "object") throw new SajuInputError("invalid_input", "출생정보를 확인할 수 없습니다.");
  if (!isKoreanBirthCountry(profile.birthCountry)) {
    throw new SajuInputError("unsupported_birth_country", "초기 사주 계산은 한국 출생 정보만 지원합니다.");
  }
  if (typeof profile.birthCity !== "string" || !profile.birthCity.trim()) {
    throw new SajuInputError("birthplace_required", "출생 도시를 입력해 주세요.");
  }
  if (profile.timezone && profile.timezone !== KST && profile.timezone !== KNOWN_TZ_ALIAS) {
    throw new SajuInputError("unsupported_timezone", "초기 버전은 한국 출생 시간대 Asia/Seoul만 지원합니다.");
  }
  if (profile.isBirthTimeUnknown) {
    if (profile.birthTime !== null && profile.birthTime !== undefined) throw new SajuInputError("birth_time_conflict", "출생시간을 모름으로 선택했다면 시각 값은 비워 주세요.");
    return;
  }
  if (!profile.birthTime) throw new SajuInputError("birth_time_required", "출생시간을 입력하거나 모름을 선택해 주세요.");
  const { hour24, minute } = profile.birthTime;
  if (!Number.isInteger(hour24) || hour24 < 0 || hour24 > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new SajuInputError("invalid_birth_time", "출생 시각은 시 0~23, 분 0~59 사이로 입력해 주세요.");
  }
  if ((profile.latitude === null) !== (profile.longitude === null)) throw new SajuInputError("partial_coordinates", "위도와 경도는 확인된 경우 둘 다 입력해야 합니다.");
  if (profile.latitude !== null && (!Number.isFinite(profile.latitude) || profile.latitude < -90 || profile.latitude > 90)) throw new SajuInputError("invalid_latitude", "위도 값이 올바르지 않습니다.");
  if (profile.longitude !== null && (!Number.isFinite(profile.longitude) || profile.longitude < -180 || profile.longitude > 180)) throw new SajuInputError("invalid_longitude", "경도 값이 올바르지 않습니다.");
}

function atOrAfter(instant: number, event: SajuJieEvent): boolean {
  return instant >= event.instant;
}

function findLiChun(events: SajuJieEvent[], year: number): SajuJieEvent {
  const event = events.find((item) => item.name === "입춘" && getKstCivilDateAtInstant(item.instant).startsWith(`${year}-`));
  if (!event) throw new SajuInputError("solar_term_data_unavailable", `${year}년 입춘 자료를 찾을 수 없습니다.`);
  return event;
}

function choosePillars(solarDate: string, instant: number, timeUnknown: boolean, events: SajuJieEvent[]) {
  const { year, month, day } = { year: Number(solarDate.slice(0, 4)), month: Number(solarDate.slice(5, 7)), day: Number(solarDate.slice(8, 10)) };
  const liChun = findLiChun(events, year);
  const sameDayJie = events.filter((event) => getKstCivilDateAtInstant(event.instant) === solarDate);
  const yearUndetermined = timeUnknown && getKstCivilDateAtInstant(liChun.instant) === solarDate;
  const monthUndetermined = timeUnknown && sameDayJie.length > 0;
  const effectiveYear = atOrAfter(instant, liChun) ? year : year - 1;
  const latestJie = events.filter((event) => event.instant <= instant).at(-1);
  if (!latestJie) throw new SajuInputError("solar_term_data_unavailable", "출생 시점 이전의 절기 자료를 찾을 수 없습니다.");
  return {
    year: yearUndetermined ? null : yearPillar(effectiveYear),
    month: monthUndetermined ? null : monthPillar(yearPillar(effectiveYear).stem.index, latestJie.monthIndex),
    day: dayPillar(year, month, day),
    hour: null as SajuPillar | null,
    yearUndetermined,
    monthUndetermined,
  };
}

export function generateSajuChart(profile: BirthProfile, options: { dayBoundary?: "civil-midnight" | "zi-hour-start" } = {}): SajuChartResult {
  try {
    validateProfile(profile);
    const normalized = normalizeSajuCalendarInput(profile);
    const year = Number(normalized.solarDate.slice(0, 4));
    const events = getJieEventsAroundYear(year);
    const hour24 = profile.birthTime?.hour24;
    const minute = profile.birthTime?.minute;
    const instant = profile.isBirthTimeUnknown
      ? getKstProbeInstant(normalized.solarDate, 12, 0)
      : getKoreanLocalInstant(normalized.solarDate, hour24!, minute!, KST);
    const selected = choosePillars(normalized.solarDate, instant, profile.isBirthTimeUnknown, events);
    const effectiveDate = options.dayBoundary === "zi-hour-start" && hour24 !== undefined && hour24 >= 23
      ? shiftSolarDate(normalized.solarDate, 1)
      : { year, month: Number(normalized.solarDate.slice(5, 7)), day: Number(normalized.solarDate.slice(8, 10)) };
    selected.day = dayPillar(effectiveDate.year, effectiveDate.month, effectiveDate.day);
    selected.hour = profile.isBirthTimeUnknown ? null : hourPillar(selected.day.stem.index, hour24!);

    const uncertainty: SajuUncertainty[] = [
      { code: "independent_chart_validation_missing", message: "내부 규칙으로 계산했으며 독립적으로 검증된 전체 사주 기준 명식과 대조하지 않았습니다.", affectedPillars: ["year", "month", "day", "hour"] },
      { code: "true_solar_time_not_applied", message: "초기 정책에 따라 진태양시 보정은 적용하지 않았습니다.", affectedPillars: ["hour"] },
    ];
    if (profile.isBirthTimeUnknown) uncertainty.push({ code: "birth_time_unknown", message: "출생시간을 몰라 시주를 계산하지 않았습니다.", affectedPillars: ["hour"] });
    if (selected.yearUndetermined) uncertainty.push({ code: "solar_term_boundary_unverified", message: "입춘 당일이며 출생시간을 몰라 연주 경계 전후를 결정할 수 없습니다.", affectedPillars: ["year"] });
    if (selected.monthUndetermined) uncertainty.push({ code: "solar_term_boundary_unverified", message: "절입 당일이며 출생시간을 몰라 월주 경계 전후를 결정할 수 없습니다.", affectedPillars: ["month"] });

    const pillars = { year: selected.year, month: selected.month, day: selected.day, hour: selected.hour };
    const analysis = analyzeSajuCore(pillars, selected.day.stem);
    const status = Object.values(pillars).every(Boolean) ? "complete" : "partial";
    const timezone = KST;
    const localDateTime = profile.isBirthTimeUnknown
      ? null
      : `${normalized.solarDate}T${String(hour24).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    return {
      status,
      input: profile,
      normalizedBirth: { solarDate: normalized.solarDate, localDateTime, timezone, lunarDate: normalized.lunarDate },
      chart: { pillars, dayMaster: selected.day.stem, analysis },
      rules: makeRules(options.dayBoundary),
      uncertainty,
      validation: {
        isStructurallyValid: true,
        isIndependentlyVerified: false,
        messages: ["전체 명식의 독립 정확도 검증은 미완료입니다."],
      },
    };
  } catch (error) {
    if (error instanceof SajuInputError) return invalidResult(profile, error.code, error.message);
    if (error instanceof RangeError) return invalidResult(profile, "invalid_or_unresolved_birth_time", error.message);
    return invalidResult(profile, "saju_calculation_failed", "사주 계산을 완료하지 못했습니다. 입력한 출생정보와 지원 범위를 확인해 주세요.");
  }
}

