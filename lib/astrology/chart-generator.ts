import { EclipticGeoMoon, SunPosition } from "astronomy-engine";
import { LunarCalendar, SolarTable } from "kor-lunar";
import type { BirthProfile } from "../../types/birth-profile";
import type { AstrologyChartResult, AstrologySign, ZodiacSignId } from "./types";

const SIGNS: readonly { id: ZodiacSignId; name: string; symbol: string }[] = [
  { id: "aries", name: "양자리", symbol: "♈" },
  { id: "taurus", name: "황소자리", symbol: "♉" },
  { id: "gemini", name: "쌍둥이자리", symbol: "♊" },
  { id: "cancer", name: "게자리", symbol: "♋" },
  { id: "leo", name: "사자자리", symbol: "♌" },
  { id: "virgo", name: "처녀자리", symbol: "♍" },
  { id: "libra", name: "천칭자리", symbol: "♎" },
  { id: "scorpio", name: "전갈자리", symbol: "♏" },
  { id: "sagittarius", name: "사수자리", symbol: "♐" },
  { id: "capricorn", name: "염소자리", symbol: "♑" },
  { id: "aquarius", name: "물병자리", symbol: "♒" },
  { id: "pisces", name: "물고기자리", symbol: "♓" },
];

const RULES: AstrologyChartResult["rules"] = {
  zodiac: "tropical",
  longitudeConvention: "apparent-geocentric-ecliptic-of-date",
  lunarCalendar: "kor-lunar@1.7.0",
  ephemeris: { name: "astronomy-engine", version: "2.1.19" },
  unknownTimeSun: "return-only-if-sign-is-stable-for-entire-local-day",
  ascendant: "not-implemented",
};

const KOREA_COUNTRIES = new Set(["대한민국", "한국", "KR", "Korea", "South Korea", "Republic of Korea"]);

class AstrologyInputError extends Error {
  constructor(public readonly code: string, message: string) {
    super(message);
    this.name = "AstrologyInputError";
  }
}

function zodiacSign(longitude: number, includeDegree: boolean): AstrologySign {
  const normalized = ((longitude % 360) + 360) % 360;
  const sign = SIGNS[Math.floor(normalized / 30)];
  return {
    ...sign,
    eclipticLongitudeDegrees: includeDegree ? normalized : null,
  };
}

function nextDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  return `${String(next.getUTCFullYear()).padStart(4, "0")}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-${String(next.getUTCDate()).padStart(2, "0")}`;
}

function normalizeSolarDate(profile: BirthProfile): string {
  if (profile.calendarType !== "solar" && profile.calendarType !== "lunar") {
    throw new AstrologyInputError("invalid_calendar_type", "달력 유형은 양력 또는 음력이어야 합니다.");
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(profile.birthDate);
  if (!match) throw new AstrologyInputError("invalid_birth_date_format", "생년월일은 YYYY-MM-DD 형식이어야 합니다.");
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);

  if (profile.calendarType === "solar") {
    if (profile.isLeapMonth) throw new AstrologyInputError("solar_date_marked_leap", "양력 날짜에는 윤달을 선택할 수 없습니다.");
    if (!SolarTable.isValidDate(year, month, day)) throw new AstrologyInputError("invalid_birth_date", "실제로 존재하는 생년월일을 입력해 주세요.");
    if (!SolarTable.isDateInRange(year, month, day)) throw new AstrologyInputError("calendar_date_out_of_range", "지원하는 달력 자료 범위는 1890년부터 2050년까지입니다.");
    return profile.birthDate;
  }

  if (!LunarCalendar.isValid(year, month, day, profile.isLeapMonth)) {
    throw new AstrologyInputError("invalid_lunar_date", "해당 연도에 존재하는 음력 날짜와 윤달 여부를 선택해 주세요.");
  }
  const solar = LunarCalendar.of(year, month, day, profile.isLeapMonth).toSolar();
  return `${String(solar.year).padStart(4, "0")}-${String(solar.month).padStart(2, "0")}-${String(solar.day).padStart(2, "0")}`;
}

