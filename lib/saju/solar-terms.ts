import { Lunar, type Solar } from "lunar-typescript";
import { parseSajuSolarDate } from "./calendar";

export const SAJU_JIE_NAMES = ["입춘", "경칩", "청명", "입하", "망종", "소서", "입추", "백로", "한로", "입동", "대설", "소한"] as const;
export type SajuJieName = (typeof SAJU_JIE_NAMES)[number];

const LIBRARY_TERM_NAMES: Record<SajuJieName, string> = {
  입춘: "立春", 경칩: "惊蛰", 청명: "清明", 입하: "立夏", 망종: "芒种", 소서: "小暑",
  입추: "立秋", 백로: "白露", 한로: "寒露", 입동: "立冬", 대설: "大雪", 소한: "小寒",
};

export interface SajuJieEvent {
  name: SajuJieName;
  monthIndex: number;
  instant: number;
  kstMinute: string;
}

const MINUTE_MS = 60_000;
const CHINA_STANDARD_OFFSET_MS = 8 * 60 * MINUTE_MS;
const KOREA_STANDARD_OFFSET_MS = 9 * 60 * MINUTE_MS;

function solarToMinuteInstant(solar: Solar): number {
  // lunar-typescript represents its solar-term table in UTC+08:00 local wall time.
  // Convert to an instant, then round to KASI's published minute precision.
  const instant = Date.UTC(solar.getYear(), solar.getMonth() - 1, solar.getDay(), solar.getHour(), solar.getMinute(), solar.getSecond()) - CHINA_STANDARD_OFFSET_MS;
  return Math.round(instant / MINUTE_MS) * MINUTE_MS;
}

function toKstMinute(instant: number): string {
  return new Date(instant + KOREA_STANDARD_OFFSET_MS).toISOString().slice(0, 16);
}

export function getJieEventsForYear(year: number): SajuJieEvent[] {
  if (!Number.isInteger(year) || year < 1889 || year > 2051) {
    throw new RangeError("지원하는 절기 계산 범위는 1890년부터 2050년까지입니다.");
  }
  const table = Lunar.fromYmd(year, 1, 1).getJieQiTable();
  return SAJU_JIE_NAMES.map((name, monthIndex) => {
    const solar = table[LIBRARY_TERM_NAMES[name]];
    if (!solar) throw new Error(`${year}년 ${name} 절기 자료를 찾을 수 없습니다.`);
    const instant = solarToMinuteInstant(solar);
    return { name, monthIndex, instant, kstMinute: toKstMinute(instant) };
  });
}

export function getJieEventsAroundYear(year: number): SajuJieEvent[] {
  return [year - 1, year, year + 1].flatMap(getJieEventsForYear).sort((a, b) => a.instant - b.instant);
}

export function getKstCivilDateAtInstant(instant: number): string {
  return new Date(instant + KOREA_STANDARD_OFFSET_MS).toISOString().slice(0, 10);
}

export function getKoreanLocalInstant(date: string, hour: number, minute: number, timezoneId = "Asia/Seoul"): number {
  const { year, month, day } = parseSajuSolarDate(date);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new RangeError("시각은 0~23시, 0~59분 사이의 정수여야 합니다.");
  }
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezoneId,
    calendar: "gregory",
    numberingSystem: "latn",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
  const expected = [year, month, day, hour, minute, 0];
  const naive = Date.UTC(year, month - 1, day, hour, minute);
  const offsets = new Set<number>();
  for (const deltaHours of [-36, -24, -12, 0, 12, 24, 36]) {
    const probe = naive + deltaHours * 3_600_000;
    const parts = Object.fromEntries(formatter.formatToParts(new Date(probe)).map((part) => [part.type, Number(part.value)]));
    const renderedAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
    offsets.add(renderedAsUtc - probe);
  }
  const candidates = [...offsets].map((offset) => naive - offset).filter((candidate) => {
    const parts = Object.fromEntries(formatter.formatToParts(new Date(candidate)).map((part) => [part.type, Number(part.value)]));
    return [parts.year, parts.month, parts.day, parts.hour, parts.minute, parts.second].every((part, index) => part === expected[index]);
  });
  if (candidates.length !== 1) throw new RangeError("출생 현지 시각을 하나의 실제 시각으로 확정할 수 없습니다.");
  return candidates[0];
}

export function getKstProbeInstant(date: string, hour: number, minute: number): number {
  // The initial Saju release supports Korean birth records interpreted as KST.
  const { year, month, day } = parseSajuSolarDate(date);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) throw new RangeError("잘못된 시각입니다.");
  return Date.UTC(year, month - 1, day, hour, minute) - KOREA_STANDARD_OFFSET_MS;
}

