# STEP 6.28 — 실제 Gemini 운세 응답 샘플 확보

확인일: 2026-12-07

## 실행 결과

실제 Gemini 리딩 샘플은 확보하지 못했다. 기존 개발 서버가 응답하는 것을 확인한 뒤, 요청한 가상 프로필로 `POST /api/fortune-reading`을 **한 번** 보냈다. API Route는 **HTTP 502**를 반환했다. 추가 호출은 하지 않았다.

서버 로그에는 `[Gemini fortune reading] Provider request failed`가 남아 있어 요청이 계산 후 Gemini provider 호출 경로까지 진행된 것은 확인된다. 다만 로그에 오류 세부 필드가 `{}`로 기록되어 실제 Gemini upstream HTTP 상태, provider 오류 코드와 원문 오류 메시지는 확인할 수 없다. 따라서 HTTP 502는 COSMIC FORTUNE Route의 응답 상태이며, 이를 Gemini 서버의 상태 코드로 간주하지 않는다.

## 결과 데이터

- 계산 파이프라인은 Gemini 호출 전에 실행되지만, Gemini 호출 실패 시 Route는 계산 요약을 응답하지 않는다. 따라서 이번 요청의 계산 결과를 응답에서 회수할 수 없었다.
- Gemini가 반환한 유효 응답이 없어 7개 주제별 문장, `ruleId`, `sourcePath`, 독립 검증 상태도 확보되지 않았다.
- 문장을 임의 생성하거나 이전 mock 문장으로 대체하지 않았다.

## 개인정보 및 변경 범위

가상 프로필로 요청했으며, API 키 값은 출력하거나 기록하지 않았다. 요청 프로필 원문 및 출생정보도 이 문서에 저장하지 않았다. 코드, UI, 프롬프트, 계산 엔진, 환경변수는 수정하지 않았고 새 패키지도 설치하지 않았다.

## 판정

실제 API Route 요청: 1회. 실제 Gemini 결과 샘플: 미확보. 실패 원인 범위: Gemini provider 요청 실패가 서버 로그에 확인되나, 정확한 upstream 오류는 접근 가능한 로그에 없어 **미확인**. 요청 조건에 따라 재시도하지 않았다.

## 후속 — HTTP 502 원인 진단

확인일: 2026-12-07. 기존 로그와 코드만 확인했다. Gemini API를 재호출하지 않았다.

### 실제 상태 및 분류

- 클라이언트가 받은 **HTTP 502는 COSMIC FORTUNE의 `/api/fortune-reading` 응답 코드**다. Gemini upstream 상태 코드는 현재 로그에서 복원할 수 없다.
- 기존 로그에는 `[Gemini fortune reading] Provider request failed {}`가 기록되어 있다. route의 해당 로그 분기는 `GeminiUpstreamError`에서만 실행되고, 이 오류는 Gemini `fetch`가 비정상 HTTP 응답(`response.ok === false`)을 받은 뒤 발생한다. 따라서 확인 가능한 범위에서는 **일반 네트워크 연결 예외보다 provider의 HTTP 오류**에 해당한다.
- 실제 Gemini HTTP 상태 코드, provider 오류 코드와 메시지는 로그에 남아 있지 않아 원인이 인증, quota/rate limit, 일시적 provider 장애 또는 계정별 모델 접근 문제 중 무엇인지 특정할 수 없다.
- route 코드는 `httpStatus`, `providerStatus`, `providerCode`, `message`를 로그 객체로 전달하지만 개발 로그에는 객체가 `{}`로 저장돼 있다. 이 실행 로그만으로 세부 진단값을 볼 수 없는 것이 직접적인 진단 한계다.

### 모델·요청 설정

