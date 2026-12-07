import type {
  SajuCoreAnalysis,
  SajuElement,
  SajuHiddenStemRole,
  SajuPillarName,
  SajuPillar,
  SajuStem,
  SajuTenGod,
} from "./types";
import { makeStem } from "./ganzhi";

type HiddenStemDefinition = readonly [stemIndex: number, role: SajuHiddenStemRole];

/**
 * Basic, unweighted hidden-stem table used for display and relationship labels.
 * Role order is a presentation convention; it does not encode seasonal strength.
 */
const HIDDEN_STEMS_BY_BRANCH: Record<number, readonly HiddenStemDefinition[]> = {
  0: [[9, "main"]],
  1: [[5, "main"], [9, "secondary"], [7, "residual"]],
  2: [[0, "main"], [2, "secondary"], [4, "residual"]],
  3: [[1, "main"]],
  4: [[4, "main"], [1, "secondary"], [9, "residual"]],
  5: [[2, "main"], [4, "secondary"], [6, "residual"]],
  6: [[3, "main"], [5, "secondary"]],
  7: [[5, "main"], [3, "secondary"], [1, "residual"]],
  8: [[6, "main"], [8, "secondary"], [4, "residual"]],
  9: [[7, "main"]],
  10: [[4, "main"], [7, "secondary"], [3, "residual"]],
  11: [[8, "main"], [0, "secondary"]],
};

const PILLAR_ORDER: readonly SajuPillarName[] = ["year", "month", "day", "hour"];
const ELEMENT_GENERATED_BY: Record<SajuElement, SajuElement> = {
  wood: "water",
  fire: "wood",
  earth: "fire",
  metal: "earth",
  water: "metal",
};
const ELEMENT_CONTROLS: Record<SajuElement, SajuElement> = {
  wood: "earth",
  fire: "metal",
  earth: "water",
  metal: "wood",
  water: "fire",
};

function emptyCounts(): Record<SajuElement, number> {
  return { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
}

function tenGod(dayMaster: SajuStem, other: SajuStem): SajuTenGod {
  const samePolarity = dayMaster.polarity === other.polarity;

  if (dayMaster.element === other.element) return samePolarity ? "비견" : "겁재";
  if (other.element === ELEMENT_GENERATED_BY[dayMaster.element]) return samePolarity ? "편인" : "정인";
  if (dayMaster.element === ELEMENT_GENERATED_BY[other.element]) return samePolarity ? "식신" : "상관";
  if (ELEMENT_CONTROLS[dayMaster.element] === other.element) return samePolarity ? "편재" : "정재";
  return samePolarity ? "편관" : "정관";
}

function analyzePillar(pillar: SajuPillar, dayMaster: SajuStem, pillarName: SajuPillarName) {
  const hiddenStems = (HIDDEN_STEMS_BY_BRANCH[pillar.branch.index] ?? []).map(([stemIndex, role]) => {
    const stem = makeStem(stemIndex);
    return { stem, role, tenGod: tenGod(dayMaster, stem) };
  });

  return {
    visibleStemTenGod: pillarName === "day" ? "일간" as const : tenGod(dayMaster, pillar.stem),
    hiddenStems,
  };
}

export function analyzeSajuCore(
  pillars: Record<SajuPillarName, SajuPillar | null>,
  dayMaster: SajuStem | null,
): SajuCoreAnalysis | null {
  if (!dayMaster) return null;

  const visible = emptyCounts();
  const hidden = emptyCounts();
  const analyzedPillars: SajuCoreAnalysis["pillars"] = {
    year: null,
    month: null,
    day: null,
    hour: null,
  };
  let visibleCharacterCount = 0;
  let hiddenStemCount = 0;

  for (const name of PILLAR_ORDER) {
    const pillar = pillars[name];
    if (!pillar) continue;

    visible[pillar.stem.element] += 1;
    visible[pillar.branch.element] += 1;
    visibleCharacterCount += 2;

    const analysis = analyzePillar(pillar, dayMaster, name);
    analyzedPillars[name] = analysis;
    for (const { stem } of analysis.hiddenStems) {
      hidden[stem.element] += 1;
      hiddenStemCount += 1;
    }
  }

  return {
    pillars: analyzedPillars,
    elementDistribution: { visible, hidden, visibleCharacterCount, hiddenStemCount },
    rules: {
      hiddenStemTableVersion: "common-basic-table-v1",
      hiddenStemOrder: "main-secondary-residual",
      tenGodReference: "day-master-element-polarity-v1",
      elementCounting: "unweighted-visible-and-hidden-separated",
    },
  };
}
