# COSMIC FORTUNE — 계산 정확도 검증 현황

기준일: 2026-12-07. 이 문서는 기존 코드·문서·기록을 모아 현재 확인 가능한 범위를 정리한다. 이번 STEP 6.24에서는 새 계산 검증을 실행하거나 계산 엔진·UI를 수정하지 않았다.

## 1. 전체 요약

세 계산 엔진은 입력을 받아 구조화된 계산 결과를 만들도록 구현돼 있다. 이는 계산의 실행 가능성과 내부 데이터 형식이 준비됐다는 뜻이며, 계산 결과 전반이 독립적인 기준값으로 정확하다고 입증됐다는 뜻은 아니다.

| 영역 | 구현 상태 | 독립 기준과 대조한 범위 | 현재 판정 |
| --- | --- | --- | --- |
| 자미두수 | `kor-lunar` 달력 어댑터 + `iztro@2.6.5` 명반 생성·정규화 | KASI 기반 음양력 fixture의 제한 날짜, AFSI 공개 사례 1건의 일부 필드 | 달력 fixture 범위 `VERIFIED`; AFSI 필드 `PARTIALLY VERIFIED`; 나머지 전체 명반 `NOT INDEPENDENTLY VERIFIED` |
| 사주명리학 | 프로젝트 내부 연·월·일·시주 및 기초 분석 계산 | KASI 절기 36개(2024–2026), 음양력 11행, 일진 1행 등 구성요소 중심 | 해당 원자료 필드 범위 `VERIFIED`; 전체 사주 및 분석 결과 `NOT INDEPENDENTLY VERIFIED` |
| 서양 점성술 | `astronomy-engine@2.1.19` 태양·달 계산 | 공개 출생기록 등급 AA 사례 5건의 공개 태양·달 결과 | 그 사례와 공개 정밀도 범위만 `PARTIALLY VERIFIED`; 전체 천문 계산 `NOT INDEPENDENTLY VERIFIED` |
| Gemini 리딩 | 서버 계산 파이프라인, Gemini 요청, 응답 파싱·주제별 근거 연결 경로 구현 | STEP 6.20의 테스트 프로필 1회 실제 호출 기록 및 모의 응답 자동 테스트 | 연결은 실행 기록상 성공; 문장 의미의 계산 근거 일치와 해석 품질은 `NOT INDEPENDENTLY VERIFIED` |

`VERIFIED`는 기록된 특정 자료·필드·정밀도에만 해당한다. 이 표의 판정은 엔진 전체나 모든 출생일에 확대 적용하지 않는다.

## 2. 엔진별 구현 및 검증 상태

### 자미두수

| 항목 | 구현 방식 | 현재 상태 | 독립 검증 상태 |
| --- | --- | --- | --- |
| 양력·음력·윤달 변환 | `kor-lunar@1.7.0`로 한국 달력 검증/변환, 이후 결과를 iztro에 전달 | 구현 | KASI fixture에 기록된 일부 날짜만 `VERIFIED`; 전체 날짜·윤달 정책은 `PARTIALLY VERIFIED` 또는 `NOT INDEPENDENTLY VERIFIED` |
| 시간 인덱스 | 프로젝트 `toZiweiTimeIndex()`가 입력 시각을 자·축 등으로 분류 | 구현 | 내부 경계 테스트 통과 기록; 전통 규칙의 독립 기준 자료 없음 |
| 명궁·신궁·오행국·12궁 | 명반 계산은 iztro 기본 알고리즘에 위임, 어댑터가 결과 구조 검사 | 구현 | AFSI 사례 일부 필드만 `PARTIALLY VERIFIED`; 전체 범위 `NOT INDEPENDENTLY VERIFIED` |
| 14주성 | iztro 배치, 프로젝트가 한국어/한자 명칭과 지지 인덱스를 정규화 | 구현 | AFSI 사례 1건의 공개된 14주성 배치 일치. 표본·규칙 설명 제약으로 전반 정확성은 `PARTIALLY VERIFIED` 이하 |
| 생년 사화 | 현재 iztro 기본 사화표로 목표 별과 궁위 반환 | 구현 | AFSI 사례의 병년 사화 네 항목과 해당 궁위가 일치. 전체 10간 표는 독립 명반 기준 없음. `PARTIALLY VERIFIED` |
| 대운/대한 및 보조성 | 자미두수 대한은 iztro가 제공하는 결과를 정규화. 보조성도 패키지 결과에 의존 | 구현 | 외부 전체 기준표본 부족. 방향·시작 나이·궁위와 보조성은 `NOT INDEPENDENTLY VERIFIED` |
| 시간 미상 | 시간 의존 궁위·별 배치를 추정하지 않고 부분 결과 반환 | 구현 | 내부 테스트 통과 기록. 독립 정확도 기준은 확인 자료 없음 |

