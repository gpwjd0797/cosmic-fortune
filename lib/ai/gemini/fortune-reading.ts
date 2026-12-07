import { FORTUNE_READING_TOPICS, FORTUNE_TOPIC_INTERPRETATION_RULES } from "../../fortune-pipeline";
import type {
  FortunePipelineResult,
  FortuneReadingSubjectFrame,
  FortuneReadingTopic,
  FortuneSubjectResult,
  ReadingEvidenceReference,
} from "../../fortune-pipeline/types";

export type ReadingSubjectId = "single" | "firstPerson" | "secondPerson";

export interface GeneratedTopicReading {
  status: "ready" | "withheld";
  text: string | null;
  evidence: ReadingEvidenceReference[];
}

export interface GeneratedSubjectReading {
  topics: Record<FortuneReadingTopic, GeneratedTopicReading>;
}

export interface GeminiFortuneInterpretation {
  model: "gemini-3.5-flash-lite";
  status: "ready" | "partial" | "withheld";
  subjects:
    | { single: GeneratedSubjectReading; firstPerson: null; secondPerson: null }
    | { single: null; firstPerson: GeneratedSubjectReading; secondPerson: GeneratedSubjectReading };
  relationship: { status: "withheld"; reason: "relationship-synthesis-not-supported" } | null;
}

interface PromptEvidence {
  engine: ReadingEvidenceReference["engine"];
  sourcePath: string;
  ruleId: string;
  role: string;
  validation: string;
  uncertaintyCodes: string[];
  calculationStatus: string;
  verificationStatus: string;
  value: unknown;
}

interface PromptTopic {
  topic: FortuneReadingTopic;
  evidence: PromptEvidence[];
}

interface PromptSubject {
  subject: ReadingSubjectId;
  topics: PromptTopic[];
}

function getAtPath(value: unknown, path: string): unknown {
  return path.split("/").filter(Boolean).reduce<unknown>((current, segment) => {
    if (!current || typeof current !== "object") return undefined;
    const key = segment.replaceAll("~1", "/").replaceAll("~0", "~");
    return (current as Record<string, unknown>)[key];
  }, value);
}

function hasValue(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.values(value).some(hasValue);
  return true;
}

function isAllowedEvidence(subject: FortuneSubjectResult, reference: ReadingEvidenceReference): boolean {
  const candidates = FORTUNE_TOPIC_INTERPRETATION_RULES;
  const matchingRules = Object.values(candidates).flat().filter((candidate) =>
    candidate.engine === reference.engine && candidate.ruleId === reference.ruleId,
  );
  if (matchingRules.length !== 1) return false;

  const engineResult = subject.engines[reference.engine];
  if (!engineResult.result || engineResult.status === "error" || engineResult.status === "rejected") return false;

  const candidate = matchingRules[0];
  if (candidate.path.startsWith("@palace:")) {
    if (reference.engine !== "ziwei" || !/^\/chart\/palaces\/\d+$/.test(reference.sourcePath)) return false;
    const palaceIndex = Number(reference.sourcePath.split("/").at(-1));
    const expectedCode = candidate.path.slice("@palace:".length);
    const palace = subject.engines.ziwei.result?.chart.palaces[palaceIndex];
    return palace?.palace.code === expectedCode && hasValue(palace);
  }

  return reference.sourcePath === candidate.path && hasValue(getAtPath(engineResult.result, reference.sourcePath));
}

function createSubjectPayload(
  subjectId: ReadingSubjectId,
  subject: FortuneSubjectResult,
  frame: FortuneReadingSubjectFrame,
): PromptSubject {
  const topics = FORTUNE_READING_TOPICS.flatMap((topic) => {
    const topicFrame = frame.topics[topic];
    const evidence = topicFrame.evidence.flatMap((reference) => {
      if (!isAllowedEvidence(subject, reference)) return [];
      const engineResult = subject.engines[reference.engine];
      const result = engineResult.result;
      if (!result) return [];
      const value = getAtPath(result, reference.sourcePath);
      return hasValue(value) ? [{
        engine: reference.engine,
        sourcePath: reference.sourcePath,
        ruleId: reference.ruleId,
        role: reference.role,
        validation: reference.validation,
        uncertaintyCodes: reference.uncertaintyCodes,
        calculationStatus: engineResult.status,
        verificationStatus: engineResult.validation.independentAccuracy,
        value,
      }] : [];
    });
    return evidence.length ? [{ topic, evidence }] : [];
  });

  return { subject: subjectId, topics };
}

