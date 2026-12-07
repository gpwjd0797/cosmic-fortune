# STEP 6.27 — Gemini 해석 품질 평가 기록 구조 설계

확인일: 2026-12-07. 기존 Gemini 결과 타입, API 응답, 근거 매핑과 STEP 6.25~6.26 보고서를 확인했다. 실제 Gemini API 호출, 프롬프트·계산 엔진·UI 수정, 패키지 설치는 하지 않았다. 이번 산출물은 설계 문서다.

## 1. 현재 구조와 공백

- `GeneratedTopicReading`은 주제별 `text`와 `evidence[]`를 함께 반환한다. 각 evidence에 `engine`, `sourcePath`, `ruleId`, `role`, `validation`, `uncertaintyCodes`가 있다.
- Gemini 요청 직전 프롬프트에는 위 메타데이터와 실제 근거 `value`가 포함된다. API 응답은 계산 요약과 해석을 반환하지만, 각 해석 근거 참조에 해당 `value` 스냅샷은 넣지 않는다.
- 결과 데이터는 DB나 파일에 저장되지 않는다. STEP 6.20 기록에도 실제 응답 원문이 없으므로 과거 응답을 복원하거나 소급 평가할 수 없다.
- 현재 품질 테스트는 가짜 응답을 사용한다. 실제 문장과 의미 근거 일치, 문장 간 반복, 일반론 정도를 평가하는 기록은 없다.

따라서 **새로운 상시 저장 기능보다**, 승인된 가상 QA 실행 결과를 수동 검토용 JSON fixture로 저장하는 방식을 우선 제안한다. 실제 입력 프로필, 전체 프롬프트, API 키는 기록하지 않는다.

## 2. 제안 기록 단위

한 파일에 한 번의 QA 실행을 기록한다. 궁합이면 subject를 사람별로 분리하고 관계 합성은 별도 withheld 상태로 둔다. 생성 원문은 수정하지 않고 보존하며, 검토 의견은 별도 필드에 쓴다.

```json
{
  "schemaVersion": "1.0",
  "recordId": "qa-virtual-total-001",
  "recordedAt": "YYYY-MM-DD",
  "sourceKind": "actual-gemini-response",
  "profileRef": "virtual-seoul-standard",
  "product": "total",
  "model": "gemini-3.5-flash-lite",
  "promptContract": "fortune-reading-v1",
  "weights": {
    "ziwei": "50%",
    "saju": "30%",
    "astrology": "20%",
    "meaning": "qualitative-not-score"
  },
  "subjects": [{
    "subjectId": "single",
    "engineStatus": {
      "ziwei": { "calculation": "complete", "structural": "valid", "independentAccuracy": "unverified" },
      "saju": { "calculation": "complete", "structural": "valid", "independentAccuracy": "unverified" },
      "astrology": { "calculation": "complete", "structural": "valid", "independentAccuracy": "unverified" }
    },
    "unsupportedFeatures": ["saju.daewoon", "astrology.ascendant", "astrology.mc", "astrology.houses"],
    "topics": [{
      "topicId": "overallProfile",
      "status": "ready",
      "text": "실제 응답 문장을 그대로 기록",
      "evidence": [{
        "engine": "ziwei",
        "ruleId": "overall.ziwei.life-palace",
        "sourcePath": "/chart/lifePalace",
        "role": "self-context",
        "calculationStatus": "complete",
        "verificationStatus": "unverified",
        "uncertaintyCodes": [],
        "valueSnapshot": "해당 sourcePath에서 실제 전달된 최소 계산값"
      }],
      "review": {
        "grounding": "not-reviewed",
        "unsupportedClaims": [],
        "duplicateWith": [],
        "genericity": null,
        "overcertainty": null,
        "weightPerspective": "not-reviewed",
        "notes": ""
      }
    }],
    "withheldTopics": []
  }],
  "relationship": { "status": "not-applicable" }
}
```

### 필드 사용 기준

- `sourceKind`는 실제 API 결과와 가짜 테스트를 반드시 구분한다. 가짜 응답이면 `mock-test-response`로 기록한다.
- `profileRef`는 `step-6-22-profiles.json`의 가상 프로필 ID만 사용한다. 날짜·시간·이름·출생지·좌표 등 실제 입력값은 넣지 않는다.
- `valueSnapshot`은 그 문장이 참조한 계산 결과의 최소 필드만 저장한다. 생년월일, 출생시각, 좌표, 이름 등 원본 입력을 포함하지 않도록 필드 allowlist를 적용한다. 전체 엔진 결과나 전체 프롬프트를 복사하지 않는다.
- `unsupportedFeatures`는 해당 실행 때 미구현이었던 항목을 명시한다. 상태는 `not-implemented`와 구분되어 기록되며, 모델이 이를 언급했는지는 `review.unsupportedClaims`에 검토자가 적는다.
- `withheldTopics`에는 주제 ID와 보류 사유 코드만 기록하고 문장은 저장하지 않는다.
- `review`는 실행 시 모델이 만든 평가가 아니라 사람이 사후 작성한다. `grounding`: `supported` / `mixed` / `unsupported` / `not-reviewed`; `genericity`: 1(구체적)~5(일반론) 또는 null; `overcertainty`: true/false/null로 제한한다.
- `weightPerspective`는 수치 비율 판정이 아니라, 문장별 근거 출처가 제품의 해석 관점과 어긋나는지에 대한 정성 메모다. 점수 합산은 하지 않는다.

## 3. 개인정보 및 보안 경계