AFSI 사례는 1946-05-22, 오후 3–5시(申시), 음력 4월 22일, 여성 사례다. 명궁 酉, 火六局, 공개된 14주성 배치와 병년 사화가 현재 계산 결과와 일치했다. 정확한 출생 분, 출생지·시간대, 모든 학파 규칙이 공개되지 않아 이 결과를 완전한 기준 명반 또는 `VERIFIED`로 보지 않는다. 신궁, 보조성 전체와 대한은 이 사례로 대조하지 않았다. 상세 데이터는 [AFSI fixture](lib/ziwei/__tests__/fixtures/afs-case-1-ms-a.json)와 [STEP 6.23 보고서](docs/verification/STEP-6.23-REFERENCE-DATA-EXPANSION.md)에 있다.

규칙 문서의 기존 연구(STEP 6.8–6.9)에는 사화 壬행, 윤달 명궁 처리, 대한 역행의 시작 궁 및 허세 기준에서 문헌·학파와 iztro 기본 구현이 다를 수 있다고 기록돼 있다. 확인된 산술 구현 오류로 판정한 기록은 없으며, 이는 학파 규칙의 불일치 가능성이다.

### 사주명리학

| 항목 | 구현 방식 | 현재 상태 | 독립 검증 상태 |
| --- | --- | --- | --- |
| 연주 | 입춘 실제 교차 시각 기준 | 구현 | KASI 절기 시각 fixture와 내부 경계 계산은 있으나 완성 명식 기준 사례 없음. 연주 전체 `NOT INDEPENDENTLY VERIFIED` |
| 월주 | 음력월이 아니라 12개 절의 시각으로 월 경계를 계산 | 구현 | KASI 2024–2026 12절 시각 36건을 분 단위로 대조한 범위는 `VERIFIED`; 월주 간지 결과 자체는 `NOT INDEPENDENTLY VERIFIED` |
| 일주 | JDN 기반 60갑자 순환, 자정 기준 기본값, 23시 정책 별도 설정 | 구현 | KASI 2026-12-01 일진 1개 기준값과 일치 기록. 이 날짜의 기준점만 `VERIFIED`; 다른 날짜·날짜 경계 전반은 `NOT INDEPENDENTLY VERIFIED` |
| 시주·시간 처리 | 12시진, 일간에서 시간 천간 계산. 출생시간 미상은 시주를 비움 | 구현 | 경계 및 미상 처리 내부 테스트 기록. 완성 명식 기준 자료는 없음 |
| 오행·지장간·십성 | 내부 규칙/표로 기본 구조 분석 | 구현 | 내부 테스트와 규칙 문서만 확인. 표 및 결과의 독립 명식 검증은 `NOT INDEPENDENTLY VERIFIED` |
| 대운 | 사주 대운 계산 모듈 | 미구현 | `NOT IMPLEMENTED / UNKNOWN` 중 미구현 확인 |

기존 KASI 구성요소 fixture는 음양력 11행, 2024–2026 절기 36개, 2026-12-01 일진 1개를 기록한다. 이는 전체 연·월·일·시주, 윤달의 사주 학파 처리, 십성·지장간 또는 대운을 검증한 자료가 아니다. 비교 가능한 독립 완성 명식은 0건으로 기록돼 있다.