export function buildGeminiFortunePrompt(result: FortunePipelineResult): string {
  const subjects: PromptSubject[] = result.product === "compatibility"
    ? [
        createSubjectPayload("firstPerson", result.subjects.firstPerson, result.reading.subjects.firstPerson!),
        createSubjectPayload("secondPerson", result.subjects.secondPerson, result.reading.subjects.secondPerson!),
      ]
    : [createSubjectPayload("single", result.subject, result.reading.subjects.single!)];

  const payload = {
    product: result.product,
    contributionPerspective: { ziwei: "50%", saju: "30%", astrology: "20%", meaning: "qualitative, not a score or weighted sum" },
    subjects,
  };

  return [
    "COSMIC FORTUNE의 계산 근거를 바탕으로 한국어 리딩을 작성하세요.",
    "아래 JSON 데이터만 사용하고 근거에 없는 성격, 사건, 미래를 추측하지 마세요.",
    "각 제공된 주제마다 1~2개의 짧고 부드러운 문장을 작성하세요. 단정·공포 조성·확정적 예언은 금지합니다.",
    "new-year 상품이어도 연도별 계산 근거가 없으므로 특정 연도의 사건이나 운세를 예측하지 마세요.",
    "해석 관점은 자미두수 50%, 사주명리학 30%, 서양 점성술 20%이며 점수로 합산하지 마세요.",
    "validation이 unverified인 근거는 계산 정확성이 독립 검증되지 않았음을 반영해 가능성 표현을 사용하세요.",
    "compatibility에서는 첫 번째 사람과 두 번째 사람을 분리하고 서로 비교하거나 궁합 결론을 만들지 마세요.",
    "입력 데이터에 있는 주제만 반환하고, 근거가 불충분한 주제는 생략하세요. JSON 외의 문장은 쓰지 마세요.",
    "subject는 입력 JSON의 subjects에 실제로 전달된 값만 그대로 사용하고, evidenceRuleIds에는 해당 주제의 실제 ruleId만 넣으세요.",
    '출력 형식 예시: {"subjects":[{"subject":"single","topics":[{"topic":"overallProfile","text":"리딩 문장","evidenceRuleIds":["overall.ziwei.life-palace"]}]}]}',
    `주제 ID: ${FORTUNE_READING_TOPICS.join(", ")}`,
    JSON.stringify(payload),
  ].join("\n");
}

