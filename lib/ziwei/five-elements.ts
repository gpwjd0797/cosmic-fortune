import type { FiveElement } from "./types";

const ELEMENTS: Readonly<Record<string, { id: FiveElement; hanja: string; bureau: number }>> = {
  목: { id: "wood", hanja: "木", bureau: 3 },
  화: { id: "fire", hanja: "火", bureau: 6 },
  토: { id: "earth", hanja: "土", bureau: 5 },
  금: { id: "metal", hanja: "金", bureau: 4 },
  수: { id: "water", hanja: "水", bureau: 2 },
};

export function parseFiveElementsBureau(value: string) {
  const match = /^(목|화|토|금|수)([23456]|이|삼|사|오|육)국$/.exec(value);
  if (!match) throw new Error(`오행국 데이터 형식이 올바르지 않습니다: ${value}`);
  const element = ELEMENTS[match[1]];
  const bureauNumber = ({ 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6 } as Record<string, number>)[match[2]] ?? Number(match[2]);
  if (element.bureau !== bureauNumber) throw new Error(`오행과 국수가 일치하지 않습니다: ${value}`);
  return {
    element: element.id,
    elementHangul: match[1],
    elementHanja: element.hanja,
    bureauNumber: bureauNumber as 2 | 3 | 4 | 5 | 6,
    label: value,
  };
}
