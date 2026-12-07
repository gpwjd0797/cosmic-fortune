import type { GenderSelection } from "../../types/birth-profile";
import { parseGanzhi } from "./ganzhi";
import type { EngineChartData } from "./palaces";
import type { MajorLimitPeriod, PalacePosition } from "./types";

interface EngineDecade { ageRange: [number, number]; yearRange: [number, number]; palaceName: string; heavenlyStem: string; earthlyBranch: string }
const PALACE_LABELS: Readonly<Record<string, string>> = {
  명궁: "명궁", 형제: "형제궁", 부처: "부처궁", 자녀: "자녀궁", 재백: "재백궁", 질액: "질액궁",
  천이: "천이궁", 노복: "노복궁", 관록: "관록궁", 전택: "전택궁", 복덕: "복덕궁", 부모: "부모궁",
};

export function majorLimitDirection(yearPolarity: "yang" | "yin", gender: Exclude<GenderSelection, "unspecified">): "forward" | "backward" {
  return (yearPolarity === "yang" && gender === "male") || (yearPolarity === "yin" && gender === "female") ? "forward" : "backward";
}

export function normalizeMajorLimits(decades: EngineDecade[], gender: Exclude<GenderSelection, "unspecified">, yearPolarity: "yang" | "yin", palaces: PalacePosition[]) {
  const direction = majorLimitDirection(yearPolarity, gender);
  const periods: MajorLimitPeriod[] = decades.map((decade) => {
    const branch = palaces.find((palace) => palace.branch.hangul === decade.earthlyBranch);
    const palaceName = PALACE_LABELS[decade.palaceName];
    if (!branch || !palaceName) throw new Error("대운의 궁위 또는 지지 데이터를 해석할 수 없습니다.");
    const ganzhi = parseGanzhi(decade.heavenlyStem + decade.earthlyBranch, branch.heavenlyStem.hanja + branch.branch.hanja);
    return {
      startAge: decade.ageRange[0], endAge: decade.ageRange[1], startYear: decade.yearRange[0], endYear: decade.yearRange[1],
      palaceIndex: branch.index, palaceName, heavenlyStem: ganzhi.stem, earthlyBranch: ganzhi.branch,
    };
  });
  return { direction, startAge: periods[0]?.startAge ?? null, periods };
}

export function getEngineDecades(chart: EngineChartData & { decadalList: () => EngineDecade[] }) { return chart.decadalList(); }