### 서양 점성술

| 항목 | 구현 방식 | 현재 상태 | 독립 검증 상태 |
| --- | --- | --- | --- |
| 태양궁 | `astronomy-engine`의 태양 위치를 트로피컬 12궁으로 분류 | 구현 | Astro-Databank/Astrodienst AA 사례 5건의 공개 부호 및 반올림 범위 대조 5/5 통과 기록. 해당 표본·정밀도 범위만 `PARTIALLY VERIFIED` |
| 달궁 | 출생 시각 및 시간대 정규화 후 달 위치 계산 | 구현 | 위 5건에서 공개 부호 및 반올림 위치 대조. 전 날짜·경계의 정확성은 `NOT INDEPENDENTLY VERIFIED` |
| 다른 행성 위치·황경/황위 체계 검증 | 현재 최소 엔진 범위 외 | 미구현 또는 검증 자료 없음 | 행성 확장은 `NOT IMPLEMENTED`; 전체 에페머리스 정확성은 `NOT INDEPENDENTLY VERIFIED` |
| ASC·MC·하우스·애스펙트 | 현재 미지원 | 미구현 | `NOT IMPLEMENTED / UNKNOWN` 중 미구현 확인 |
| 시도 좌표의 천문 계산 반영 | 17개 시·도 대표점은 입력/데이터에 존재하나 현재 태양·달 계산은 지구중심 | 계산에 미사용 | 대표점별 좌표 독립 감사 없음. ASC/MC/하우스 결과 검증도 없음 |

AA는 출생기록의 출처 등급이고 천문 계산 설정까지 공개됐다는 뜻은 아니다. 따라서 5건 일치는 제한 범위의 교차검증이지, 해당 엔진 전반의 정확도 증명은 아니다. JPL Horizons는 후속 비교 후보로 문서화됐지만 실제 API 조회 및 수치 fixture는 확인 자료 없음이다.

## 3. Gemini 해석 연결 상태

- 현재 코드에는 `/api/fortune-reading` 경로가 있다. 이 경로는 세 엔진 파이프라인을 서버에서 실행하고, 근거가 있을 때 계산 필드를 최소화해 Gemini에 보낸 뒤 응답을 7개 주제 구조로 파싱한다.
- 생성 요청 자료는 허용된 `sourcePath`와 `ruleId`를 확인한다. 파서는 응답의 주제, 텍스트 길이, 연결된 evidence rule ID를 검증하고, 근거가 없거나 응답에서 빠진 주제는 `withheld`로 남긴다. 궁합은 두 사람 데이터 프레임을 나누며 관계 종합은 지원되지 않아 withheld 처리한다.
- 프롬프트는 자미두수 50%, 사주 30%, 서양 점성술 20%를 질적 해석 관점으로 전달하며 단순 점수 합산을 금지한다. 코드 계약과 테스트는 이 데이터 전달 및 규칙 ID 연결을 확인하지만, 비중이 실제 문장 품질에 적절히 반영되었는지 측정하는 수치 검증은 없다.
- PROJECT_CONTEXT의 STEP 6.20 기록에는 가상 입력 실 API 호출 1회가 HTTP 200을 반환하고 7개 주제 상태가 `ready`였다고 기재돼 있다. 이번 단계에서는 호출을 반복하지 않았다. 이는 API 연결과 응답 파싱 성공 기록이며 리딩이 사실적으로 정확하거나 계산 근거와 의미상 일치함을 독립 검증한 것은 아니다.
- `parseGeminiFortuneInterpretation()`은 허용된 근거 ID가 응답에 포함됐는지는 확인하지만, 각 문장의 의미가 계산값을 정확히 설명하는지 완전히 검증하지 않는다. 의미상 근거 정합성과 반복/일반론 문제는 `NOT INDEPENDENTLY VERIFIED`다.
- 문서 간 시점 차이: `lib/fortune-pipeline/GEMINI-DATA-CONTRACT.md`는 STEP 6.13 당시 “실제 생성 미구현”이라고 적었지만, 이후 STEP 6.15/6.20 코드와 실행 기록에는 실제 생성 연결이 있다. 본 보고서는 현재 코드와 후속 기록을 기준으로 상태를 정리하며, 이전 문서 자체는 이번 요청 범위에 따라 수정하지 않았다.

