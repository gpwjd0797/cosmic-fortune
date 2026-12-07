"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { findKoreanProvince, KOREAN_PROVINCES } from "@/lib/birthplaces";
import { getLocalDateString, validateBirthInfo, type BirthInfoErrors, type BirthInfoField } from "@/lib/birth-validation";
import type { BirthInfoDraft, BirthProfile, GenderSelection } from "@/types/birth-profile";
import type { ProductInfo } from "@/types/product";
import { FORTUNE_READING_TOPICS, type FortuneReadingTopic } from "@/lib/fortune-pipeline/types";
import type { GeneratedSubjectReading, GeminiFortuneInterpretation } from "@/lib/ai/gemini/fortune-reading";

type FormId = "solo" | "first-person" | "second-person";

function createInitialDraft(): BirthInfoDraft {
  return {
    nickname: "",
    gender: null,
    birthDate: "",
    calendarType: "",
    isLeapMonth: null,
    timePeriod: "AM",
    hour: "",
    minute: "",
    isBirthTimeUnknown: true,
    birthCountry: "",
    birthCity: "",
    timezone: null,
    latitude: null,
    longitude: null,
    consentToSave: false,
  };
}

function toBirthProfile(draft: BirthInfoDraft, product: ProductInfo["id"], timestamp: string): BirthProfile {
  const hour = Number(draft.hour);
  const hour24 = draft.timePeriod === "PM" ? (hour % 12) + 12 : hour % 12;

  return {
    product,
    nickname: draft.nickname.trim() || null,
    gender: draft.gender,
    birthDate: draft.birthDate,
    calendarType: draft.calendarType === "lunar" ? "lunar" : "solar",
    isLeapMonth: draft.calendarType === "lunar" && draft.isLeapMonth === true,
    birthTime: draft.isBirthTimeUnknown ? null : { hour24, minute: Number(draft.minute) },
    isBirthTimeUnknown: draft.isBirthTimeUnknown,
    birthCountry: draft.birthCountry,
    birthCity: draft.birthCity.trim(),
    timezone: draft.timezone,
    latitude: draft.latitude,
    longitude: draft.longitude,
    consentToSave: draft.consentToSave,
    consentTimestamp: draft.consentToSave ? timestamp : null,
  };
}

const READING_TOPIC_LABELS: Record<FortuneReadingTopic, string> = {
  overallProfile: "기본 성향",
  personalityAndBehavior: "성격과 행동 특성",
  strengthsAndGrowth: "강점과 보완점",
  relationships: "대인관계",
  workAndCareer: "직업 및 재능",
  moneyDisposition: "재물 성향",
  lifeFlow: "인생 흐름",
};

interface FortuneReadingResponse {
  calculation: {
    status: "complete" | "partial" | "rejected";
    subjects: Record<string, Record<string, {
      status: string;
      structuralValidation: string;
      independentAccuracy: string;
      errorCode: string | null;
      uncertainty: string[];
      output: Record<string, unknown> | null;
      rules: Record<string, unknown> | null;
    }>>;
  };
  interpretation: GeminiFortuneInterpretation;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return <p className="birth-error" id={id} role="alert">{message}</p>;
}

interface PersonBirthFormProps {
  id: FormId;
  title: string;
  description: string;
  value: BirthInfoDraft;
  errors: BirthInfoErrors;
  onChange: (value: BirthInfoDraft) => void;
}

