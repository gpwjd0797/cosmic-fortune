import { NextResponse } from "next/server";
import { GeminiConfigurationError, GeminiResponseError, GeminiUpstreamError, generateWithGemini } from "../../../lib/ai/gemini/client";
import { buildGeminiFortunePrompt, hasGeminiEvidence, parseGeminiFortuneInterpretation } from "../../../lib/ai/gemini/fortune-reading";
import { generateFortunePipeline } from "../../../lib/fortune-pipeline";
import { findKoreanProvince } from "../../../lib/birthplaces";
import type { BirthProfile } from "../../../types/birth-profile";
import type { FortunePipelineInput, FortunePipelineResult } from "../../../lib/fortune-pipeline/types";
import type { FortuneSubjectResult } from "../../../lib/fortune-pipeline/types";
import type { ProductType } from "../../../types/product";

const MAX_REQUEST_BYTES = 24_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return date.getUTCFullYear() === Number(year) && date.getUTCMonth() === Number(month) - 1 && date.getUTCDate() === Number(day);
}

function isBirthProfile(value: unknown, product: ProductType): value is BirthProfile {
  if (!isRecord(value)) return false;
  const time = value.birthTime;
  const validTime = time === null || (isRecord(time) && Number.isInteger(time.hour24) && Number(time.hour24) >= 0 && Number(time.hour24) <= 23 && Number.isInteger(time.minute) && Number(time.minute) >= 0 && Number(time.minute) <= 59);
  const validCoordinate = (coordinate: unknown, min: number, max: number) => coordinate === null || (typeof coordinate === "number" && Number.isFinite(coordinate) && coordinate >= min && coordinate <= max);
  const province = typeof value.birthCity === "string" ? findKoreanProvince(value.birthCity) : undefined;
  return value.product === product
    && (value.nickname === null || (typeof value.nickname === "string" && value.nickname.length <= 30))
    && (value.gender === null || value.gender === "female" || value.gender === "male" || value.gender === "unspecified")
    && typeof value.birthDate === "string" && isValidDate(value.birthDate)
    && (value.calendarType === "solar" || value.calendarType === "lunar")
    && typeof value.isLeapMonth === "boolean"
    && validTime
    && typeof value.isBirthTimeUnknown === "boolean"
    && (value.isBirthTimeUnknown ? time === null : time !== null)
    && value.birthCountry === "대한민국"
    && province !== undefined
    && value.timezone === province.timezone
    && validCoordinate(value.latitude, -90, 90) && value.latitude === province.latitude
    && validCoordinate(value.longitude, -180, 180) && value.longitude === province.longitude
    && typeof value.consentToSave === "boolean"
    && (value.consentTimestamp === null || (typeof value.consentTimestamp === "string" && value.consentTimestamp.length <= 40));
}

function parsePipelineInput(value: unknown): FortunePipelineInput | null {
  if (!isRecord(value) || (value.product !== "total" && value.product !== "new-year" && value.product !== "compatibility")) return null;
  if (value.product === "compatibility") {
    return isBirthProfile(value.firstPerson, value.product) && isBirthProfile(value.secondPerson, value.product)
      ? { product: value.product, firstPerson: value.firstPerson, secondPerson: value.secondPerson }
      : null;
  }
  return isBirthProfile(value.profile, value.product)
    ? { product: value.product, profile: value.profile }
    : null;
}