## 4. 기존 테스트와 정확도 증거 구분

2026-12-07 STEP 6.23 실행 기록: `npm test -- --reporter=dot` 18개 파일/347개 통과, `npx tsc --noEmit`, `npm run lint`, `npm run build` 통과. 이는 그 시점의 코드가 테스트·타입·lint·빌드를 통과한 기록이다. 이번 STEP 6.24에서는 테스트를 재실행하지 않았다.

기존 테스트 주요 묶음:

- 자미두수: `engine`, `integration`, `calendar-reference`, `palace-calculation`, `stars-transformations`, `major-limits`, `afs-reference`. 구조, 규칙 적용, 외부 참조 fixture 일부를 검사한다. iztro와 동일 구현 비교 및 자체 구조 테스트는 독립 검증이 아니다.
- 사주: `chart-generator`, `core-analysis` 등. 계산식·경계 상태·오행/십성 구조를 검사한다. KASI 절기/달력 구성요소 fixture가 있으며 독립 완성 명식 대조는 없다.
- 점성술: `chart-generator`와 Astro-Databank fixture. 5건의 공개 태양·달 결과 비교 범위를 제외한 내부 테스트는 구조와 입력 처리 검사다.
- 통합 파이프라인: `step-6-22-baseline.test.ts` 등 가상 프로필 10개에 대한 입력 보존·상태·부분 결과 테스트. 정답 계산값을 제공하지 않는다.
- Gemini: `app/api/fortune-reading/__tests__/route.test.ts`, `lib/ai/gemini/__tests__/fortune-reading.test.ts`, `client.test.ts`. 대체로 모의 Gemini 응답으로 API 계약·파싱·근거 ID 연결을 확인한다. 모의 테스트는 실제 응답 성공 증거가 아니다. 별도의 STEP 6.20 1회 호출 기록과 구분한다.

## 5. 이전 STEP 조사 기록 및 중복 여부

| STEP | 프로젝트 내 확인 가능한 기록 | 새로 반복하지 않을 내용 |
| --- | --- | --- |
| 6.19 | `docs/step-6-19-birthplace-data.md`, `lib/birthplaces.ts` | 17개 시·도 대표점은 실제 출생 주소가 아니며 출처/산출 방법이 이미 기록됨. 모든 좌표의 원본 재계산 감사는 미완료 |
| 6.20 | `PROJECT_CONTEXT.md`, 현재 route/UI/tests | 가상 프로필 API 1회 HTTP 200, 7개 주제 ready 기록. 브라우저에서 화면이 표시된 장면은 확인되지 않았다고 기록됨 |
| 6.21 Orrery | 프로젝트 docs/source에서 전용 STEP 6.21 비교 보고서나 Orrery 코드/의존성을 찾지 못함 | 이전 채팅에서 분석이 있었더라도 현재 프로젝트 파일 기준으로 검증할 상세 결론은 `확인 자료 없음`. 설치·연결되었다고 추정하지 않음 |
| 6.22 | `ENGINE-VALIDATION-PLAN.md`, `ENGINE-VALIDATION-CASES.md`, `ENGINE-VALIDATION-RESULTS.md`; 가상 프로필 fixture와 baseline 테스트 | 상태 분류, 10개 가상 케이스, 18/347 검사 기록 재작성/재실행 불필요 |
| 6.23 | `STEP-6.23-REFERENCE-DATA-EXPANSION.md`, AFSI fixture/test, 검증 결과 갱신 | AFSI 사례 1건의 같은 필드 재조사 불필요. 사주 새 전체 명식 0, 점성술 새 수치 fixture 0, 기존 AA 5건 유지 |
| 6.5–6.9 | 독립 기준 계획, 자료 조사, 사주 기준, iztro 규칙 감사 보고서 | 사화·윤달·대限·일주·절기·AA 표본을 일반 검색으로 반복 수집하지 않음. 이미 문서에 남은 쟁점을 다시 설명하는 것은 정확도 개선이 아님 |

