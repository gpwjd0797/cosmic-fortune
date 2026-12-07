import { describe, expect, it } from "vitest";
import type { BirthProfile } from "../../../../types/birth-profile";
import { generateFortunePipeline } from "../../../fortune-pipeline";
import { buildGeminiFortunePrompt, hasGeminiEvidence, parseGeminiFortuneInterpretation } from "../fortune-reading";

function profile(product: BirthProfile["product"] = "total", overrides: Partial<BirthProfile> = {}): BirthProfile {
  return {
    product, nickname: "비공개 닉네임", gender: "female", birthDate: "2000-08-16", calendarType: "solar", isLeapMonth: false,
    birthTime: { hour24: 11, minute: 30 }, isBirthTimeUnknown: false, birthCountry: "대한민국", birthCity: "서울",
    timezone: "Asia/Seoul", latitude: 37.5665, longitude: 126.978, consentToSave: false, consentTimestamp: null,
    ...overrides,
  };
}

function responseFor(prompt: string) {
  const payload = JSON.parse(prompt.split("\n").at(-1) ?? "{}") as {
    subjects: Array<{ subject: string; topics: Array<{ topic: string; evidence: Array<{ ruleId: string }> }> }>;
  };
  return JSON.stringify({ subjects: payload.subjects.map(({ subject, topics }) => ({
    subject,
    topics: topics.map(({ topic, evidence }) => ({
      topic,
      text: `${topic} 참고 리딩입니다.`,
      evidenceRuleIds: evidence.map(({ ruleId }) => ruleId),
    })),
  })) });
}