- 현재 설정: `POST https://generativelanguage.googleapis.com/v1beta/interactions`, 모델 `gemini-3.5-flash-lite`, `x-goog-api-key` 헤더, JSON `{ "model": ..., "input": "..." }`.
- Google 공식 Gemini API 문서는 `gemini-3.5-flash-lite`를 안정 버전 모델 ID로 기재하고, Interactions API의 `v1beta/interactions`에 문자열 `input`을 보내는 예시를 제공한다. 따라서 확인한 설정만으로는 모델 ID 또는 URL·JSON 형식 오류를 502의 원인으로 지목할 근거가 없다. API 문서의 별도 마이그레이션 예시에는 `v1beta2` 경로도 있어 버전 예시가 문서마다 다르지만, 현재 코드의 `v1beta`도 공식 API 예시에 존재한다.
- Context7을 통해 확인한 공식 문서: [Gemini 3.5 Flash-Lite 모델](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite), [Interactions API 시작 안내](https://ai.google.dev/gemini-api/docs/get-started), [Interactions API 마이그레이션 안내](https://ai.google.dev/gemini-api/docs/migrate-to-interactions), [API 오류 안내](https://ai.google.dev/gemini-api/docs/api-errors). 문서 조회는 했지만 생성 API 요청은 추가하지 않았다.

### API 키 설정 여부

- 점검 시 `.env.local`에 `GEMINI_API_KEY`가 비어 있지 않게 설정된 사실만 확인했다. 키 문자열은 읽거나 출력하지 않았다.
- route가 키 미설정 오류(HTTP 503)가 아니라 provider 오류(HTTP 502) 분기로 들어갔으므로 호출 프로세스에는 키 값이 전달된 것으로 판단된다. 다만 키가 유효한지, 해당 프로젝트에서 모델 접근 권한이 있는지는 upstream 상태 코드가 없어 확인할 수 없다.

### 필요한 조치

새 API 호출 없이 원인을 더 특정할 수 없다. 다음에 코드 변경을 승인받아 진단을 개선할 때에는 현재 route 로그에서 비어 버리는 안전한 오류 필드(`httpStatus`, `providerStatus`, `providerCode`, 키가 제거된 제한 길이 메시지)가 유지되도록 로깅 경로를 확인해야 한다. 이때도 API 키, 프롬프트, 출생정보는 로그에 남기지 않는다. 현재 단계에서는 코드 변경과 재호출을 하지 않았다.

## 후속 재시도 — 기존 운세 API Route로 실제 응답 확보

확인일: 2026-12-07. 기존 `/api/fortune-reading` 경로로 가상 테스트 프로필 요청을 **1회** 보냈고 **HTTP 200**을 받았다. 모델은 `gemini-3.5-flash-lite`, 해석 상태는 `ready`, 7개 주제 모두 `ready`였다. 이는 실제 API 응답이며 mock 결과가 아니다. API 키와 입력 프로필 원문은 저장하지 않았다.

### 계산 요약

| 엔진 | 계산 상태 | 구조 검사 | 독립 정확도 | 반환된 계산 요약 |
|---|---|---|---|---|
| 자미두수 | partial | valid | unverified | 연간지 甲戌, 명궁, 신궁 부처궁, 화육국, 주성 14개. 규칙 `cosmic-ziwei-1.0.0`, `iztro@2.6.5`. 불확실성: `chart_rules_not_independently_verified`, `true_solar_time_not_applied`, `major_limit_requires_gender`. |
| 사주 | complete | valid | unverified | 년주 甲戌, 월주 壬申, 일주 甲戌, 시주 己巳. 일간 甲. 오행 출현 수(겉: 목2·화1·토3·금1·수1, 지장간: 목0·화3·토4·금4·수1). 규칙 `cosmic-saju-0.1.0`, 연주 입춘 순간, 월주 12절 순간, 날짜 경계 자정, 시간대 `Asia/Seoul`, 진태양시 미적용. |
| 서양 점성술 | complete | valid | unverified | 태양 사자자리, 달 사수자리, 상승궁 null. 트로피컬 황도, `astronomy-engine@2.1.19`. 불확실성: `independent_accuracy_validation_limited`, `ascendant_not_implemented`. |

전체 계산 상태는 `partial`이다. 독립 정확도가 `unverified`인 계산 결과를 검증 완료로 해석하지 않는다. 서비스 비중은 자미두수 50%, 사주 30%, 점성술 20%이며 `qualitative-contribution-not-score`로 전달됐다.

### 실제 응답 7개와 연결 근거

아래 문장은 실제 모델이 반환한 원문이다. 모든 항목의 근거 `validation`은 `unverified`다. 불확실성 코드는 위 엔진별 계산 요약을 따른다.

#### 기본 성향 — `overallProfile`

> 자미두수의 명궁과 사주 일간, 사자자리 배치를 바탕으로 살펴보면 고유한 성향을 지닐 가능성이 있습니다. 계산 정확성이 독립 검증되지 않아 이러한 흐름은 참고용으로 가볍게 살펴보시는 것이 좋습니다.

- 자미두수 — `overall.ziwei.life-palace`, `/chart/lifePalace`
- 자미두수 — `overall.ziwei.bureau-context`, `/chart/fiveElementsBureau`
- 사주 — `overall.saju.day-master`, `/chart/dayMaster`
- 점성술 — `overall.astrology.sun-sign`, `/chart/sun`

#### 성격과 행동 특성 — `personalityAndBehavior`

> 다양한 별의 배치와 지장간의 특성 속에서 본연의 행동 양상과 성향을 엿볼 수 있습니다. 다만 검증되지 않은 계산 지표를 포함하고 있으므로 가능성으로 열려 있는 부분입니다.

- 자미두수 — `personality.ziwei.main-stars`, `/chart/mainStars`
- 사주 — `personality.saju.day-analysis`, `/chart/analysis/pillars/day`
- 사주 — `personality.saju.hour-pillar`, `/chart/pillars/hour`
- 사주 — `personality.saju.hour-analysis`, `/chart/analysis/pillars/hour`

#### 강점과 보완점 — `strengthsAndGrowth`

> 오행의 분포와 사화의 흐름은 개인의 잠재력과 성장 가능성을 은은하게 보여줍니다. 독립적인 검증 과정을 거치지 않은 해석이므로 유연한 관점으로 참고해 보시길 권합니다.

- 사주 — `growth.saju.element-distribution`, `/chart/analysis/elementDistribution`
- 자미두수 — `growth.ziwei.transformations`, `/chart/transformations`

#### 대인관계 — `relationships`

> 부처궁과 일주, 사수자리 달의 기운은 대인관계와 정서적 교류의 배경을 형성합니다. 검증되지 않은 산출 방식을 반영하므로 관계의 양상은 다양하게 열려 있을 수 있습니다.

- 자미두수 — `relationships.ziwei.spouse-palace`, `/chart/palaces/11`
- 사주 — `relationships.saju.day-pillar`, `/chart/pillars/day`
- 점성술 — `relationships.astrology.moon-sign`, `/chart/moon`

#### 직업 및 재능 — `workAndCareer`

> 관록궁의 위치와 월주 분석은 일과 사회적 활동에 임하는 태도의 실마리를 제공합니다. 아직 엄격히 검증된 데이터는 아니기에 참고 자료로 가볍게 활용해 보세요.

- 자미두수 — `career.ziwei.career-palace`, `/chart/palaces/5`
- 사주 — `career.saju.month-analysis`, `/chart/analysis/pillars/month`

#### 재물 성향 — `moneyDisposition`

> 재백궁과 연주 분석을 통해 재물에 대한 기본적인 성향과 기운을 살펴볼 수 있습니다. 다만 검증 제한이 있는 수치이므로 재물에 대한 태도는 유연하게 바라보는 것이 좋습니다.

- 자미두수 — `money.ziwei.wealth-palace`, `/chart/palaces/9`
- 사주 — `money.saju.year-analysis`, `/chart/analysis/pillars/year`

#### 인생 흐름 — `lifeFlow`

> 연주의 기운은 삶의 시간적 흐름 속에서 잔잔한 배경을 이루는 요소가 됩니다. 독립 검증이 완료되지 않은 산출식이므로 다채로운 가능성을 열어두고 참고하시길 바랍니다.

- 사주 — `life-flow.saju.year-pillar`, `/chart/pillars/year`

### 응답 품질 메모

- 7개가 모두 생성됐고 보류된 주제는 없다. 계산 상태는 `partial`이고 세 엔진 모두 독립 정확도 `unverified`이므로 전 주제가 ready인 것은 품질·정확성 검증을 뜻하지 않는다.
- 문장들은 대부분 사용된 필드 이름을 언급하지만 계산값을 구체적으로 풀어 설명하지 않아 일반적인 표현이 많다. 독립 검증 안내가 각 주제에 반복돼 문장 간 반복감도 있다.
- **lifeFlow 주의:** 실제 입력 근거는 사주 연주 하나뿐이고 자미두수 대운 근거는 연결되지 않았는데도 인생 흐름 문장이 생성됐다. 구체적인 사건 예언은 피했지만, 연주만으로 시간적 흐름을 말하는 것은 근거 범위가 약하다. STEP 6.27의 권고처럼 시간 범위 근거가 없을 때 `lifeFlow`를 withheld 하도록 매핑을 조정할 필요가 있다.
- 실제 Gemini 문장의 의미와 점술 해석 타당성은 전문가/독립 기준으로 검증되지 않았다. 이 샘플은 생성 품질 검토용이지 계산 정확도 기준 자료가 아니다.

### 실행 및 변경 사항

이번 재시도에서 기존 API Route를 통한 Gemini 생성 요청은 1회였고 HTTP 200이었다. 요청 전에 한 GET은 Gemini를 호출하지 않는 서버 준비 확인이다. 코드·UI·프롬프트·계산 엔진·API 키는 변경하지 않았다. 결과 문서에는 입력 원문, 닉네임, 좌표와 API 키를 포함하지 않았다.
