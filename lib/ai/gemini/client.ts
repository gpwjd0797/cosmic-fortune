const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const GEMINI_MODEL = "gemini-3.5-flash-lite";
const MAX_ERROR_MESSAGE_LENGTH = 300;

export type GeminiResponseFailureReason =
  | "invalid_json"
  | "unexpected_structure"
  | "empty_response";

export class GeminiConfigurationError extends Error {
  constructor() {
    super("GEMINI_API_KEY is not configured.");
    this.name = "GeminiConfigurationError";
  }
}

export class GeminiUpstreamError extends Error {
  constructor(
    readonly httpStatus: number,
    readonly providerStatus: string | undefined,
    readonly providerCode: number | undefined,
    readonly safeMessage: string,
  ) {
    super(`Gemini API returned HTTP ${httpStatus}.`);
    this.name = "GeminiUpstreamError";
  }
}

export class GeminiResponseError extends Error {
  constructor(readonly reason: GeminiResponseFailureReason) {
    super(`Gemini response could not be processed: ${reason}.`);
    this.name = "GeminiResponseError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeProviderMessage(message: unknown, apiKey: string): string {
  if (typeof message !== "string" || message.trim().length === 0) {
    return "Gemini returned an error without a message.";
  }

  return message
    .replaceAll(apiKey, "[REDACTED]")
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED]")
    .replace(/[\r\n\t]+/g, " ")
    .slice(0, MAX_ERROR_MESSAGE_LENGTH);
}

export function extractGeminiText(response: unknown): string {
  if (!isRecord(response) || !Array.isArray(response.steps)) {
    throw new GeminiResponseError("unexpected_structure");
  }

  const outputStep = response.steps.find(
    (step) => isRecord(step) && step.type === "model_output",
  );

  if (!isRecord(outputStep) || !Array.isArray(outputStep.content)) {
    throw new GeminiResponseError("unexpected_structure");
  }

  const textItems = outputStep.content.filter(
    (item) => isRecord(item) && item.type === "text",
  );

  if (textItems.some((item) => !isRecord(item) || typeof item.text !== "string")) {
    throw new GeminiResponseError("unexpected_structure");
  }

  const text = textItems
    .map((item) => (isRecord(item) ? item.text : ""))
    .join("")
    .trim();

  if (!text) {
    throw new GeminiResponseError("empty_response");
  }

  return text;
}

async function readProviderError(
  response: Response,
  apiKey: string,
): Promise<GeminiUpstreamError> {
  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    return new GeminiUpstreamError(
      response.status,
      undefined,
      undefined,
      "Gemini returned a non-JSON error response.",
    );
  }

  const providerError = isRecord(payload) && isRecord(payload.error) ? payload.error : undefined;
  const providerStatus =
    providerError && typeof providerError.status === "string"
      ? providerError.status
      : undefined;
  const providerCode =
    providerError && typeof providerError.code === "number" ? providerError.code : undefined;

  return new GeminiUpstreamError(
    response.status,
    providerStatus,
    providerCode,
    safeProviderMessage(providerError?.message, apiKey),
  );
}

export async function generateWithGemini(input: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new GeminiConfigurationError();

  const response = await fetch(GEMINI_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({ model: GEMINI_MODEL, input }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw await readProviderError(response, apiKey);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new GeminiResponseError("invalid_json");
  }

  return extractGeminiText(payload);
}
