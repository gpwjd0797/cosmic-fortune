import { describe, expect, it } from "vitest";
import { BIRTHPLACE_DATA_SOURCES, findKoreanProvince, KOREAN_PROVINCES } from "./birthplaces";
import { validateBirthInfo } from "./birth-validation";
import type { BirthInfoDraft } from "../types/birth-profile";

const expectedNames = [
  "서울특별시", "부산광역시", "대구광역시", "인천광역시", "광주광역시", "대전광역시", "울산광역시",
  "세종특별자치시", "경기도", "강원특별자치도", "충청북도", "충청남도", "전북특별자치도",
  "전라남도", "경상북도", "경상남도", "제주특별자치도",
];

function validDraft(name: string): BirthInfoDraft {
  const province = findKoreanProvince(name);
  return {
    nickname: "", gender: null, birthDate: "2000-01-01", calendarType: "solar", isLeapMonth: false,
    timePeriod: "AM", hour: "", minute: "", isBirthTimeUnknown: true,
    birthCountry: "대한민국", birthCity: name,
    timezone: province?.timezone ?? null, latitude: province?.latitude ?? null, longitude: province?.longitude ?? null,
    consentToSave: false,
  };
}

describe("Korean province birthplace data", () => {
  it("contains exactly the requested 17 provinces and unique official administrative codes", () => {
    expect(KOREAN_PROVINCES.map(({ name }) => name)).toEqual(expectedNames);
    expect(new Set(KOREAN_PROVINCES.map(({ adminCode }) => adminCode)).size).toBe(17);
  });

  it("provides valid WGS84 coordinates, source metadata, and Korea timezone for every province", () => {
    for (const province of KOREAN_PROVINCES) {
      expect(province.latitude).toBeGreaterThanOrEqual(33);
      expect(province.latitude).toBeLessThanOrEqual(39);
      expect(province.longitude).toBeGreaterThanOrEqual(124);
      expect(province.longitude).toBeLessThanOrEqual(132);
      expect(province.coordinateSource).toContain(BIRTHPLACE_DATA_SOURCES.boundary);
      expect(province.coordinateReference).toBe("WGS84 (EPSG:4326)");
      expect(province.referenceDate).toBe(BIRTHPLACE_DATA_SOURCES.geometryReferenceDate);
      expect(province.timezone).toBe("Asia/Seoul");
    }
  });

  it("does not resolve city, county, neighborhood, or overseas names as supported entries", () => {
    expect(findKoreanProvince("서울특별시")).toBeDefined();
    expect(findKoreanProvince("서울")).toBeUndefined();
    expect(findKoreanProvince("경기도 수원시")).toBeUndefined();
    expect(findKoreanProvince("도쿄")).toBeUndefined();
  });

  it("accepts a selected province only when its bundled timezone and coordinates match", () => {
    const selected = KOREAN_PROVINCES[0];
    expect(validateBirthInfo(validDraft(selected.name))).toEqual({});
    expect(validateBirthInfo({ ...validDraft(selected.name), latitude: 37.5 }).birthCity).toContain("위치 정보");
    expect(validateBirthInfo(validDraft("서울")).birthCity).toContain("17개 시·도");
  });
});
