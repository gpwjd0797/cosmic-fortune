import { astro } from "iztro";
import type { BirthProfile } from "../../types/birth-profile";
import { getCalendarDisagreement, isKoreanCalendarJurisdiction, normalizeBirthDate, ZiweiInputError } from "./calendar";
import { parseGanzhi } from "./ganzhi";
import { parseFiveElementsBureau } from "./five-elements";
import { normalizeMajorLimits } from "./major-limits";
import { normalizeMainStars } from "./main-stars";
import { normalizePalaces, type EngineChartData } from "./palaces";
import { describeAppliedRules } from "./rules";
import { transformationsForYearStem } from "./transformations";
import type { ZiweiChartCore, ZiweiChartResult, Uncertainty } from "./types";
import { toZiweiTimeIndex } from "./time";

const emptyCore = (): ZiweiChartCore => ({
  lunarBirthDate: null, birthYearGanzhi: null, lifePalace: null, bodyPalace: null, fiveElementsBureau: null,
  palaces: [], mainStars: [], transformations: [], majorLimits: { direction: null, startAge: null, periods: [] },
});

function invalidResult(profile: BirthProfile, code: string, message: string): ZiweiChartResult {
  return {
    status: "rejected", input: profile, solarBirthDate: null, chart: emptyCore(), rules: describeAppliedRules(profile.calendarType), uncertainty: [],
    validation: { isStructurallyValid: false, isIndependentlyChartVerified: false, messages: [message] }, error: { code, message },
  };
}

function validateInput(profile: BirthProfile): void {
  if (typeof profile.birthCountry !== "string" || !profile.birthCountry.trim() || typeof profile.birthCity !== "string" || !profile.birthCity.trim()) {
    throw new ZiweiInputError("birthplace_required", "출생 국가와 도시를 입력해 주세요.");
  }
  if (profile.isBirthTimeUnknown && profile.birthTime !== null && profile.birthTime !== undefined) throw new ZiweiInputError("birth_time_conflict", "출생시간을 모름으로 선택했다면 시각 값이 함께 전달되면 안 됩니다.");
  if (!profile.isBirthTimeUnknown && !profile.birthTime) throw new ZiweiInputError("birth_time_required", "출생시간을 입력하거나 모름을 선택해 주세요.");
  if (!profile.isBirthTimeUnknown && profile.birthTime && (
    !Number.isInteger(profile.birthTime.hour24) || profile.birthTime.hour24 < 0 || profile.birthTime.hour24 > 23 ||
    !Number.isInteger(profile.birthTime.minute) || profile.birthTime.minute < 0 || profile.birthTime.minute > 59
  )) throw new ZiweiInputError("invalid_birth_time", "출생 시각의 시는 0~23, 분은 0~59 사이의 정수로 입력해 주세요.");
  if ((profile.latitude === null) !== (profile.longitude === null)) throw new ZiweiInputError("partial_coordinates", "위도와 경도는 확인된 경우 둘 다 함께 전달해야 합니다.");
  if (profile.latitude !== null && (!Number.isFinite(profile.latitude) || profile.latitude < -90 || profile.latitude > 90)) throw new ZiweiInputError("invalid_latitude", "위도 값이 올바르지 않습니다.");
  if (profile.longitude !== null && (!Number.isFinite(profile.longitude) || profile.longitude < -180 || profile.longitude > 180)) throw new ZiweiInputError("invalid_longitude", "경도 값이 올바르지 않습니다.");
  if (profile.timezone) {
    try { new Intl.DateTimeFormat("en-US", { timeZone: profile.timezone }).format(); }
    catch { throw new ZiweiInputError("invalid_timezone", "시간대 정보가 올바르지 않습니다."); }
  }
}

function isFuture(date: string): boolean {
  const [year, month, day] = date.split("-").map(Number);
  const utcDate = Date.UTC(year, month - 1, day);
  const now = new Date();
  return utcDate > Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
}

function makeEngineChart(solarDate: string, timeIndex: number, gender: "male" | "female") {
  return astro.withOptions({
    type: "solar", dateStr: solarDate, timeIndex, gender, fixLeap: true, language: "ko-KR",
    config: { algorithm: "default", yearDivide: "normal", dayDivide: "current", ageDivide: "normal" },
  });
}

