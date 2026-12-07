import { describe, expect, it } from "vitest";
import type { BirthProfile } from "../../../types/birth-profile";
import { generateAstrologyChart } from "../index";
import { KOREAN_PROVINCES } from "../../birthplaces";
import referenceFixture from "./fixtures/astrodatabank-aa-reference.json";

function profile(overrides: Partial<BirthProfile> = {}): BirthProfile {
  return {
    product: "total", nickname: null, gender: null, birthDate: "2000-08-16", calendarType: "solar", isLeapMonth: false,
    birthTime: { hour24: 11, minute: 30 }, isBirthTimeUnknown: false,
    birthCountry: "대한민국", birthCity: "서울", timezone: "Asia/Seoul", latitude: 37.5665, longitude: 126.978,
    consentToSave: false, consentTimestamp: null,
    ...overrides,
  };
}

describe("Astrology minimal chart", () => {
  it("matches published Astro-Databank AA Sun and Moon signs for the recorded births", () => {
    for (const reference of referenceFixture.records) {
      const [hour, minute] = reference.localTime.split(":").map(Number);
      const result = generateAstrologyChart(profile({
        birthDate: reference.birthDate,
        birthTime: { hour24: hour, minute },
        birthCountry: reference.city.includes("Netherlands") ? "Netherlands" : "United States",
        birthCity: reference.city,
        timezone: reference.timezone,
      }));
      expect(result.status, reference.id).toBe("complete");
      expect(result.chart.sun?.id, `${reference.id} Sun`).toBe(reference.reference.sun);
      expect(result.chart.moon?.id, `${reference.id} Moon`).toBe(reference.reference.moon);
      const sunPositionInSign = (result.chart.sun?.eclipticLongitudeDegrees ?? 0) % 30;
      const moonPositionInSign = (result.chart.moon?.eclipticLongitudeDegrees ?? 0) % 30;
      expect(Math.abs(sunPositionInSign - reference.reference.sunDegreesInSign), `${reference.id} Sun longitude`).toBeLessThan(0.02);
      expect(Math.abs(moonPositionInSign - reference.reference.moonDegreesInSign), `${reference.id} Moon longitude`).toBeLessThan(0.02);
    }
  });

  it("returns the existing 2000-08-16 11:30 tropical result as an internal regression snapshot (not independent evidence)", () => {
    const result = generateAstrologyChart(profile());
    expect(result.status).toBe("complete");
    expect(result.normalizedBirth.localDateTime).toBe("2000-08-16T11:30");
    expect(result.normalizedBirth.timezone).toBe("Asia/Seoul");
    expect(result.chart.sun).toMatchObject({ id: "leo", name: "사자자리" });
    expect(result.chart.moon).toMatchObject({ id: "pisces", name: "물고기자리" });
    expect(result.chart.sun?.eclipticLongitudeDegrees).toBeGreaterThanOrEqual(120);
    expect(result.chart.sun?.eclipticLongitudeDegrees).toBeLessThan(150);
    expect(result.chart.moon?.eclipticLongitudeDegrees).toBeGreaterThanOrEqual(330);
    expect(result.chart.moon?.eclipticLongitudeDegrees).toBeLessThan(360);
    expect(result.chart.ascendant).toBeNull();
    expect(result.validation.isIndependentlyVerified).toBe(false);
  });

  it("passes the selected province coordinates through the astrology chart input", () => {
    for (const province of KOREAN_PROVINCES) {
      const result = generateAstrologyChart(profile({
        birthCountry: "대한민국",
        birthCity: province.name,
        timezone: province.timezone,
        latitude: province.latitude,
        longitude: province.longitude,
      }));

      expect(result.input, province.name).toMatchObject({
        birthCity: province.name,
        timezone: "Asia/Seoul",
        latitude: province.latitude,
        longitude: province.longitude,
      });
      expect(result.chart.ascendant, province.name).toBeNull();
    }
  });

  it("can calculate a stable Sun sign without inventing a birth time", () => {
    const result = generateAstrologyChart(profile({ birthTime: null, isBirthTimeUnknown: true }));
    expect(result.status).toBe("partial");
    expect(result.chart.sun).toMatchObject({ id: "leo", eclipticLongitudeDegrees: null });
    expect(result.chart.moon).toBeNull();
    expect(result.chart.ascendant).toBeNull();
    expect(result.uncertainty.some(({ code }) => code === "birth_time_unknown")).toBe(true);
  });

  it("withholds the Sun sign when an unknown-time local day crosses a sign boundary", () => {
    const result = generateAstrologyChart(profile({ birthDate: "2024-03-20", birthTime: null, isBirthTimeUnknown: true }));
    expect(result.status).toBe("partial");
    expect(result.chart.sun).toBeNull();
    expect(result.uncertainty.some(({ code }) => code === "sun_sign_changes_during_local_day")).toBe(true);
  });

  it("uses the supplied IANA timezone to resolve the birth instant", () => {
    const seoul = generateAstrologyChart(profile());
    const newYork = generateAstrologyChart(profile({
      birthDate: "2000-08-15",
      birthTime: { hour24: 22, minute: 30 },
      birthCountry: "United States",
      birthCity: "New York",
      timezone: "America/New_York",
    }));
    expect(seoul.chart.sun?.id).toBe(newYork.chart.sun?.id);
    expect(seoul.chart.moon?.id).toBe(newYork.chart.moon?.id);
  });

  it("uses the known Korea timezone when no timezone was selected", () => {
    const result = generateAstrologyChart(profile({ timezone: null }));
    expect(result.normalizedBirth.timezone).toBe("Asia/Seoul");
    expect(result.normalizedBirth.timezoneSource).toBe("country-default");
    expect(result.uncertainty.some(({ code }) => code === "timezone_inferred_from_country")).toBe(true);
  });

  it("does not guess an instant in daylight-saving gaps or repeated clock times", () => {
    const gap = generateAstrologyChart(profile({
      birthDate: "2024-03-10", birthTime: { hour24: 2, minute: 30 },
      birthCountry: "United States", birthCity: "New York", timezone: "America/New_York",
    }));
    const repeated = generateAstrologyChart(profile({
      birthDate: "2024-11-03", birthTime: { hour24: 1, minute: 30 },
      birthCountry: "United States", birthCity: "New York", timezone: "America/New_York",
    }));
    expect(gap.status).toBe("partial");
    expect(repeated.status).toBe("partial");
    expect(gap.validation.isBirthInfoValid).toBe(false);
    expect(repeated.validation.isBirthInfoValid).toBe(false);
    expect(gap.chart.moon).toBeNull();
    expect(repeated.chart.moon).toBeNull();
    expect(gap.uncertainty.some(({ code }) => code === "local_time_unresolved")).toBe(true);
    expect(repeated.uncertainty.some(({ code }) => code === "local_time_unresolved")).toBe(true);
  });

  it("converts Korean lunar input before calculating placements", () => {
    const result = generateAstrologyChart(profile({ birthDate: "2024-01-01", calendarType: "lunar" }));
    expect(result.normalizedBirth.solarDate).toBe("2024-02-10");
    expect(result.chart.sun).not.toBeNull();
    expect(result.chart.moon).not.toBeNull();
  });

  it.each([
    ["not-a-date", "invalid_birth_date_format"],
    ["2000-02-30", "invalid_birth_date"],
  ])("rejects invalid dates: %s", (birthDate, code) => {
    const result = generateAstrologyChart(profile({ birthDate }));
    expect(result.status).toBe("rejected");
    expect(result.error?.code).toBe(code);
  });

  it("rejects malformed times and invalid timezone identifiers", () => {
    expect(generateAstrologyChart(profile({ birthTime: { hour24: 24, minute: 0 } })).error?.code).toBe("invalid_birth_time");
    expect(generateAstrologyChart(profile({ timezone: "Mars/Olympus" })).error?.code).toBe("invalid_timezone");
    expect(generateAstrologyChart(profile({ birthTime: null })).error?.code).toBe("birth_time_required");
  });

  it("returns a partial result when a non-Korean timezone is missing", () => {
    const result = generateAstrologyChart(profile({ birthCountry: "United States", timezone: null }));
    expect(result.status).toBe("partial");
    expect(result.chart.sun).toBeNull();
    expect(result.chart.moon).toBeNull();
    expect(result.uncertainty.some(({ code }) => code === "timezone_unresolved")).toBe(true);
  });
});
