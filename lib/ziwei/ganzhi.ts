import type { Ganzhi, HeavenlyStemIndex, EarthlyBranchIndex } from "./types";

export const HEAVENLY_STEMS_HANJA = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
export const HEAVENLY_STEMS_HANGUL = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"] as const;
export const EARTHLY_BRANCHES_HANJA = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;
export const EARTHLY_BRANCHES_HANGUL = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"] as const;

export function parseGanzhi(hangul: string, hanja: string): Ganzhi {
  if ([...hangul].length !== 2 || [...hanja].length !== 2) throw new Error("간지 데이터 형식이 올바르지 않습니다.");
  const stemIndex = HEAVENLY_STEMS_HANGUL.indexOf(hangul[0] as (typeof HEAVENLY_STEMS_HANGUL)[number]);
  const branchIndex = EARTHLY_BRANCHES_HANGUL.indexOf(hangul[1] as (typeof EARTHLY_BRANCHES_HANGUL)[number]);
  if (stemIndex < 0 || branchIndex < 0 || HEAVENLY_STEMS_HANJA[stemIndex] !== hanja[0] || EARTHLY_BRANCHES_HANJA[branchIndex] !== hanja[1]) {
    throw new Error("간지의 한글과 한자 데이터가 일치하지 않습니다.");
  }
  return {
    stemIndex: stemIndex as HeavenlyStemIndex,
    branchIndex: branchIndex as EarthlyBranchIndex,
    stem: { hanja: hanja[0], hangul: hangul[0], polarity: stemIndex % 2 === 0 ? "yang" : "yin" },
    branch: { hanja: hanja[1], hangul: hangul[1] },
    text: { hanja, hangul },
  };
}

export function findStemIndex(stemHanja: string): HeavenlyStemIndex {
  const index = HEAVENLY_STEMS_HANJA.indexOf(stemHanja as (typeof HEAVENLY_STEMS_HANJA)[number]);
  if (index < 0) throw new Error(`알 수 없는 천간입니다: ${stemHanja}`);
  return index as HeavenlyStemIndex;
}

export function findBranchIndex(branch: string): EarthlyBranchIndex {
  const index = EARTHLY_BRANCHES_HANGUL.indexOf(branch as (typeof EARTHLY_BRANCHES_HANGUL)[number]);
  if (index < 0) throw new Error(`알 수 없는 지지입니다: ${branch}`);
  return index as EarthlyBranchIndex;
}