function calculationSummary(result: FortunePipelineResult) {
  const subjects: Array<[string, FortuneSubjectResult]> = result.product === "compatibility"
    ? [["firstPerson", result.subjects.firstPerson], ["secondPerson", result.subjects.secondPerson]]
    : [["single", result.subject]];
  return {
    product: result.product,
    status: result.status,
    weights: result.weights,
    weightMeaning: "qualitative-contribution-not-score" as const,
    subjects: Object.fromEntries(subjects.map(([id, subject]) => [id, Object.fromEntries(
      (["ziwei", "saju", "astrology"] as const).map((engine) => {
        if (engine === "ziwei") {
          const value = subject.engines.ziwei;
          const computed = value.result;
          return [engine, {
            status: value.status,
            structuralValidation: value.validation.structural,
            independentAccuracy: value.validation.independentAccuracy,
            errorCode: value.error?.code ?? null,
            uncertainty: computed?.uncertainty.map(({ code }) => code) ?? [],
            output: computed ? {
              solarBirthDate: computed.solarBirthDate,
              lunarBirthDate: computed.chart.lunarBirthDate,
              birthYearGanzhi: computed.chart.birthYearGanzhi?.text.hanja ?? null,
              lifePalace: computed.chart.lifePalace?.palace.label ?? null,
              bodyPalace: computed.chart.bodyPalace?.palace.label ?? null,
              fiveElementsBureau: computed.chart.fiveElementsBureau?.label ?? null,
              mainStarCount: computed.chart.mainStars.length,
            } : null,
            rules: computed ? { version: computed.rules.rulesetVersion, yearBoundary: computed.rules.yearBoundary, clockBasis: computed.rules.clockBasis, trueSolarTime: computed.rules.trueSolarTime, source: `${computed.rules.ziweiLibrary.name}@${computed.rules.ziweiLibrary.version}` } : null,
          }];
        }
        if (engine === "saju") {
          const value = subject.engines.saju;
          const computed = value.result;
          return [engine, {
            status: value.status,
            structuralValidation: value.validation.structural,
            independentAccuracy: value.validation.independentAccuracy,
            errorCode: value.error?.code ?? null,
            uncertainty: computed?.uncertainty.map(({ code }) => code) ?? [],
            output: computed ? {
              pillars: Object.fromEntries(Object.entries(computed.chart.pillars).map(([name, pillar]) => [name, pillar?.text.hanja ?? null])),
              dayMaster: computed.chart.dayMaster?.hanja ?? null,
              elementDistribution: computed.chart.analysis?.elementDistribution ?? null,
            } : null,
            rules: computed ? { version: computed.rules.rulesetVersion, yearBoundary: computed.rules.yearBoundary, monthBoundary: computed.rules.monthBoundary, dayBoundary: computed.rules.dayBoundary, timezone: computed.rules.timezoneId, trueSolarTime: computed.rules.trueSolarTime, source: computed.rules.calendarSource } : null,
          }];
        }
        const value = subject.engines.astrology;
        const computed = value.result;
        return [engine, {
          status: value.status,
          structuralValidation: value.validation.structural,
          independentAccuracy: value.validation.independentAccuracy,
          errorCode: value.error?.code ?? null,
          uncertainty: computed?.uncertainty.map(({ code }) => code) ?? [],
          output: computed ? { sun: computed.chart.sun?.name ?? null, moon: computed.chart.moon?.name ?? null, ascendant: computed.chart.ascendant } : null,
          rules: computed ? { zodiac: computed.rules.zodiac, longitudeConvention: computed.rules.longitudeConvention, source: `${computed.rules.ephemeris.name}@${computed.rules.ephemeris.version}` } : null,
        }];
      }),
    )])),
  };
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_REQUEST_BYTES) {
      return NextResponse.json({ error: "입력 요청이 너무 큽니다." }, { status: 413 });
    }
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "요청 내용을 읽을 수 없습니다." }, { status: 400 });
  }

  const input = parsePipelineInput(payload);
  if (!input) return NextResponse.json({ error: "출생정보 또는 상품 정보가 올바르지 않습니다." }, { status: 400 });

  const calculation = generateFortunePipeline(input);
  try {
    if (!hasGeminiEvidence(calculation)) {
      const interpretation = parseGeminiFortuneInterpretation('{"subjects":[]}', calculation);
      return NextResponse.json({ calculation: calculationSummary(calculation), interpretation });
    }
    const prompt = buildGeminiFortunePrompt(calculation);
    const generatedText = await generateWithGemini(prompt);
    const interpretation = parseGeminiFortuneInterpretation(generatedText, calculation);
    return NextResponse.json({ calculation: calculationSummary(calculation), interpretation });
  } catch (error) {
    if (error instanceof GeminiConfigurationError) {
      return NextResponse.json({ error: "Gemini API 키가 서버에 설정되지 않았습니다." }, { status: 503 });
    }
    if (error instanceof GeminiUpstreamError) {
      console.error("[Gemini fortune reading] Provider request failed", {
        httpStatus: error.httpStatus,
        providerStatus: error.providerStatus,
        providerCode: error.providerCode,
        message: error.safeMessage,
      });
      return NextResponse.json({ error: "운세 해석을 생성하지 못했습니다. 잠시 후 다시 시도해 주세요." }, { status: 502 });
    }
    if (error instanceof GeminiResponseError) {
      console.error("[Gemini fortune reading] Provider response failed validation", { reason: error.reason });
    } else if (error instanceof Error) {
      console.error("[Gemini fortune reading] Interpretation response rejected", { reason: error.message });
    } else {
      console.error("[Gemini fortune reading] Unexpected failure");
    }
    return NextResponse.json({ error: "운세 해석 응답을 확인하지 못했습니다. 다시 시도해 주세요." }, { status: 502 });
  }
}
