import { afterEach, describe, expect, it, vi } from "vitest";
import * as GeminiClient from "../../../../lib/ai/gemini/client";

import { POST } from "../route";

const profile = {
  product: "total",
  nickname: "테스트 닉네임",
  gender: "female",
  birthDate: "2000-08-16",
  calendarType: "solar",
  isLeapMonth: false,
  birthTime: { hour24: 11, minute: 30 },
  isBirthTimeUnknown: false,
  birthCountry: "대한민국",
  birthCity: "서울특별시",
  timezone: "Asia/Seoul",
  latitude: 37.551944,
  longitude: 126.99183,
  consentToSave: false,
  consentTimestamp: null,
} as const;

function responseFor(prompt: string) {
  const promptData = JSON.parse(prompt.split("\n").at(-1) ?? "{}") as {
    subjects: Array<{ subject: string; topics: Array<{ topic: string; evidence: Array<{ ruleId: string }> }> }>;
  };
  return JSON.stringify({ subjects: promptData.subjects.map(({ subject, topics }) => ({
    subject,
    topics: topics.map(({ topic, evidence }) => ({ topic, text: "근거를 바탕으로 한 참고 리딩입니다.", evidenceRuleIds: evidence.map(({ ruleId }) => ruleId) })),
  })) });
}

describe("POST /api/fortune-reading", () => {
  afterEach(() => vi.restoreAllMocks());

  it("runs the existing calculators server-side and sends only mapped evidence to Gemini", async () => {
    const generate = vi.spyOn(GeminiClient, "generateWithGemini").mockImplementation(async (prompt) => responseFor(prompt));
    const response = await POST(new Request("http://localhost/api/fortune-reading", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ product: "total", profile }),
    }));
    const payload = await response.json();
    const prompt = generate.mock.calls[0]?.[0] ?? "";

    expect(response.status).toBe(200);
    expect(generate).toHaveBeenCalledTimes(1);
    expect(prompt).not.toContain("테스트 닉네임");
    expect(prompt).not.toContain("2000-08-16");
    expect(prompt).not.toContain("서울");
    expect(prompt).toContain('"meaning":"qualitative, not a score or weighted sum"');
    expect(payload.calculation.status).toBe("complete");
    expect(payload.interpretation.subjects.single.topics.overallProfile.status).toBe("ready");
    expect(payload.interpretation.subjects.single.topics.overallProfile.text).toBe("근거를 바탕으로 한 참고 리딩입니다.");
  });

  it("rejects malformed input without calling Gemini", async () => {
    const generate = vi.spyOn(GeminiClient, "generateWithGemini").mockResolvedValue("");
    const response = await POST(new Request("http://localhost/api/fortune-reading", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ product: "total", profile: { ...profile, birthDate: "not-a-date" } }),
    }));

    expect(response.status).toBe(400);
    expect(generate).not.toHaveBeenCalled();
  });

  it("rejects a birthplace outside the supported 17 provinces before calling Gemini", async () => {
    const generate = vi.spyOn(GeminiClient, "generateWithGemini").mockImplementation(async (prompt) => responseFor(prompt));
    const response = await POST(new Request("http://localhost/api/fortune-reading", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ product: "total", profile: { ...profile, birthCountry: "Canada" } }),
    }));
    expect(response.status).toBe(400);
    expect(generate).not.toHaveBeenCalled();
  });
});