function PersonBirthForm({ id, title, description, value, errors, onChange }: PersonBirthFormProps) {
  const today = getLocalDateString();
  const provinceListId = `province-suggestions-${id}`;
  const selectedProvince = findKoreanProvince(value.birthCity);

  function update(patch: Partial<BirthInfoDraft>) {
    onChange({ ...value, ...patch });
  }

  const describedBy = (field: BirthInfoField, hintId?: string) => {
    const ids = [errors[field] ? `${id}-${field}-error` : "", hintId ?? ""].filter(Boolean);
    return ids.length ? ids.join(" ") : undefined;
  };

  return (
    <section className="birth-person-card" aria-labelledby={`${id}-title`}>
      <div className="birth-person-heading">
        <span className="birth-step">BIRTH DETAILS</span>
        <h2 id={`${id}-title`}>{title}</h2>
        <p>{description}</p>
      </div>

      <div className="birth-field">
        <label className="birth-label" htmlFor={`${id}-nickname`}>이름 또는 닉네임 <span>선택</span></label>
        <input
          id={`${id}-nickname`}
          className="birth-input"
          type="text"
          value={value.nickname}
          maxLength={30}
          autoComplete="off"
          placeholder="부르고 싶은 이름 (최대 30자)"
          aria-invalid={Boolean(errors.nickname)}
          aria-describedby={describedBy("nickname")}
          onChange={(event) => {
            update({ nickname: event.target.value });
          }}
        />
        <FieldError id={`${id}-nickname-error`} message={errors.nickname} />
        <p className="birth-hint">입력하지 않아도 이용할 수 있어요. 실명 대신 닉네임을 사용해도 됩니다.</p>
      </div>

      <fieldset className="birth-field birth-fieldset">
        <legend className="birth-label">성별 <span>선택</span></legend>
        <p className="birth-hint birth-hint-top">전통 명리 해석에 필요한 경우에만 활용할 예정이며, 선택하지 않아도 됩니다.</p>
        <div className="birth-choice-row">
          {([
            ["female", "여성"],
            ["male", "남성"],
            ["unspecified", "선택 안 함"],
          ] as const).map(([gender, label]) => (
            <label className={`birth-choice ${value.gender === gender ? "is-selected" : ""}`} key={gender}>
              <input
                type="radio"
                name={`${id}-gender`}
                value={gender}
                checked={value.gender === gender}
                onChange={() => update({ gender: gender as GenderSelection })}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="birth-field">
        <label className="birth-label" htmlFor={`${id}-birthDate`}>생년월일 <span className="required-label">필수</span></label>
        <input
          id={`${id}-birthDate`}
          className="birth-input"
          type="date"
          value={value.birthDate}
          max={today || undefined}
          autoComplete="off"
          aria-invalid={Boolean(errors.birthDate)}
          aria-describedby={describedBy("birthDate")}
          onChange={(event) => {
            update({ birthDate: event.target.value });
          }}
        />
        <FieldError id={`${id}-birthDate-error`} message={errors.birthDate} />
      </div>

      <fieldset className="birth-field birth-fieldset">
        <legend className="birth-label">달력 유형 <span className="required-label">필수</span></legend>
        <div className="birth-choice-row">
          {([
            ["solar", "양력"],
            ["lunar", "음력"],
          ] as const).map(([calendarType, label]) => (
            <label className={`birth-choice ${value.calendarType === calendarType ? "is-selected" : ""}`} key={calendarType}>
              <input
                type="radio"
                name={`${id}-calendar`}
                value={calendarType}
                checked={value.calendarType === calendarType}
                onChange={() => {
                  update({ calendarType, isLeapMonth: calendarType === "solar" ? false : null });
                }}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <FieldError id={`${id}-calendarType-error`} message={errors.calendarType} />
        {value.calendarType === "lunar" && (
          <div className="birth-subfield">
            <span className="birth-label">윤달인가요? <span className="required-label">필수</span></span>
            <div className="birth-choice-row birth-choice-row-small">
              {([[false, "아니요"], [true, "네, 윤달이에요"]] as const).map(([isLeapMonth, label]) => (
                <label className={`birth-choice ${value.isLeapMonth === isLeapMonth ? "is-selected" : ""}`} key={String(isLeapMonth)}>
                  <input
                    type="radio"
                    name={`${id}-leap-month`}
                    checked={value.isLeapMonth === isLeapMonth}
                    onChange={() => {
                      update({ isLeapMonth });
                    }}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <FieldError id={`${id}-isLeapMonth-error`} message={errors.isLeapMonth} />
          </div>
        )}
      </fieldset>

      <fieldset className="birth-field birth-fieldset">
        <legend className="birth-label">출생 시간</legend>
        <label className="birth-checkbox birth-unknown-time">
          <input
            type="checkbox"
            checked={value.isBirthTimeUnknown}
            onChange={(event) => {
              update({ isBirthTimeUnknown: event.target.checked, hour: "", minute: "" });
            }}
          />
          <span>출생 시간을 모릅니다</span>
        </label>
        {value.isBirthTimeUnknown ? (
          <p className="birth-hint birth-time-note">시간을 모르는 상태로 전달하며, 임의의 시각을 대신 넣지 않습니다.</p>
        ) : (
          <div className="birth-time-fields">
            <label className="sr-only" htmlFor={`${id}-period`}>오전 또는 오후</label>
            <select
              id={`${id}-period`}
              className="birth-input"
              value={value.timePeriod}
              onChange={(event) => update({ timePeriod: event.target.value as BirthInfoDraft["timePeriod"] })}
            >
              <option value="AM">오전</option>
              <option value="PM">오후</option>
            </select>
            <label className="sr-only" htmlFor={`${id}-hour`}>시</label>
            <select
              id={`${id}-hour`}
              className="birth-input"
              value={value.hour}
              aria-invalid={Boolean(errors.hour)}
              aria-describedby={describedBy("hour")}
              onChange={(event) => {
                update({ hour: event.target.value });
              }}
            >
              <option value="">시</option>
              {Array.from({ length: 12 }, (_, index) => index + 1).map((hour) => <option key={hour} value={hour}>{hour}시</option>)}
            </select>
            <label className="sr-only" htmlFor={`${id}-minute`}>분</label>
            <input
              id={`${id}-minute`}
              className="birth-input"
              type="number"
              min={0}
              max={59}
              inputMode="numeric"
              placeholder="분"
              value={value.minute}
              aria-invalid={Boolean(errors.minute)}
              aria-describedby={describedBy("minute")}
              onChange={(event) => {
                update({ minute: event.target.value });
              }}
            />
          </div>
        )}
        <FieldError id={`${id}-hour-error`} message={errors.hour} />
        <FieldError id={`${id}-minute-error`} message={errors.minute} />
      </fieldset>

      <fieldset className="birth-field birth-fieldset">
        <legend className="birth-label">출생 장소 <span className="required-label">필수</span></legend>
        <div className="birth-location-grid">
          <div>
            <label className="birth-label birth-label-small" htmlFor={`${id}-city`}>시·도 검색 및 선택</label>
            <input
              id={`${id}-city`}
              className="birth-input"
              type="search"
              list={provinceListId}
              autoComplete="off"
              placeholder="17개 시·도 이름을 검색하거나 선택"
              value={value.birthCity}
              aria-invalid={Boolean(errors.birthCity)}
              aria-describedby={describedBy("birthCity", `${id}-city-hint`)}
              onChange={(event) => {
                const name = event.target.value;
                const province = findKoreanProvince(name);
                update({
                  birthCountry: province ? "대한민국" : "",
                  birthCity: name,
                  timezone: province?.timezone ?? null,
                  latitude: province?.latitude ?? null,
                  longitude: province?.longitude ?? null,
                });
              }}
            />
            <datalist id={provinceListId}>
              {KOREAN_PROVINCES.map((province) => <option key={province.adminCode} value={province.name} />)}
            </datalist>
            <FieldError id={`${id}-birthCity-error`} message={errors.birthCity} />
          </div>
        </div>
        <p className="birth-hint" id={`${id}-city-hint`}>
          {selectedProvince
            ? `${selectedProvince.name} 대표 위치를 사용합니다. 시·군·구, 읍·면·동, 도로명주소와 해외 지역은 지원하지 않습니다.`
            : "대한민국의 17개 시·도만 지원합니다. 검색 목록에서 정확한 이름을 선택해 주세요."}
        </p>
        <p className="birth-location-status" aria-live="polite">
          시간대: {selectedProvince?.timezone ?? "미확정"} · 위도: {selectedProvince?.latitude ?? "미확정"} · 경도: {selectedProvince?.longitude ?? "미확정"}
        </p>
      </fieldset>

      <label className="birth-checkbox birth-save-consent">
        <input
          type="checkbox"
          checked={value.consentToSave}
          onChange={(event) => update({ consentToSave: event.target.checked })}
        />
        <span>향후 서비스에서 출생정보를 저장하는 데 동의합니다 <b>선택</b></span>
      </label>
    </section>
  );
}

export function BirthIntake({ product }: { product: ProductInfo }) {
  const isCompatibility = product.id === "compatibility";
  const [firstPerson, setFirstPerson] = useState<BirthInfoDraft>(createInitialDraft);
  const [secondPerson, setSecondPerson] = useState<BirthInfoDraft>(createInitialDraft);
  const [firstErrors, setFirstErrors] = useState<BirthInfoErrors>({});
  const [secondErrors, setSecondErrors] = useState<BirthInfoErrors>({});
  const [validationAttempted, setValidationAttempted] = useState(false);
  const [notice, setNotice] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [reading, setReading] = useState<FortuneReadingResponse | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationAttempted(true);
    setNotice("");
    setReading(null);

    const drafts = isCompatibility ? [firstPerson, secondPerson] : [firstPerson];
    const errors = drafts.map((draft) => validateBirthInfo(draft));
    setFirstErrors(errors[0] ?? {});
    setSecondErrors(errors[1] ?? {});

    if (errors.some((personErrors) => Object.keys(personErrors).length > 0)) {
      setNotice("표시된 항목을 확인해 주세요.");
      return;
    }

    const timestamp = new Date().toISOString();
    const preparedProfiles = drafts.map((draft) => toBirthProfile(draft, product.id, timestamp));
    const requestBody = product.id === "compatibility"
      ? { product: product.id, firstPerson: preparedProfiles[0], secondPerson: preparedProfiles[1] }
      : { product: product.id, profile: preparedProfiles[0] };

    setIsGenerating(true);
    setNotice("출생정보를 계산하고 근거가 있는 주제의 리딩을 생성하고 있어요.");
    try {
      const response = await fetch("/api/fortune-reading", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });
      const payload: unknown = await response.json();
      if (!response.ok || !payload || typeof payload !== "object" || !("interpretation" in payload) || !("calculation" in payload)) {
        const message = payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
          ? payload.error
          : "리딩을 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.";
        throw new Error(message);
      }
      setReading(payload as FortuneReadingResponse);
      setNotice("계산과 리딩 생성이 완료됐어요. 이 요청의 입력정보는 저장되지 않습니다.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "리딩 생성 중 문제가 생겼습니다. 다시 시도해 주세요.");
    } finally {
      setIsGenerating(false);
    }
  }

  function updateFirstPerson(value: BirthInfoDraft) {
    setFirstPerson(value);
    setFirstErrors(validationAttempted ? validateBirthInfo(value) : {});
    setNotice("");
    setReading(null);
  }

  function updateSecondPerson(value: BirthInfoDraft) {
    setSecondPerson(value);
    setSecondErrors(validationAttempted ? validateBirthInfo(value) : {});
    setNotice("");
    setReading(null);
  }

  return (
    <div className="site-shell birth-shell">
      <header className="site-header birth-header">
        <Link className="brand" href="/" aria-label="COSMIC FORTUNE 홈">
          <span className="brand-icon" aria-hidden="true">✦</span>
          <span className="brand-wordmark">COSMIC <span>FORTUNE</span></span>
        </Link>
        <Link className="header-link" href="/#readings">상품 다시 선택 <span aria-hidden="true">↗</span></Link>
      </header>

      <main className="birth-page section-wrap">
        <div className="birth-page-intro">
          <p className="eyebrow"><span className="eyebrow-dot" /> YOUR COSMIC PROFILE</p>
          <p className="birth-product-kicker">{product.englishName}</p>
          <h1>{product.name}<br /><span>출생정보 입력</span></h1>
          <p className="birth-intro-copy">정확한 해석을 위해 필요한 정보를 입력해 주세요.<br />이름은 선택이며, 출생시간을 몰라도 계속할 수 있어요.</p>
        </div>

        <div className="birth-product-summary">
          <span className={`birth-product-symbol tone-${product.tone}`} aria-hidden="true">{product.symbol}</span>
          <div><span>선택한 운세</span><strong>{product.name}</strong></div>
          <span className="birth-product-code">{product.number} / 03</span>
        </div>

        <section className="birth-privacy-note" aria-labelledby="privacy-title">
          <h2 id="privacy-title">출생정보와 저장 동의 안내</h2>
          <div className="birth-privacy-grid">
            <div><strong>저장될 수 있는 정보</strong><p>닉네임, 선택한 성별, 생년월일과 달력 유형, 출생시간, 국가와 도시이며, 검증된 장소 정보가 확인되면 시간대와 좌표가 포함될 수 있습니다.</p></div>
            <div><strong>이용 목적</strong><p>저장 기능이 마련된 뒤, 다음 이용 때 입력정보를 불러와 편리하게 이용하도록 하기 위한 목적입니다.</p></div>
            <div className="birth-privacy-wide"><strong>AI 분석 처리</strong><p>리딩을 요청하면 입력정보는 서버에서 계산에 일시 사용됩니다. 이름, 생년월일 원문, 출생지, 저장 동의 정보는 Gemini에 전달하지 않고, 계산된 주제별 근거와 불확실성 정보만 전달합니다. 이 요청의 입력정보와 결과는 데이터베이스나 브라우저 저장소에 보관하지 않습니다.</p></div>
            <div className="birth-privacy-wide"><strong>보유 기간과 삭제 방법</strong><p>현재 정해진 보유 기간이나 삭제 절차는 없습니다. 실제 저장 기능을 만들 때 개인정보 처리방침에 먼저 안내할 예정이며, 이번 단계에서는 어떤 정보도 저장하지 않습니다.</p></div>
          </div>
          {isCompatibility && <p className="birth-privacy-reminder">궁합은 두 사람 각각의 저장 동의를 따로 받습니다. 한 사람의 동의가 다른 사람의 정보에 적용되지 않습니다.</p>}
        </section>

        <form className="birth-form" noValidate onSubmit={handleSubmit}>
          {isCompatibility ? (
            <>
              <PersonBirthForm
                id="first-person"
                title="첫 번째 사람"
                description="먼저 한 사람의 정보를 입력해 주세요."
                value={firstPerson}
                errors={firstErrors}
                onChange={updateFirstPerson}
              />
              <PersonBirthForm
                id="second-person"
                title="두 번째 사람"
                description="첫 번째 사람과 별도로 입력하고 검증합니다."
                value={secondPerson}
                errors={secondErrors}
                onChange={updateSecondPerson}
              />
            </>
          ) : (
            <PersonBirthForm
              id="solo"
              title="나의 출생정보"
              description="입력한 정보는 이 페이지 안에서만 임시로 사용됩니다."
              value={firstPerson}
              errors={firstErrors}
              onChange={updateFirstPerson}
            />
          )}

          {notice && <p className={`birth-form-notice ${reading ? "is-success" : isGenerating ? "is-success" : "is-error"}`} role="status">{notice}</p>}
          <button className="button button-primary birth-submit" type="submit" disabled={isGenerating}>
            {isGenerating ? "리딩 생성 중…" : "운세 리딩 받기"} <span aria-hidden="true">→</span>
          </button>
          <p className="birth-submit-caption">제출한 출생정보는 계산을 위해 일시 처리되며 저장되지 않습니다. 이름·생년월일 원문·출생지는 Gemini에 전달하지 않고, 관련 계산 근거만 전달합니다.</p>
        </form>

        {reading && <ReadingResults interpretation={reading.interpretation} calculation={reading.calculation} productName={product.name} />}

        <div className="birth-back-link"><Link href="/#readings">← 다른 운세 상품 보기</Link></div>
      </main>

      <footer className="site-footer section-wrap birth-footer">
        <span className="brand-wordmark">COSMIC <span>FORTUNE</span></span>
        <p>입력정보는 이 페이지를 벗어나면 유지되지 않습니다.</p>
      </footer>
    </div>
  );
}

function ReadingResults({ interpretation, calculation, productName }: { interpretation: GeminiFortuneInterpretation; calculation: FortuneReadingResponse["calculation"]; productName: string }) {
  const subjects: Array<{ id: string; title: string; result: GeneratedSubjectReading }> = interpretation.subjects.single
    ? [{ id: "single", title: "나의 리딩", result: interpretation.subjects.single }]
    : [
        ...(interpretation.subjects.firstPerson ? [{ id: "first", title: "첫 번째 사람", result: interpretation.subjects.firstPerson }] : []),
        ...(interpretation.subjects.secondPerson ? [{ id: "second", title: "두 번째 사람", result: interpretation.subjects.secondPerson }] : []),
      ];

  return (
    <section className="fortune-reading-results" aria-labelledby="fortune-reading-title" aria-live="polite">
      <p className="eyebrow"><span className="eyebrow-dot" /> YOUR READING</p>
      <h2 id="fortune-reading-title">{productName} 리딩</h2>
      <p className="fortune-reading-disclaimer">계산 결과를 바탕으로 생성한 참고용 해석입니다. 현재 세 계산 체계의 독립 정확성 검증은 완료되지 않았습니다.</p>
      {subjects.map(({ id, title, result }) => (
        <section className="fortune-reading-subject" key={id} aria-labelledby={`fortune-reading-${id}`}>
          <h3 id={`fortune-reading-${id}`}>{title}</h3>
          <details className="fortune-calculation-details">
            <summary>계산 결과와 기준 확인</summary>
            {Object.entries(calculation.subjects[id === "first" ? "firstPerson" : id === "second" ? "secondPerson" : "single"] ?? {}).map(([engine, detail]) => (
              <article className="fortune-calculation-engine" key={engine}>
                <h4>{engine === "ziwei" ? "자미두수" : engine === "saju" ? "사주명리학" : "서양 점성술"} · {detail.status}</h4>
                <p>구조 검사: {detail.structuralValidation} · 독립 정확도: {detail.independentAccuracy}</p>
                {detail.output && <pre>{JSON.stringify(detail.output, null, 2)}</pre>}
                {detail.rules && <p>적용 기준: {JSON.stringify(detail.rules)}</p>}
                {detail.uncertainty.length > 0 && <p>불확실성: {detail.uncertainty.join(", ")}</p>}
                {detail.errorCode && <p>계산 상태 코드: {detail.errorCode}</p>}
              </article>
            ))}
          </details>
          <div className="fortune-reading-topics">
            {FORTUNE_READING_TOPICS.map((topic) => {
              const item = result.topics[topic];
              return item.status === "ready" && item.text
                ? <article className="fortune-reading-topic" key={topic}>
                    <h4>{READING_TOPIC_LABELS[topic]}</h4>
                    <p>{item.text}</p>
                    <div className="fortune-reading-evidence" aria-label="해석에 사용한 계산 근거">
                      {Array.from(new Set(item.evidence.map(({ engine }) => engine))).map((engine) => <span key={engine}>{engine === "ziwei" ? "자미두수" : engine === "saju" ? "사주명리학" : "서양 점성술"}</span>)}
                      <span>계산 정확도 독립 검증 미완료</span>
                    </div>
                  </article>
                : <article className="fortune-reading-topic is-withheld" key={topic}>
                    <h4>{READING_TOPIC_LABELS[topic]}</h4>
                    <p>계산 근거가 충분하지 않아 이번 리딩에서는 보류했습니다.</p>
                    {item.evidence.length > 0 && <div className="fortune-reading-evidence">{Array.from(new Set(item.evidence.map(({ engine }) => engine))).map((engine) => <span key={engine}>{engine === "ziwei" ? "자미두수" : engine === "saju" ? "사주명리학" : "서양 점성술"}</span>)}</div>}
                  </article>;
            })}
          </div>
          {!FORTUNE_READING_TOPICS.some((topic) => result.topics[topic].status === "ready") && <p className="fortune-reading-empty">현재 입력으로 제공할 수 있는 리딩 근거가 부족해요.</p>}
        </section>
      ))}
      {interpretation.relationship && <p className="fortune-reading-disclaimer">두 사람을 비교하는 궁합 결론은 현재 계산 규칙이 준비되지 않아 보류했습니다.</p>}
    </section>
  );
}