function sameGenderIndependentChart(a: EngineChartData, b: EngineChartData): boolean {
  return a.earthlyBranchOfSoulPalace === b.earthlyBranchOfSoulPalace &&
    a.earthlyBranchOfBodyPalace === b.earthlyBranchOfBodyPalace && a.fiveElementsClass === b.fiveElementsClass &&
    JSON.stringify(a.palaces.map(({ name, heavenlyStem, earthlyBranch, majorStars, minorStars, adjectiveStars }) => ({ name, heavenlyStem, earthlyBranch, majorStars, minorStars, adjectiveStars }))) ===
    JSON.stringify(b.palaces.map(({ name, heavenlyStem, earthlyBranch, majorStars, minorStars, adjectiveStars }) => ({ name, heavenlyStem, earthlyBranch, majorStars, minorStars, adjectiveStars })));
}

function baseUncertainty(profile: BirthProfile, calendar: ReturnType<typeof normalizeBirthDate>, timeIndex?: number): Uncertainty[] {
  const result: Uncertainty[] = [
    { code: "chart_rules_not_independently_verified", message: "계산 결과의 구조는 검사했지만 독립된 전문가 명반과 대조하지 않았습니다." },
    { code: "true_solar_time_not_applied", message: "진태양시 보정을 적용하지 않았습니다. 입력된 출생지 현지 시각 기준입니다." },
  ];
  if (!profile.timezone) result.push({ code: "birthplace_timezone_unresolved", message: "출생지 시간대가 확인되지 않아 시간대 변환이나 검증은 하지 않았습니다." });
  if (!isKoreanCalendarJurisdiction(profile.birthCountry)) result.push({ code: "foreign_calendar_jurisdiction", message: "음양력 기준 데이터는 한국천문연구원 기반 한국 달력입니다. 한국 외 출생지의 현지 달력 경계는 별도 확인이 필요합니다." });
  if (calendar.lunarDate.isLeapMonth) result.push({ code: "leap_month_school_convention", message: "윤달은 iztro의 fixLeap 규칙에 따라 초하루부터 15일까지 해당 월, 16일부터 다음 달로 배정했습니다. 다른 학파 규칙과 다를 수 있습니다." });
  if (timeIndex === 12) result.push({ code: "late_zi_day_boundary_convention", message: "23시대 야자시는 입력한 양력 날짜를 유지하는 설정을 적용했습니다. 날짜를 다음 날로 넘기는 학파와 다를 수 있습니다." });
  return result;
}