function resolveTimezone(profile: BirthProfile): { timezone: string | null; source: "input" | "country-default" | null } {
  if (profile.timezone) {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: profile.timezone }).format();
      return { timezone: profile.timezone, source: "input" };
    } catch {
      throw new AstrologyInputError("invalid_timezone", "시간대는 Asia/Seoul 같은 유효한 IANA 형식이어야 합니다.");
    }
  }
  if (typeof profile.birthCountry === "string" && KOREA_COUNTRIES.has(profile.birthCountry.trim())) {
    return { timezone: "Asia/Seoul", source: "country-default" };
  }
  return { timezone: null, source: null };
}

function dateTimeToInstant(date: string, hour: number, minute: number, timezone: string): number | null {
  const [year, month, day] = date.split("-").map(Number);
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    calendar: "gregory",
    numberingSystem: "latn",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
  const expected = [year, month, day, hour, minute, 0];
  const naiveUtc = Date.UTC(year, month - 1, day, hour, minute);
  const offsets = new Set<number>();

  for (const deltaHours of [-36, -24, -12, 0, 12, 24, 36]) {
    const probe = naiveUtc + deltaHours * 3_600_000;
    const parts = Object.fromEntries(formatter.formatToParts(new Date(probe)).map((part) => [part.type, Number(part.value)]));
    const displayedAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
    offsets.add(displayedAsUtc - probe);
  }

  const candidates = [...offsets].map((offset) => naiveUtc - offset).filter((candidate) => {
    const parts = Object.fromEntries(formatter.formatToParts(new Date(candidate)).map((part) => [part.type, Number(part.value)]));
    return [parts.year, parts.month, parts.day, parts.hour, parts.minute, parts.second]
      .every((part, index) => part === expected[index]);
  });
  return candidates.length === 1 ? candidates[0] : null;
}

function emptyResult(profile: BirthProfile, code: string, message: string): AstrologyChartResult {
  return {
    status: "rejected",
    input: profile,
    normalizedBirth: { solarDate: null, localDateTime: null, timezone: null, timezoneSource: null },
    chart: { sun: null, moon: null, ascendant: null },
    rules: RULES,
    uncertainty: [],
    validation: { isBirthInfoValid: false, isIndependentlyVerified: false, messages: [message] },
    error: { code, message },
  };
}

