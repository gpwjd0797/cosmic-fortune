import { NextResponse } from "next/server";
import {
  GeminiConfigurationError,
  GeminiResponseError,
  GeminiUpstreamError,
  generateWithGemini,
} from "../../../lib/ai/gemini/client";

const MAX_PROMPT_LENGTH = 8_000;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "요청 내용을 읽을 수 없습니다." }, { status: 400 });
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("prompt" in body) ||
    typeof body.prompt !== "string" ||
    body.prompt.trim().length === 0 ||
    body.prompt.length > MAX_PROMPT_LENGTH
  ) {
    return NextResponse.json(
      { error: `prompt는 비어 있지 않은 ${MAX_PROMPT_LENGTH.toLocaleString()}자 이하의 문자열이어야 합니다.` },
      { status: 400 },
    );
  }

  try {
    const text = await generateWithGemini(body.prompt.trim());
    return NextResponse.json({ text });
  } catch (error) {
    if (error instanceof GeminiConfigurationError) {
      console.error("[Gemini] Server API key is not configured.");
      return NextResponse.json({ error: "Gemini API 키가 설정되지 않았습니다." }, { status: 503 });
    }

    if (error instanceof GeminiUpstreamError) {
      console.error("[Gemini] Upstream API request failed.", {
        httpStatus: error.httpStatus,
        providerStatus: error.providerStatus,
        providerCode: error.providerCode,
        message: error.safeMessage,
      });
      return NextResponse.json({ error: "Gemini 요청을 처리하지 못했습니다." }, { status: 502 });
    }

    if (error instanceof GeminiResponseError) {
      console.error("[Gemini] Upstream response could not be processed.", {
        reason: error.reason,
      });
      return NextResponse.json({ error: "Gemini 응답을 처리하지 못했습니다." }, { status: 502 });
    }

    console.error("[Gemini] Request failed before a usable response was received.", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json({ error: "Gemini 요청을 처리하지 못했습니다." }, { status: 502 });
  }
}