export function generateZiweiChart(profile: BirthProfile): ZiweiChartResult {
  try {
    validateInput(profile);
    const normalized = normalizeBirthDate(profile);
    if (isFuture(normalized.solarDate)) throw new ZiweiInputError("future_birth_date", "미래 날짜는 출생일로 사용할 수 없습니다.");
    const yearGanzhi = parseGanzhi(normalized.birthYearGanzhiHangul, normalized.birthYearGanzhiHanja);
    const rules = describeAppliedRules(profile.calendarType);

    if (profile.isBirthTimeUnknown) {
      const uncertainty = baseUncertainty(profile, normalized);
      uncertainty.unshift({ code: "birth_time_unknown", message: "출생시간을 모르는 상태입니다. 명궁·신궁·오행국·궁위별 별 위치와 대운은 계산하지 않았습니다." });
      if (!profile.gender || profile.gender === "unspecified") uncertainty.push({ code: "gender_unknown", message: "성별을 선택하지 않아 성별에 따라 달라지는 대운 방향은 계산하지 않았습니다." });
      return {
        status: "partial", input: profile, solarBirthDate: normalized.solarDate,
        chart: { ...emptyCore(), lunarBirthDate: normalized.lunarDate, birthYearGanzhi: yearGanzhi, transformations: transformationsForYearStem(yearGanzhi.stem.hanja, []) },
        rules, uncertainty, validation: { isStructurallyValid: true, isIndependentlyChartVerified: false, messages: ["시간에 의존하지 않는 달력과 연간지 정보만 제공합니다."] },
      };
    }

    const timeIndex = toZiweiTimeIndex(profile.birthTime!);
    const first = makeEngineChart(normalized.solarDate, timeIndex, profile.gender === "female" ? "female" : "male");
    const firstData = first.toJSON() as unknown as EngineChartData;
    if (getCalendarDisagreement(normalized.lunarDate, firstData.rawDates.lunarDate)) {
      const uncertainty = baseUncertainty(profile, normalized, timeIndex);
      uncertainty.push({ code: "calendar_library_disagreement", message: "KASI 기반 달력 변환과 iztro의 음력 결과가 달라 궁·별 배치를 제공하지 않습니다." });
      return {
        status: "partial", input: profile, solarBirthDate: normalized.solarDate,
        chart: { ...emptyCore(), lunarBirthDate: normalized.lunarDate, birthYearGanzhi: yearGanzhi, transformations: transformationsForYearStem(yearGanzhi.stem.hanja, []) },
        rules, uncertainty, validation: { isStructurallyValid: true, isIndependentlyChartVerified: false, messages: ["날짜 변환 결과가 일치하지 않아 시간 기반 명반 계산을 보류했습니다."] },
      };
    }

    let data = firstData;
    let astrolabe = first;
    if (!profile.gender || profile.gender === "unspecified") {
      const other = makeEngineChart(normalized.solarDate, timeIndex, "female");
      const otherData = other.toJSON() as unknown as EngineChartData;
      if (!sameGenderIndependentChart(firstData, otherData)) {
        const uncertainty = baseUncertainty(profile, normalized, timeIndex);
        uncertainty.push({ code: "gender_unknown", message: "성별 미선택 상태에서 성별별 명반을 비교했을 때 공통 결과를 확정하지 못했습니다." });
        return { status: "partial", input: profile, solarBirthDate: normalized.solarDate, chart: { ...emptyCore(), lunarBirthDate: normalized.lunarDate, birthYearGanzhi: yearGanzhi, transformations: transformationsForYearStem(yearGanzhi.stem.hanja, []) }, rules, uncertainty, validation: { isStructurallyValid: true, isIndependentlyChartVerified: false, messages: ["성별에 독립적인 항목만 반환할 수 없어 명반 배치를 보류했습니다."] } };
      }
      data = firstData;
      astrolabe = first;
    }

    const { palaces, lifePalace, bodyPalace } = normalizePalaces(data);
    const mainStars = normalizeMainStars(data);
    const transformations = transformationsForYearStem(yearGanzhi.stem.hanja, mainStars, data);
    const bureau = parseFiveElementsBureau(data.fiveElementsClass);
    const limits = profile.gender && profile.gender !== "unspecified"
      ? normalizeMajorLimits(astrolabe.decadalList() as unknown as Parameters<typeof normalizeMajorLimits>[0], profile.gender, yearGanzhi.stem.polarity, palaces)
      : { direction: null, startAge: null, periods: [] };
    const uncertainty = baseUncertainty(profile, normalized, timeIndex);
    if (!profile.gender || profile.gender === "unspecified") uncertainty.push({ code: "major_limit_requires_gender", message: "성별 미선택 상태에서는 대운 방향과 대운 구간을 계산하지 않았습니다." });
    const status = uncertainty.some(({ code }) => ["birthplace_timezone_unresolved", "foreign_calendar_jurisdiction", "gender_unknown", "major_limit_requires_gender"].includes(code)) ? "partial" : "complete";
    return {
      status, input: profile, solarBirthDate: normalized.solarDate,
      chart: { lunarBirthDate: normalized.lunarDate, birthYearGanzhi: yearGanzhi, lifePalace, bodyPalace, fiveElementsBureau: bureau, palaces, mainStars, transformations, majorLimits: limits },
      rules, uncertainty, validation: { isStructurallyValid: true, isIndependentlyChartVerified: false, messages: ["12궁·14주성·사화·대운 데이터의 구조를 확인했습니다. 독립 명반 대조는 완료되지 않았습니다."] },
    };
  } catch (error) {
    if (error instanceof ZiweiInputError) return invalidResult(profile, error.code, error.message);
    return invalidResult(profile, "chart_generation_failed", error instanceof Error ? error.message : "명반 생성 중 알 수 없는 오류가 발생했습니다.");
  }
}
