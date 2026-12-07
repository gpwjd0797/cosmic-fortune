# STEP 6.13 — Gemini 해석 데이터 연결 명세

## 목적과 범위

이 문서는 STEP 6.12의 `FORTUNE_TOPIC_INTERPRETATION_RULES`와 `mapReadingEvidence()`를 기반으로 이후 Gemini 해석 요청에 전달할 계산 근거를 정리한다. 이번 단계는 데이터 명세와 기본 모델 선택까지만 다루며, Gemini 프롬프트 구성, 운세 문장 생성, API 호출 연결은 구현하지 않는다.

기본 모델 후보는 `gemini-3.5-flash-lite`다. 서버 호출 방식과 인증 헤더, `GEMINI_API_KEY` 환경변수는 그대로 유지한다.

## 공통 요청 데이터

요청에는 다음 정보만 계산 근거로 전달한다.

- 제품 유형: `total`, `new-year`, `compatibility`
- 해석 관점 비중: `ziwei: 0.5`, `saju: 0.3`, `astrology: 0.2`
- 비중 의미: `qualitative-contribution-not-score`
- 각 엔진의 상태, 검증 상태, 불확실성 및 적용 규칙 버전
- 해당 주제에 매핑된 비어 있지 않은 계산 필드
- 각 근거의 `engine`, `sourcePath`, `ruleId`, `role`, `validation`, `uncertaintyCodes`

비중은 최종 점수로 계산하거나 이용 가능한 엔진끼리 재배분하지 않는다. 원 출생정보(`input`), 이름, 생년월일 원문, 출생 장소 상세 등 해석에 불필요한 개인정보는 전달하지 않는다. 계산 결과만으로 충분하지 않은 정보는 임의로 보충하지 않는다.

`validation`은 현재 `unverified` 상태를 그대로 보존한다. AI 출력이 검증 상태를 승격하거나 원본 필드를 변경해서는 안 된다.

## 주제별 데이터 연결

경로는 각 엔진 결과 객체에 대한 JSON Pointer이며 STEP 6.11~6.12의 현재 매핑과 일치한다. `@palace:*` 후보는 실제 `chart.palaces`에서 해당 궁 코드가 확인될 때만 배열 인덱스 경로로 해소된다.

| 주제 | 자미두수 | 사주명리학 | 서양 점성술 | 전달 및 보류 기준 |
| --- | --- | --- | --- | --- |
| 기본 성향 | `/chart/lifePalace` (`overall.ziwei.life-palace`), `/chart/fiveElementsBureau` (`overall.ziwei.bureau-context`) | `/chart/dayMaster` (`overall.saju.day-master`) | `/chart/sun` (`overall.astrology.sun-sign`) | 값이 없으면 제외. 남은 근거도 `unverified`와 불확실성을 동반하며 확정적 성격 진단으로 표현하지 않는다. |
| 성격과 행동 특성 | `/chart/mainStars` (`personality.ziwei.main-stars`) | `/chart/analysis/pillars/day` (`personality.saju.day-analysis`) | 전용 매핑 없음 | 태양궁·달궁을 이 주제에 임의 추가하지 않는다. 남은 근거가 없으면 보류한다. |
| 강점과 보완점 | `/chart/transformations` (`growth.ziwei.transformations`) | `/chart/analysis/elementDistribution` (`growth.saju.element-distribution`) | 전용 매핑 없음 | 오행 분포만으로 강점·결핍, 용신, 신강·신약을 추론하지 않는다. |
| 대인관계 성향 | 배우자궁: `/chart/palaces/{index}` (`relationships.ziwei.spouse-palace`) | `/chart/pillars/day` (`relationships.saju.day-pillar`) | `/chart/moon` (`relationships.astrology.moon-sign`) | 시간 미상 등으로 값이 없으면 제외한다. 궁합 결론이나 상대방에 대한 사실을 생성하지 않는다. |
| 직업 및 재능 | 관록궁: `/chart/palaces/{index}` (`career.ziwei.career-palace`) | `/chart/analysis/pillars/month` (`career.saju.month-analysis`) | 전용 매핑 없음 | 직업 적합성·성공을 단정하지 않는다. 서로 다른 관점을 합의나 충돌로 자동 분류하지 않는다. |
| 재물 성향 | 재백궁: `/chart/palaces/{index}` (`money.ziwei.wealth-palace`) | `/chart/analysis/pillars/year` (`money.saju.year-analysis`) | 전용 매핑 없음 | 재산 규모, 수익·손실 또는 재정 사건을 예측하지 않는다. |
| 인생 흐름 | `/chart/majorLimits` (`life-flow.ziwei.major-limits`) | `/chart/pillars/year` (`life-flow.saju.year-pillar`) | 전용 매핑 없음 | 대운 정보가 없으면 장기 흐름 해석을 보류한다. 연주만으로 미래를 예측하지 않는다. |

## 데이터 품질과 제품별 처리

1. `mapReadingEvidence()`가 생성한 참조와 실제 결과 필드가 일치하는지 확인한 뒤 전달한다. 별도의 경로 허용 목록을 두어 AI가 임의 경로를 요청하거나 다른 사람의 계산 데이터를 참조하지 못하게 한다.
2. null·빈 배열·빈 객체 필드는 보내지 않는다. 해당 주제의 근거가 하나도 남지 않으면 `insufficient-evidence`/`withheld`로 유지하고 그 주제의 문장 생성을 요청하지 않는다.
3. 엔진의 `partial` 상태, 관련 uncertainty 코드, 계산 규칙 버전 및 독립 검증 미완료 상태를 해당 근거와 함께 보존한다. 시간 미상 결과를 정오나 임의 시각으로 바꾸지 않는다.
4. 한 주제에 여러 엔진의 근거가 있어도 사실의 일치·보완·충돌을 뜻하지 않는다. 현재 `shared`, `complementary`, `conflicting` 자료는 비어 있으며, 명시적인 비교 규칙이 마련되기 전까지 Gemini가 관계를 만들어내지 않도록 한다.
5. 종합 운세와 새해 운세는 현재 같은 계산 근거만 가진다. 연도별 예측 데이터가 없으므로 새해 상품에 미래 흐름을 덧붙이지 않는다.
6. 궁합에서는 두 사람의 각자 근거 프레임을 분리해 전달한다. 두 프레임을 서로 섞거나 비교해 궁합 결론을 만들지 않는다. 관계 해석 규칙이 별도로 확정되기 전까지 관계 합성은 보류한다.
7. 생성 단계가 추가되더라도 모든 문장은 사용한 계산 근거를 다시 가리켜야 한다. 근거가 없거나 불확실한 문장, 단정적·불안 조성 표현은 거부하거나 보류한다.

## 현재 상태

- 완료: 기존 주제/근거 매핑 확인, Gemini 기본 모델 설정을 `gemini-3.5-flash-lite`로 변경, 데이터 전달 명세 작성.
- 미완료: Gemini 해석 프롬프트·출력 스키마·검증기 및 실제 주제 문장 생성. 실제 API는 generic prompt endpoint 외에 파이프라인과 연결되지 않았다.
- 독립 정확도: 자미두수·사주명리학의 핵심 계산 결과와 일부 해석 주제 매핑은 독립 검증이 완료되지 않았다. 이를 검증된 운세 근거처럼 표시하지 않는다.