export function hasGeminiEvidence(result: FortunePipelineResult): boolean {
  return result.product === "compatibility"
    ? createSubjectPayload("firstPerson", result.subjects.firstPerson, result.reading.subjects.firstPerson!).topics.length > 0
      || createSubjectPayload("secondPerson", result.subjects.secondPerson, result.reading.subjects.secondPerson!).topics.length > 0
    : createSubjectPayload("single", result.subject, result.reading.subjects.single!).topics.length > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function emptySubjectReading(frame: FortuneReadingSubjectFrame): GeneratedSubjectReading {
  const topics = {} as GeneratedSubjectReading["topics"];
  for (const topic of FORTUNE_READING_TOPICS) {
    const evidence = frame.topics[topic].evidence;
    topics[topic] = { status: "withheld", text: null, evidence };
  }
  return { topics };
}

export function parseGeminiFortuneInterpretation(
  text: string,
  result: FortunePipelineResult,
): GeminiFortuneInterpretation {
  const normalized = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  let parsed: unknown;
  try {
    parsed = JSON.parse(normalized);
  } catch {
    throw new Error("invalid_gemini_json");
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.subjects)) throw new Error("invalid_gemini_structure");

  const frameEntries: Array<[ReadingSubjectId, { subject: FortuneSubjectResult; frame: FortuneReadingSubjectFrame }]> = result.product === "compatibility"
    ? [
        ["firstPerson", { subject: result.subjects.firstPerson, frame: result.reading.subjects.firstPerson! }],
        ["secondPerson", { subject: result.subjects.secondPerson, frame: result.reading.subjects.secondPerson! }],
      ]
    : [["single", { subject: result.subject, frame: result.reading.subjects.single! }]];
  const frameMap = new Map(frameEntries);
  const readings = Object.fromEntries(frameEntries.map(([id, value]) => [id, emptySubjectReading(value.frame)])) as Partial<Record<ReadingSubjectId, GeneratedSubjectReading>>;
  const requestedRules = new Map<ReadingSubjectId, Map<FortuneReadingTopic, Set<string>>>();
  for (const [id, value] of frameEntries) {
    requestedRules.set(id, new Map(FORTUNE_READING_TOPICS.map((topic) => [
      topic,
      new Set(value.frame.topics[topic].evidence.filter((reference) => isAllowedEvidence(value.subject, reference)).map(({ ruleId }) => ruleId)),
    ])));
  }

  const seen = new Set<string>();
  for (const rawSubject of parsed.subjects) {
    if (!isRecord(rawSubject) || typeof rawSubject.subject !== "string" || !Array.isArray(rawSubject.topics)) throw new Error("invalid_gemini_subject");
      const subjectId = rawSubject.subject as ReadingSubjectId;
      if (!requestedRules.has(subjectId)) throw new Error("unexpected_gemini_subject");
    for (const rawTopic of rawSubject.topics) {
      if (!isRecord(rawTopic)) {
        throw new Error("invalid_gemini_topic");
      }
      const topicValue = rawTopic.topic;
      const textValueRaw = rawTopic.text;
      const evidenceRuleIds = rawTopic.evidenceRuleIds;
      if (typeof topicValue !== "string" || typeof textValueRaw !== "string" || !Array.isArray(evidenceRuleIds) || evidenceRuleIds.length === 0) {
        throw new Error("invalid_gemini_topic");
      }
      const topic = topicValue as FortuneReadingTopic;
      const allowed = requestedRules.get(subjectId)?.get(topic);
      const textValue = textValueRaw.trim();
      const key = `${subjectId}:${topic}`;
      if (!FORTUNE_READING_TOPICS.includes(topic) || !allowed?.size || seen.has(key) || !textValue || textValue.length > 500) {
        throw new Error("unexpected_gemini_topic");
      }
      if (!evidenceRuleIds.every((ruleId: unknown) => typeof ruleId === "string" && allowed.has(ruleId))) {
        throw new Error("unmatched_gemini_evidence");
      }
      seen.add(key);
      const frame = frameMap.get(subjectId)?.frame;
      const reading = readings[subjectId];
      if (!frame || !reading) throw new Error("unexpected_gemini_subject");
      reading.topics[topic] = {
        status: "ready",
        text: textValue,
        evidence: frame.topics[topic].evidence.filter((reference) => evidenceRuleIds.includes(reference.ruleId)),
      };
    }
  }

  const subjectHasReading = (reading: GeneratedSubjectReading) =>
    Object.values(reading.topics).some((topic) => topic.status === "ready");
  const completedReadings = Object.values(readings).filter((reading): reading is GeneratedSubjectReading => Boolean(reading));
  const anyReady = completedReadings.some(subjectHasReading);
  const anyWithheld = completedReadings.some((reading) => Object.values(reading.topics).some((topic) => topic.status === "withheld"));
  return result.product === "compatibility"
    ? {
        model: "gemini-3.5-flash-lite",
        status: !anyReady ? "withheld" : anyWithheld ? "partial" : "ready",
        subjects: { single: null, firstPerson: readings.firstPerson!, secondPerson: readings.secondPerson! },
        relationship: { status: "withheld", reason: "relationship-synthesis-not-supported" },
      }
    : {
        model: "gemini-3.5-flash-lite",
        status: !anyReady ? "withheld" : anyWithheld ? "partial" : "ready",
        subjects: { single: readings.single!, firstPerson: null, secondPerson: null },
        relationship: null,
      };
}
