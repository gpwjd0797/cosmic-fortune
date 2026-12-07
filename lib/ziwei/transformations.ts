import { FOUR_TRANSFORMATIONS, TRANSFORMATION_LABELS, TRANSFORMATION_TYPES } from "./rules";
import { locateTransformationPlacements, MAIN_STARS, SUPPORTING_STARS } from "./main-stars";
import { findStemIndex } from "./ganzhi";
import type { EngineChartData } from "./palaces";
import type { MainStarPlacement, TransformationPlacement } from "./types";

export function transformationsForYearStem(stemHanja: string, stars: MainStarPlacement[], data?: EngineChartData): TransformationPlacement[] {
  const targets = FOUR_TRANSFORMATIONS[stemHanja];
  if (!targets) throw new Error(`사화표에 없는 천간입니다: ${stemHanja}`);
  if (!data) return targets.map((hanja, index) => {
    const star = MAIN_STARS.find((item) => item.hanja === hanja) ?? SUPPORTING_STARS[hanja];
    if (!star) throw new Error(`사화 대상 별을 찾을 수 없습니다: ${hanja}`);
    return { type: TRANSFORMATION_TYPES[index], label: TRANSFORMATION_LABELS[TRANSFORMATION_TYPES[index]], star: { id: star.id, hanja, hangul: star.hangul }, palaceIndex: null, palaceName: null };
  });
  findStemIndex(stemHanja);
  return locateTransformationPlacements(targets, stars, data, TRANSFORMATION_LABELS as unknown as readonly [string, string, string, string], TRANSFORMATION_TYPES);
}
