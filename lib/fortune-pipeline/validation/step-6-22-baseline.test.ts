import { describe, expect, it } from "vitest";
import type { BirthProfile } from "../../../types/birth-profile";
import profileFixture from "./step-6-22-profiles.json";
import { generateZiweiChart } from "../../ziwei/chart-generator";
import { generateSajuChart } from "../../saju/chart-generator";
import { generateAstrologyChart } from "../../astrology/chart-generator";

const profiles = profileFixture.profiles.map((scenario) => {
  const { id, description, ...overrides } = scenario;
  void description;
  return { id, profile: { ...profileFixture.default, ...overrides } as BirthProfile };
});

describe("STEP 6.22 synthetic cross-engine baselines", () => {
  it("keeps the virtual scenarios unique and within valid coordinate/time ranges", () => {
    expect(profiles).toHaveLength(10);
    expect(new Set(profiles.map(({ id }) => id)).size).toBe(profiles.length);
    for (const { id, profile } of profiles) {
      expect(id).toMatch(/^virtual-/);
      expect(profile.nickname).toBeNull();
      expect(profile.consentToSave).toBe(false);
      expect(profile.latitude).toBeGreaterThanOrEqual(-90);
      expect(profile.latitude).toBeLessThanOrEqual(90);
      expect(profile.longitude).toBeGreaterThanOrEqual(-180);
      expect(profile.longitude).toBeLessThanOrEqual(180);
      if (profile.birthTime) {
        expect(profile.birthTime.hour24).toBeGreaterThanOrEqual(0);
        expect(profile.birthTime.hour24).toBeLessThanOrEqual(23);
        expect(profile.birthTime.minute).toBeGreaterThanOrEqual(0);
        expect(profile.birthTime.minute).toBeLessThanOrEqual(59);
      }
    }
  });

  it("passes each identical synthetic input to all engines without upgrading independent verification", () => {
    for (const { id, profile } of profiles) {
      const ziwei = generateZiweiChart(profile);
      const saju = generateSajuChart(profile);
      const astrology = generateAstrologyChart(profile);

      expect(ziwei.input, `${id} Zi Wei input`).toEqual(profile);
      expect(saju.input, `${id} Saju input`).toEqual(profile);
      expect(astrology.input, `${id} astrology input`).toEqual(profile);
      expect(ziwei.validation.isIndependentlyChartVerified, `${id} Zi Wei`).toBe(false);
      expect(saju.validation.isIndependentlyVerified, `${id} Saju`).toBe(false);
      expect(astrology.validation.isIndependentlyVerified, `${id} astrology`).toBe(false);
    }
  });

  it("does not invent time-dependent outputs for the unknown-time profile", () => {
    const { profile } = profiles.find(({ id }) => id === "virtual-seoul-time-unknown")!;
    const ziwei = generateZiweiChart(profile);
    const saju = generateSajuChart(profile);
    const astrology = generateAstrologyChart(profile);

    expect(ziwei.status).toBe("partial");
    expect(ziwei.chart.lifePalace).toBeNull();
    expect(ziwei.chart.bodyPalace).toBeNull();
    expect(ziwei.chart.fiveElementsBureau).toBeNull();
    expect(ziwei.chart.palaces).toEqual([]);
    expect(saju.status).toBe("partial");
    expect(saju.chart.pillars.hour).toBeNull();
    expect(astrology.status).toBe("partial");
    expect(astrology.chart.moon).toBeNull();
    expect(astrology.chart.ascendant).toBeNull();
  });
});