기록에서 제외할 항목: API 키·인증 헤더, 닉네임/이름, 생년월일 원문, 출생시간 원문, 국가·도시 원문, 좌표, 사용자 요청 본문, 전체 프롬프트, 서버 로그 원문. 계산 근거 스냅샷을 포함하더라도 `sourcePath`별 허용 필드만 저장한다. 실제 이용자 데이터는 QA fixture로 저장하지 않고 가상 프로필만 사용한다.

이 기록은 저장 동의나 서비스 데이터베이스를 새로 만드는 설계가 아니다. 향후 QA fixture 작성 전에는 가상 프로필 사용 여부와 민감 필드 제거를 확인한다. 실제 응답 텍스트 자체에도 개인정보가 우발적으로 포함되지 않았는지 검토한 뒤에만 보존한다.

## 4. 7개 주제 품질 검토표

각 `ready` 주제에 한 문장 단위로 근거 일치 여부를 기록하고, 주제 전체 수준으로 중복·일반론을 평가한다.

| 항목 | 기록 방법 |
|---|---|
| 문장-근거 일치 | 모든 핵심 주장이 연결된 `ruleId`와 `valueSnapshot`에 의해 뒷받침되는지 `grounding`으로 판정. 서로 다른 주장은 문장별 검토 메모에 각각 기록. |
| 미구현 기능 | 사주 대운, ASC, MC, 하우스 등 고정 capability 목록과 실제 문장 대조 후 `unsupportedClaims`에 항목 기록. |
| 반복 | 동일 subject의 주제 사이에 의미가 겹치면 `duplicateWith`에 주제 ID 기록. |
| 일반론 | 입력 근거의 구체적 특징과 연결되지 않는 상투 문장은 `genericity`를 높게 평가하고 근거를 메모. |
| 단정성 | 확정 예언·불안 유발·인과 단정 여부를 `overcertainty`와 메모로 기록. |
| 관점 비중 | 사용된 엔진 및 근거 필드의 분포를 확인하되 50:30:20 수치 할당을 강제하지 않는다. 점성술 근거가 없는 주제에 점성술 해석을 억지로 요구하지 않는다. |
| 보류 | 모델이 내놓지 않은 주제는 `withheldTopics`로 확인하고, 근거가 부족한데 문장을 생성했다면 `unsupported`로 검토. |

## 5. `lifeFlow` 매핑 검토

현재 `lib/fortune-pipeline/evidence-mapping.ts`의 `lifeFlow` 후보는 자미두수 `/chart/majorLimits`와 사주 `/chart/pillars/year`다. 근거 매핑은 하나라도 값이 있으면 주제를 프롬프트에 포함하므로 **사주 연주만 있는 경우에도 `lifeFlow` 문장 생성이 가능하다.** 연주 필드는 시간 흐름이나 대운 계산 결과가 아니다. 프롬프트의 미래 예측 금지 지시가 있더라도, 주제 자체가 생성 대상으로 열리는 상태는 보수적 보류 원칙과 어긋날 여지가 있다.

**권장 최소 수정안(이번에는 미적용):** `lifeFlow`의 Saju 연주 후보를 제거하고, 유효한 시간 범위 계산 결과가 실제로 존재할 때만 주제를 열도록 한다. 현재 구현상 이를 만족하는 후보는 자미두수 `majorLimits`뿐이므로, 해당 값이 없거나 엔진 실패/거부면 `lifeFlow`를 withheld로 유지한다. 사주 대운이 향후 구현·검증되면 별도 `ruleId`와 범위 기준을 정해 추가한다. 이는 evidence mapping 정책 변경이며 사주 계산 공식이나 Gemini 프롬프트 변경은 필요하지 않다.

## 6. 필요한 최소 수정 사항 및 결정

기록 구조 자체를 위해 **이번 단계의 코드 변경은 필요하지 않다.** 기존 응답에는 실제 문장과 선택된 근거 참조가 함께 있어 수동 QA 기록의 바탕으로 재사용할 수 있다. 다만 근거 참조만으로는 당시 전달된 정확한 계산값을 재현하기 어려우므로, 향후 실제 품질 평가 fixture를 만들 때 `valueSnapshot`을 추가로 기록해야 한다.

향후 구현을 승인받아 진행할 때의 최소 범위:

1. `docs/verification/` 아래 버전 고정 JSON Schema 또는 형식 문서와 가상 QA fixture 1건을 추가한다. 자동 영구 저장/DB/로그 기록은 도입하지 않는다.
2. 실제 Gemini 요청을 수행하는 별도 검증 단계에서만, prompt builder가 사용한 allowlisted 근거 값과 파싱된 text/evidence refs를 fixture로 수동 내보낸다. 현재 요청에서는 실제 호출하지 않는다.
3. 별도로 승인되면 `lifeFlow` 후보에서 사주 연주만으로 주제가 열리는 경우를 차단하고 회귀 테스트를 추가한다.

### 확인 파일

- `lib/ai/gemini/fortune-reading.ts`
- `app/api/fortune-reading/route.ts`
- `lib/fortune-pipeline/evidence-mapping.ts`
- `lib/fortune-pipeline/types.ts`
- `lib/ai/gemini/__tests__/fortune-reading.test.ts`
- `app/api/fortune-reading/__tests__/route.test.ts`
- `docs/verification/STEP-6.25-PIPELINE-AUDIT.md`
- `docs/verification/STEP-6.26-READING-QUALITY.md`

문서 작성 외 코드·UI 변경, 실제 API 호출, 테스트 실행은 하지 않았다.