export function generateAstrologyChart(profile: BirthProfile): AstrologyChartResult {
  try {
    if (!profile || typeof profile !== "object") throw new AstrologyInputError("invalid_input", "출생정보를 확인할 수 없습니다.");
    const solarDate = normalizeSolarDate(profile);
    const resolvedZone = resolveTimezone(profile);
    if (profile.isBirthTimeUnknown && profile.birthTime) {
      throw new AstrologyInputError("birth_time_conflict", "출생시간을 모름으로 선택했다면 시각 값은 비워 주세요.");
    }
    if (!profile.isBirthTimeUnknown && !profile.birthTime) {
      throw new AstrologyInputError("birth_time_required", "출생시간을 입력하거나 모름을 선택해 주세요.");
    }

    if (profile.birthTime) {
      const { hour24, minute } = profile.birthTime;
      if (!Number.isInteger(hour24) || hour24 < 0 || hour24 > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) {
        throw new AstrologyInputError("invalid_birth_time", "출생 시각은 시 0~23, 분 0~59 사이로 입력해 주세요.");
      }
    }

    const uncertainties: AstrologyChartResult["uncertainty"] = [
      { code: "independent_accuracy_validation_limited", message: "공개 천문력 사례와 일부 대조했지만 전체 날짜 범위의 독립 정확도 검증은 완료되지 않았습니다.", appliesTo: ["sun", "moon"] },
      { code: "ascendant_not_implemented", message: "초기 최소 버전에서는 상승궁을 계산하지 않습니다.", appliesTo: ["ascendant"] },
    ];
    if (resolvedZone.source === "country-default") {
      uncertainties.push({ code: "timezone_inferred_from_country", message: "한국은 단일 시간대이므로 출생 국가를 바탕으로 Asia/Seoul을 적용했습니다.", appliesTo: ["sun", "moon"] });
    }
    if (!resolvedZone.timezone) {
      uncertainties.push({ code: "timezone_unresolved", message: "시간대가 없어 출생 순간을 확정하지 못했습니다. 태양궁과 달궁을 추정하지 않았습니다.", appliesTo: ["sun", "moon"] });
      if (profile.isBirthTimeUnknown) uncertainties.push({ code: "birth_time_unknown", message: "출생시간 미상으로 달궁을 계산하지 않았습니다.", appliesTo: ["moon"] });
      return {
        status: "partial", input: profile,
        normalizedBirth: { solarDate, localDateTime: null, timezone: null, timezoneSource: null },
        chart: { sun: null, moon: null, ascendant: null }, rules: RULES, uncertainty: uncertainties,
        validation: { isBirthInfoValid: false, isIndependentlyVerified: false, messages: ["시간대가 확인되면 태양궁과 달궁을 계산할 수 있습니다."] },
      };
    }

    let sun: AstrologySign | null = null;
    let moon: AstrologySign | null = null;
    let localDateTime: string | null = null;

    if (profile.isBirthTimeUnknown) {
      const start = dateTimeToInstant(solarDate, 0, 0, resolvedZone.timezone);
      const end = dateTimeToInstant(nextDate(solarDate), 0, 0, resolvedZone.timezone);
      if (start === null || end === null) {
        uncertainties.push({ code: "local_time_unresolved", message: "해당 지역의 현지 날짜 시작·종료 시각을 유일하게 정하지 못해 태양궁을 계산하지 않았습니다.", appliesTo: ["sun"] });
      } else {
        const firstLongitude = SunPosition(new Date(start)).elon;
        const lastLongitude = SunPosition(new Date(end - 1)).elon;
        const firstSign = zodiacSign(firstLongitude, false);
        const lastSign = zodiacSign(lastLongitude, false);
        if (firstSign.id === lastSign.id) sun = firstSign;
        else uncertainties.push({ code: "sun_sign_changes_during_local_day", message: "현지 날짜 안에 태양궁 경계가 있어 출생시간 없이는 태양궁을 확정할 수 없습니다.", appliesTo: ["sun"] });
      }
      uncertainties.push({ code: "birth_time_unknown", message: "출생시간 미상으로 달궁과 상승궁은 계산하지 않았습니다.", appliesTo: ["moon", "ascendant"] });
    } else {
      const { hour24, minute } = profile.birthTime!;
      const instant = dateTimeToInstant(solarDate, hour24, minute, resolvedZone.timezone);
      if (instant === null) {
        uncertainties.push({ code: "local_time_unresolved", message: "서머타임 전환 등으로 현지 출생시각을 하나의 실제 시각으로 정할 수 없습니다.", appliesTo: ["sun", "moon"] });
      } else {
        const date = new Date(instant);
        sun = zodiacSign(SunPosition(date).elon, true);
        moon = zodiacSign(EclipticGeoMoon(date).lon, true);
        localDateTime = `${solarDate}T${String(hour24).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
      }
    }

    const status = sun && moon ? "complete" : "partial";
    return {
      status,
      input: profile,
      normalizedBirth: { solarDate, localDateTime, timezone: resolvedZone.timezone, timezoneSource: resolvedZone.source },
      chart: { sun, moon, ascendant: null },
      rules: RULES,
      uncertainty: uncertainties,
      validation: {
        isBirthInfoValid: !uncertainties.some(({ code }) => code === "local_time_unresolved"),
        isIndependentlyVerified: false,
        messages: uncertainties.some(({ code }) => code === "local_time_unresolved")
          ? ["출생 시각을 유일한 실제 순간으로 확정할 수 없습니다."]
          : ["천문 계산 결과는 구조 검사 및 일부 외부 자료 대조를 거쳤으며, 전체 입력 범위의 독립 검증은 진행 중입니다."],
      },
    };
  } catch (error) {
    if (error instanceof AstrologyInputError) return emptyResult(profile, error.code, error.message);
    return emptyResult(profile, "astrology_calculation_failed", "천체 위치를 계산하지 못했습니다. 출생정보와 지원 범위를 확인해 주세요.");
  }
}
