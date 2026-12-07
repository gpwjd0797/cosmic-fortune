import type { MainStarPlacement, TransformationPlacement } from "./types";
import { toBranchHangul, type EngineChartData } from "./palaces";

export const MAIN_STARS = [
  { id: "ziwei", hanja: "紫微", hangul: "자미" }, { id: "tianji", hanja: "天機", hangul: "천기" },
  { id: "taiyang", hanja: "太陽", hangul: "태양" }, { id: "wuqu", hanja: "武曲", hangul: "무곡" },
  { id: "tiantong", hanja: "天同", hangul: "천동" }, { id: "lianzhen", hanja: "廉貞", hangul: "염정" },
  { id: "tianfu", hanja: "天府", hangul: "천부" }, { id: "taiyin", hanja: "太陰", hangul: "태음" },
  { id: "tanlang", hanja: "貪狼", hangul: "탐랑" }, { id: "jumen", hanja: "巨門", hangul: "거문" },
  { id: "tianxiang", hanja: "天相", hangul: "천상" }, { id: "tianliang", hanja: "天梁", hangul: "천량" },
  { id: "qisha", hanja: "七殺", hangul: "칠살" }, { id: "pojun", hanja: "破軍", hangul: "파군" },
] as const;
const STAR_BY_HANGUL = new Map<string, (typeof MAIN_STARS)[number]>(MAIN_STARS.map((star) => [star.hangul, star]));
const STAR_BY_HANJA = new Map<string, (typeof MAIN_STARS)[number]>(MAIN_STARS.map((star) => [star.hanja, star]));

export function normalizeMainStars(data: EngineChartData): MainStarPlacement[] {
  const found: MainStarPlacement[] = [];
  for (const palace of data.palaces) {
    const branch = toBranchHangul(palace.earthlyBranch);
    for (const raw of palace.majorStars) {
      const star = STAR_BY_HANGUL.get(raw.name) ?? STAR_BY_HANJA.get(raw.name);
      if (star) found.push({ id: star.id, name: { hanja: star.hanja, hangul: star.hangul }, palaceIndex: branch.index, palaceName: palace.name });
    }
  }
  if (found.length !== 14 || new Set(found.map(({ id }) => id)).size !== 14) throw new Error("14주성 배치 데이터가 완전하지 않습니다.");
  return found;
}

export function locateStar(starHanja: string, stars: MainStarPlacement[]): MainStarPlacement | undefined {
  return stars.find((star) => star.name.hanja === starHanja);
}

export const SUPPORTING_STARS: Readonly<Record<string, { id: string; hangul: string }>> = {
  文昌: { id: "wenchang", hangul: "문창" }, 文曲: { id: "wenqu", hangul: "문곡" },
  右弼: { id: "youbi", hangul: "우필" }, 左輔: { id: "zuofu", hangul: "좌보" },
};

export function locateTransformationPlacements(
  targets: readonly [string, string, string, string],
  stars: MainStarPlacement[],
  data: EngineChartData,
  labels: readonly [string, string, string, string],
  ids: readonly ["huaLu", "huaQuan", "huaKe", "huaJi"],
): TransformationPlacement[] {
  return targets.map((hanja, index) => {
    const star = STAR_BY_HANJA.get(hanja) ?? SUPPORTING_STARS[hanja];
    if (!star) throw new Error(`사화 대상 별을 찾을 수 없습니다: ${hanja}`);
    const placement = locateStar(hanja, stars) ?? data.palaces.find((palace) =>
      [...palace.majorStars, ...palace.minorStars, ...palace.adjectiveStars].some((candidate) => candidate.name === star.hangul),
    );
    return {
      type: ids[index], label: labels[index], star: { id: star.id, hanja, hangul: star.hangul },
      palaceIndex: placement ? ("palaceIndex" in placement ? placement.palaceIndex : toBranchHangul(placement.earthlyBranch).index) : null,
      palaceName: placement ? ("palaceName" in placement ? placement.palaceName : placement.name) : null,
    };
  });
}