전용 STEP 6.21 보고서가 없는 것은 Orrery 분석이 수행되지 않았다는 증거가 아니라, 현재 프로젝트 안에서 확인 가능한 문서가 없다는 뜻이다.

## 6. 앞으로 중단해도 되는 조사

자료가 추가되지 않는 한 다음 활동은 반복하지 않아도 된다.

1. 같은 AFSI 익명 차트, 같은 Astro-Databank 5건, 같은 KASI 2024–2026 절기 36건을 재검색·재전사하는 작업.
2. iztro 결과와 같은 iztro 계보의 포팅 라이브러리/온라인 계산기를 더 비교하고 이를 독립 정답으로 간주하려는 작업.
3. 정답 기준 없이 가상 출생 사례 개수만 늘리거나 테스트 통과 개수로 정확도를 주장하는 작업.
4. 전체 출처·규칙·시각이 공개되지 않은 일반 운세 계산기에서 결과만 복사해 전체 명식/명반의 정답으로 채택하는 작업.
5. AFSI 부분 사례 하나만으로 자미두수 전체 또는 모든 학파의 정확성을 확정하려는 작업.
6. STEP 6.20 실제 API 성공을 같은 입력으로 반복 호출해 확인하는 작업. 코드/모델/API 계약이 바뀌지 않았다면 현재 기록을 사용한다.

## 7. 출시 전 위험과 반드시 유지할 최소 검증

### 출시 전에 반드시 해소하거나 제품에서 제한해야 할 위험

- 계산 산출물 전반은 독립 정확도가 입증되지 않았다. 화면과 Gemini 표현에 검증 상태를 숨기거나 확정 운명처럼 표현하지 않아야 한다.
- 자미두수 사화 壬행, 윤달 배정, 야자시, 대한 시작 궁·허세 규칙은 학파별 불일치/문헌 근거 문제가 있다. 서비스 기본 규칙 버전을 명시하고 서로 다른 규칙을 한 정답처럼 합치지 않는다.
- 사주 전체 네 기둥, 지장간·십성은 독립 기준 명식과 비교되지 않았다. 사주 대운은 미구현이다.
- Astro-Databank 5건은 제한된 공개 옵션 비교다. 전 출생 범위의 천체 좌표/별자리 정확도를 보증하지 않는다.
- 생성된 Gemini 문장의 의미상 계산 근거 일치 여부는 자동으로 보장되지 않는다. 근거 ID 검증과 사실적 문장 평가를 구분해야 한다.
- 17개 시·도 좌표는 행정구역 대표점이다. 도시/병원 정밀 위치로 오인하거나 현재 미구현인 ASC·MC·하우스 계산에 실제 출생좌표처럼 사용하면 안 된다.

### 유지할 최소 회귀/독립 기준

1. **자미두수:** 기존 KASI 달력 기준 fixture, AFSI 부분 비교 1건, 미상 시각/윤달/자시 정책 상태 테스트를 유지한다. 비교 자료나 규칙이 추가되지 않으면 추가 사례 수집을 강행하지 않는다.
2. **사주:** KASI 음양력·절기 36개·일진 기준 fixture를 유지하고, 입춘/각 절입의 1분 전·시각·1분 후와 23:00/00:00 정책 및 시각 미상 케이스를 회귀 검사한다. 이는 완성 명식 정확성의 증거로 확대하지 않는다.
3. **점성술:** 공개 AA 5건 fixture 및 시간대/DST/출생시간 미상 테스트를 유지한다. 에페머리스 호출 방식·라이브러리·시간 처리 변경 시에만 독립된 황경 기준 데이터 비교를 추가한다.
4. **Gemini:** 모의 응답·근거 ID 검증 자동 테스트와 개인정보 미포함 테스트를 유지한다. 모델 또는 API 변경, 실제 연결 코드 변경 시에만 제한된 1회 서버 연동 확인을 한다. 생성 문장 의미 품질은 별도 샘플 평가가 필요하다.
5. **출생지:** 번들된 17개 지역 수·코드·좌표 범위·Asia/Seoul 연결 검사를 유지한다. 대표점 산출 방식이 바뀌거나 ASC/현지시 보정 구현을 시작할 때만 원본 geometry 기준 감사를 한다.