describe("Gemini fortune reading data connection", () => {
  it("only puts mapped calculation evidence in the prompt, not raw profile data", () => {
    const result = generateFortunePipeline({ product: "total", profile: profile() });
    const prompt = buildGeminiFortunePrompt(result);

    expect(prompt).toContain('"ziwei":"50%"');
    expect(prompt).toContain('"saju":"30%"');
    expect(prompt).toContain('"astrology":"20%"');
    expect(prompt).not.toContain("비공개 닉네임");
    expect(prompt).not.toContain("2000-08-16");
    expect(prompt).not.toContain("서울");
    expect(prompt).not.toContain("Asia/Seoul");
    expect(prompt).not.toContain("37.5665");

    const payload = JSON.parse(prompt.split("\n").at(-1) ?? "{}") as {
      subjects: Array<{ topics: Array<{ topic: string; evidence: Array<Record<string, unknown>> }> }>;
    };
    const sajuEvidence = payload.subjects[0]?.topics.flatMap(({ evidence }) => evidence)
      .filter(({ engine }) => engine === "saju") ?? [];
    expect(sajuEvidence).toEqual(expect.arrayContaining([
      expect.objectContaining({ engine: "saju", sourcePath: "/chart/pillars/year", calculationStatus: "complete", verificationStatus: "unverified" }),
      expect.objectContaining({ engine: "saju", sourcePath: "/chart/analysis/pillars/month", calculationStatus: "complete", verificationStatus: "unverified" }),
      expect.objectContaining({ engine: "saju", sourcePath: "/chart/pillars/day", calculationStatus: "complete", verificationStatus: "unverified" }),
      expect.objectContaining({ engine: "saju", sourcePath: "/chart/pillars/hour", calculationStatus: "complete", verificationStatus: "unverified" }),
      expect.objectContaining({ engine: "saju", sourcePath: "/chart/analysis/elementDistribution" }),
      expect.objectContaining({ engine: "saju", sourcePath: "/chart/analysis/pillars/hour" }),
    ]));
    expect(sajuEvidence.every(({ ruleId, value }) => typeof ruleId === "string" && value !== undefined)).toBe(true);
  });

  it("creates concise typed topic readings with original evidence references", () => {
    const result = generateFortunePipeline({ product: "total", profile: profile() });
    const prompt = buildGeminiFortunePrompt(result);
    const output = parseGeminiFortuneInterpretation(responseFor(prompt), result);

    expect(output.status).toBe("ready");
    expect(output.subjects.single?.topics.overallProfile.status).toBe("ready");
    expect(output.subjects.single?.topics.overallProfile.evidence.length).toBeGreaterThan(0);
    expect(output.subjects.single?.topics.overallProfile.text).toContain("overallProfile");
    expect(output.subjects.single?.topics.lifeFlow.status).toBe("ready");
  });

  it("marks an omitted topic as withheld without discarding other valid readings", () => {
    const result = generateFortunePipeline({ product: "total", profile: profile() });
    const prompt = buildGeminiFortunePrompt(result);
    const complete = JSON.parse(responseFor(prompt)) as { subjects: Array<{ subject: string; topics: Array<Record<string, unknown>> }> };
    complete.subjects[0]!.topics = complete.subjects[0]!.topics.filter(({ topic }) => topic !== "moneyDisposition");

    const output = parseGeminiFortuneInterpretation(JSON.stringify(complete), result);
    expect(output.status).toBe("partial");
    expect(output.subjects.single?.topics.overallProfile.status).toBe("ready");
    expect(output.subjects.single?.topics.moneyDisposition).toMatchObject({ status: "withheld", text: null });
  });

  it("withholds unsupported topics for unknown birth time instead of inventing them", () => {
    const result = generateFortunePipeline({ product: "total", profile: profile("total", { birthTime: null, isBirthTimeUnknown: true }) });
    const frame = result.reading.subjects.single;
    if (!frame) throw new Error("Expected single subject frame");
    frame.topics.lifeFlow.evidence = [];
    const prompt = buildGeminiFortunePrompt(result);
    const payload = JSON.parse(prompt.split("\n").at(-1) ?? "{}") as {
      subjects: Array<{ topics: Array<{ topic: string; evidence: Array<{ sourcePath?: string }> }> }>;
    };
    const availableTopics = payload.subjects[0]?.topics.map(({ topic }) => topic) ?? [];
    const output = parseGeminiFortuneInterpretation(responseFor(prompt), result);

    expect(hasGeminiEvidence(result)).toBe(true);
    expect(availableTopics).not.toContain("lifeFlow");
    expect(availableTopics).toContain("personalityAndBehavior");
    const personalityEvidence = payload.subjects[0]?.topics.find(({ topic }) => topic === "personalityAndBehavior")?.evidence ?? [];
    expect(personalityEvidence.some(({ sourcePath }) => sourcePath === "/chart/pillars/hour")).toBe(false);
    expect(personalityEvidence.some(({ sourcePath }) => sourcePath === "/chart/analysis/pillars/hour")).toBe(false);
    expect(output.subjects.single?.topics.lifeFlow).toMatchObject({ status: "withheld", text: null, evidence: [] });
  });

  it("keeps compatibility calculation frames and generated readings separated by person", () => {
    const result = generateFortunePipeline({
      product: "compatibility",
      firstPerson: profile("compatibility", { nickname: "첫사람 이름" }),
      secondPerson: profile("compatibility", { nickname: "둘째사람 이름", birthDate: "1992-12-04" }),
    });
    const prompt = buildGeminiFortunePrompt(result);
    const output = parseGeminiFortuneInterpretation(responseFor(prompt), result);

    expect(prompt).toContain('"subject":"firstPerson"');
    expect(prompt).toContain('"subject":"secondPerson"');
    expect(prompt).not.toContain("첫사람 이름");
    expect(prompt).not.toContain("둘째사람 이름");
    expect(prompt).not.toContain("1992-12-04");
    expect(output.subjects.firstPerson?.topics.overallProfile.text).toContain("overallProfile");
    expect(output.subjects.secondPerson?.topics.overallProfile.text).toContain("overallProfile");
    expect(output.relationship).toEqual({ status: "withheld", reason: "relationship-synthesis-not-supported" });
  });

  it("rejects model output that invents topics or cites unrelated evidence", () => {
    const result = generateFortunePipeline({ product: "total", profile: profile() });
    const frame = result.reading.subjects.single;
    if (!frame) throw new Error("Expected single subject frame");
    const reference = frame.topics.overallProfile.evidence[0];
    if (!reference) throw new Error("Expected real mapped evidence");

    expect(() => parseGeminiFortuneInterpretation(JSON.stringify({ subjects: [{
      subject: "single",
      topics: [{ topic: "moneyDisposition", text: "근거 없는 주장", evidenceRuleIds: [reference.ruleId] }],
    }] }), result)).toThrow();
  });
});
