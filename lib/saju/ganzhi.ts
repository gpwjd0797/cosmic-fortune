import type { SajuBranch, SajuBranchHanja, SajuElement, SajuPillar, SajuPolarity, SajuStem, SajuStemHanja } from "./types";

export const STEMS_HANJA = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const satisfies readonly SajuStemHanja[];
export const STEMS_HANGUL = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"] as const;
export const BRANCHES_HANJA = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const satisfies readonly SajuBranchHanja[];
export const BRANCHES_HANGUL = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"] as const;

const STEM_ELEMENTS: readonly SajuElement[] = ["wood", "wood", "fire", "fire", "earth", "earth", "metal", "metal", "water", "water"];
const BRANCH_ELEMENTS: readonly SajuElement[] = ["water", "earth", "wood", "wood", "earth", "fire", "fire", "earth", "metal", "metal", "earth", "water"];

function positiveModulo(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

export function makeStem(index: number): SajuStem {
  const normalized = positiveModulo(index, 10);
  return {
    index: normalized,
    hanja: STEMS_HANJA[normalized],
    hangul: STEMS_HANGUL[normalized],
    polarity: normalized % 2 === 0 ? "yang" : "yin",
    element: STEM_ELEMENTS[normalized],
  };
}

export function makeBranch(index: number): SajuBranch {
  const normalized = positiveModulo(index, 12);
  return {
    index: normalized,
    hanja: BRANCHES_HANJA[normalized],
    hangul: BRANCHES_HANGUL[normalized],
    polarity: normalized % 2 === 0 ? "yang" : "yin",
    element: BRANCH_ELEMENTS[normalized],
  };
}

export function makePillar(stemIndex: number, branchIndex: number): SajuPillar {
  const stem = makeStem(stemIndex);
  const branch = makeBranch(branchIndex);
  if (stem.index % 2 !== branch.index % 2) throw new RangeError("천간과 지지의 음양 조합이 60갑자 순환에 맞지 않습니다.");
  return {
    stem,
    branch,
    text: { hanja: `${stem.hanja}${branch.hanja}`, hangul: `${stem.hangul}${branch.hangul}` },
  };
}

export function ganzhiAtCycleIndex(index: number): SajuPillar {
  const normalized = positiveModulo(index, 60);
  return makePillar(normalized % 10, normalized % 12);
}

export function yearPillar(effectiveSolarYear: number): SajuPillar {
  // 1984 after Li Chun is 甲子年, cycle index 0.
  return ganzhiAtCycleIndex(effectiveSolarYear - 1984);
}

export function monthPillar(yearStemIndex: number, monthIndexFromYin: number): SajuPillar {
  // Five-tiger rule: the 寅月 stem starts 丙戊庚壬甲 for 甲/己, 乙/庚, 丙/辛, 丁/壬, 戊/癸 years.
  const yinMonthStemStart = [2, 4, 6, 8, 0][yearStemIndex % 5];
  return makePillar(yinMonthStemStart + monthIndexFromYin, 2 + monthIndexFromYin);
}

export function sexagenaryDayIndex(year: number, month: number, day: number): number {
  const julianDayNumber = Math.floor(Date.UTC(year, month - 1, day) / 86_400_000) + 2_440_588;
  // KASI's 2026-12-01 calendar identifies the day as 己酉 (cycle index 45).
  return positiveModulo(julianDayNumber + 49, 60);
}

export function dayPillar(year: number, month: number, day: number): SajuPillar {
  return ganzhiAtCycleIndex(sexagenaryDayIndex(year, month, day));
}

export function hourBranchIndex(hour24: number): number {
  if (!Number.isInteger(hour24) || hour24 < 0 || hour24 > 23) throw new RangeError("시간은 0~23 사이의 정수여야 합니다.");
  return Math.floor(((hour24 + 1) % 24) / 2);
}

export function hourPillar(dayStemIndex: number, hour24: number): SajuPillar {
  // 子-hour starts 甲/丙/戊/庚/壬 for 甲己/乙庚/丙辛/丁壬/戊癸 day stems.
  const ziHourStemStart = (dayStemIndex % 5) * 2;
  const branchIndex = hourBranchIndex(hour24);
  return makePillar(ziHourStemStart + branchIndex, branchIndex);
}

export function shiftSolarDate(date: string, offsetDays: number): { year: number; month: number; day: number } {
  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + offsetDays));
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1, day: shifted.getUTCDate() };
}

export function getPolarity(index: number): SajuPolarity {
  return positiveModulo(index, 2) === 0 ? "yang" : "yin";
}
