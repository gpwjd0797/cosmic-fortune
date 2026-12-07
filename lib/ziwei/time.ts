import type { BirthTime } from "../../types/birth-profile";
import type { EarthlyBranchIndex } from "./types";

export type ZiweiTimeIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export function toZiweiTimeIndex(time: BirthTime): ZiweiTimeIndex {
  if (!Number.isInteger(time.hour24) || time.hour24 < 0 || time.hour24 > 23) throw new RangeError("출생 시각의 시는 0부터 23 사이여야 합니다.");
  if (!Number.isInteger(time.minute) || time.minute < 0 || time.minute > 59) throw new RangeError("출생 시각의 분은 0부터 59 사이여야 합니다.");
  if (time.hour24 === 0) return 0;
  if (time.hour24 === 23) return 12;
  return Math.ceil(time.hour24 / 2) as ZiweiTimeIndex;
}

export function timeIndexToBranchIndex(timeIndex: ZiweiTimeIndex): EarthlyBranchIndex {
  return (timeIndex === 12 ? 0 : timeIndex) as EarthlyBranchIndex;
}
