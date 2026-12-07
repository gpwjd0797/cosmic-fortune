import { EARTHLY_BRANCHES_HANJA, EARTHLY_BRANCHES_HANGUL, HEAVENLY_STEMS_HANJA, HEAVENLY_STEMS_HANGUL, findBranchIndex } from "./ganzhi";
import type { EarthlyBranchIndex, PalacePosition } from "./types";

export interface EngineStar { name: string; type: string; mutagen?: string }
export interface EnginePalace {
  index: number; name: string; isBodyPalace: boolean; heavenlyStem: string; earthlyBranch: string;
  majorStars: EngineStar[]; minorStars: EngineStar[]; adjectiveStars: EngineStar[];
}
export interface EngineChartData {
  solarDate: string;
  rawDates: { lunarDate: { lunarYear: number; lunarMonth: number; lunarDay: number; isLeap: boolean } };
  earthlyBranchOfSoulPalace: string; earthlyBranchOfBodyPalace: string; fiveElementsClass: string;
  palaces: EnginePalace[];
}

const PALACES: Readonly<Record<string, { code: string; label: string }>> = {
  명궁: { code: "life", label: "명궁" }, 형제: { code: "siblings", label: "형제궁" },
  부처: { code: "spouse", label: "부처궁" }, 자녀: { code: "children", label: "자녀궁" },
  재백: { code: "wealth", label: "재백궁" }, 질액: { code: "health", label: "질액궁" },
  천이: { code: "travel", label: "천이궁" }, 노복: { code: "friends", label: "노복궁" },
  관록: { code: "career", label: "관록궁" }, 전택: { code: "property", label: "전택궁" },
  복덕: { code: "fortune", label: "복덕궁" }, 부모: { code: "parents", label: "부모궁" },
};

export function toBranchHangul(branch: string): { hanja: string; hangul: string; index: EarthlyBranchIndex } {
  const index = findBranchIndex(branch);
  return { hanja: EARTHLY_BRANCHES_HANJA[index], hangul: EARTHLY_BRANCHES_HANGUL[index], index };
}

export function toStemHangul(stem: string): { hanja: string; hangul: string } {
  const index = HEAVENLY_STEMS_HANJA.indexOf(stem as (typeof HEAVENLY_STEMS_HANJA)[number]) >= 0
    ? HEAVENLY_STEMS_HANJA.indexOf(stem as (typeof HEAVENLY_STEMS_HANJA)[number])
    : HEAVENLY_STEMS_HANGUL.indexOf(stem as (typeof HEAVENLY_STEMS_HANGUL)[number]);
  if (index < 0) throw new Error(`알 수 없는 천간입니다: ${stem}`);
  return { hanja: HEAVENLY_STEMS_HANJA[index], hangul: HEAVENLY_STEMS_HANGUL[index] };
}

export function normalizePalaces(data: EngineChartData): { palaces: PalacePosition[]; lifePalace: PalacePosition; bodyPalace: PalacePosition } {
  if (data.palaces.length !== 12) throw new Error("명반에는 12궁이 있어야 합니다.");
  const palaces = data.palaces.map((palace) => {
    const branch = toBranchHangul(palace.earthlyBranch);
    const definition = PALACES[palace.name];
    if (!definition) throw new Error(`알 수 없는 궁 이름입니다: ${palace.name}`);
    return {
      index: branch.index, branch: { hanja: branch.hanja, hangul: branch.hangul }, palace: definition,
      heavenlyStem: toStemHangul(palace.heavenlyStem), isLifePalace: palace.name === "명궁", isBodyPalace: palace.isBodyPalace,
    } satisfies PalacePosition;
  });
  if (new Set(palaces.map((palace) => palace.index)).size !== 12) throw new Error("12궁의 지지 배치가 중복되거나 빠져 있습니다.");
  const lifeBranch = findBranchIndex(data.earthlyBranchOfSoulPalace);
  const bodyBranch = findBranchIndex(data.earthlyBranchOfBodyPalace);
  const lifePalace = palaces.find((palace) => palace.index === lifeBranch);
  const bodyPalace = palaces.find((palace) => palace.index === bodyBranch);
  if (!lifePalace || !bodyPalace || !lifePalace.isLifePalace || !bodyPalace.isBodyPalace) throw new Error("명궁 또는 신궁의 위치가 궁 배치와 일치하지 않습니다.");
  return { palaces, lifePalace, bodyPalace };
}