## 8. 향후 우선순위

1. **우선:** 계산 결과, 독립 검증 상태, 불확실성이 Gemini와 결과 UI까지 그대로 전달되는지 유지한다. 미검증 상태가 표현상 확정값으로 바뀌지 않도록 한다.
2. **필수 데이터가 생길 때:** 자미두수는 입력·학파 규칙·전체 결과가 대조 가능한 전문가 기준 명반을 얻은 경우에만 범위별 비교한다. 사주는 시간대/입춘·절기·자시 규칙이 명시된 한국 출생 전체 명식을 얻은 경우에만 4주 전체를 대조한다.
3. **천문 계산 변경 시:** 독립 ephemeris 기준과 시간척도·좌표계·겉보기/기하 위치 설정이 정렬된 작은 정적 fixture를 마련한다. JPL Horizons는 후보로만 기록됐으며 현재 기준값은 없다.
4. **해석 품질 단계:** 실제 Gemini 문장을 일부 검토할 때 계산 필드와 각 문장의 의미상 대응, 불확실성 표현, 반복, 근거 없는 예측을 별도 평가한다. 자동 rule-ID 통과를 의미 정확도 점수로 보지 않는다.
5. 신규 MCP나 Orrery 도입은 현재 독립 정답 공백을 자동 해결하지 않는다. 도입 필요성이 구체화될 때 구현 계보·규칙·라이선스·출력 기준을 비교 실행 도구로만 먼저 평가한다.

## 확인 문서 및 코드 인덱스

- 프로젝트 상태/STEP 실행 기록: `PROJECT_CONTEXT.md`
- 독립 검증 계획·사례·결과: `docs/verification/ENGINE-VALIDATION-PLAN.md`, `ENGINE-VALIDATION-CASES.md`, `ENGINE-VALIDATION-RESULTS.md`
- 이전 자료 조사: `docs/verification/STEP-6.5-INDEPENDENT-VALIDATION.md`, `STEP-6.6-INDEPENDENT-REFERENCE-REVIEW.md`, `STEP-6.7-VALIDATION-GAP-REVIEW.md`, `STEP-6.8-INDEPENDENT-RULES-AND-ENGINE-AUDIT.md`, `STEP-6.9-ZIWEI-CORE-RULES-DEEP-REVIEW.md`, `STEP-6.23-REFERENCE-DATA-EXPANSION.md`
- 출생지/엔진 규칙: `docs/step-6-19-birthplace-data.md`, `lib/ziwei/RULES.md`, `lib/saju/RULES.md`, `lib/astrology/RULES.md`
- Gemini 연결 계약과 실제 코드: `lib/fortune-pipeline/GEMINI-DATA-CONTRACT.md`, `app/api/fortune-reading/route.ts`, `lib/ai/gemini/fortune-reading.ts`, `lib/ai/gemini/client.ts`
- 핵심 fixture/tests: `lib/ziwei/__tests__/fixtures/`, `lib/saju/__tests__/fixtures/kasi-boundary-data.json`, `lib/astrology/__tests__/fixtures/astrodatabank-aa-reference.json`, `app/api/fortune-reading/__tests__/route.test.ts`, `lib/ai/gemini/__tests__/`

## 이번 문서 작성 범위

생성 파일: 프로젝트 루트 `CALCULATION_VALIDATION_STATUS.md`. 코드, 엔진, UI, 테스트, package 파일, 환경변수와 기존 보고서는 수정하지 않았다. 테스트 명령도 실행하지 않았다. 기존 검사 결과는 위에서 명시한 2026-12-07 STEP 6.23 기록을 인용했다.
