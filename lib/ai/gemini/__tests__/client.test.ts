import { afterEach, describe, expect, it, vi } from "vitest";
import {
  extractGeminiText,
  GeminiResponseError,
  GeminiUpstreamError,
  generateWithGemini,
} from "../client";

const TEST_API_KEY = "fake-gemini-key-for-unit-tests";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Gemini Interactions REST response handling", () => {
  it("extracts text from model_output steps in a fake REST response", async () => {
    vi.stubEnv("GEMINI_API_KEY", TEST_API_KEY);
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: "fake-interaction-id",
          status: "completed",
          model: "gemini-3.5-flash-lite",
          steps: [
            {
              type: "model_output",
              content: [
                { type: "thought", text: "ignored" },
                { type: "text", text: "가짜 응답 " },
                { type: "text", text: "정상" },
              ],
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(generateWithGemini("가짜 요청")).resolves.toBe("가짜 응답 정상");

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/interactions");
    expect(options.method).toBe("POST");
    expect((options.headers as Record<string, string>)["x-goog-api-key"]).toBe(TEST_API_KEY);
    expect(JSON.parse(String(options.body))).toEqual({
      model: "gemini-3.5-flash-lite",
      input: "가짜 요청",
    });
  });

  it("classifies a valid model_output step with no text as an empty response", () => {
    expect(() =>
      extractGeminiText({
        steps: [{ type: "model_output", content: [{ type: "image", data: "ignored" }] }],
      }),
    ).toThrowError(new GeminiResponseError("empty_response"));
  });

  it("classifies an unexpected REST response structure", () => {
    expect(() => extractGeminiText({ output_text: "not a REST response" })).toThrowError(
      new GeminiResponseError("unexpected_structure"),
    );
  });

  it("preserves upstream HTTP details internally and redacts the API key", async () => {
    vi.stubEnv("GEMINI_API_KEY", TEST_API_KEY);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              code: 403,
              status: "PERMISSION_DENIED",
              message: `Rejected test key ${TEST_API_KEY}`,
            },
          }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    let caught: unknown;
    try {
      await generateWithGemini("가짜 요청");
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(GeminiUpstreamError);
    expect(caught).toMatchObject({
      httpStatus: 403,
      providerStatus: "PERMISSION_DENIED",
      providerCode: 403,
      safeMessage: "Rejected test key [REDACTED]",
    });
    expect((caught as Error).message).not.toContain(TEST_API_KEY);
  });

  it("classifies invalid JSON from a successful HTTP response", async () => {
    vi.stubEnv("GEMINI_API_KEY", TEST_API_KEY);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("not-json", { status: 200 })));

    await expect(generateWithGemini("가짜 요청")).rejects.toMatchObject({
      name: "GeminiResponseError",
      reason: "invalid_json",
    });
  });
});
