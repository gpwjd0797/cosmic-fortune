# STEP 6.22–6.23 — 검증 사례 목록

최종 갱신: 2026-12-07. 모든 신규 프로필은 가상이며 테스트 전용이다. 이 목록은 기대 명반을 제공하지 않는다. 전체 입력/결과가 독립 기준과 대조되지 않은 계산의 상태는 `unverified`다.

## 가상 프로필 시나리오

실행 입력은 `lib/fortune-pipeline/validation/step-6-22-profiles.json`에 둔다. 좌표는 프로젝트가 보유한 17개 시·도 대표점으로만 사용하며 정확한 출생 장소를 뜻하지 않는다.

| ID | 입력 시나리오 | 점검 목적 | 독립 기대값 |
| --- | --- | --- | --- |
| `virtual-seoul-standard` | 2000-08-16 11:30, 서울, Asia/Seoul | 일반 양력·정상 시간 입력의 기준 프로필 | 없음 (`unverified`) |
| `virtual-seoul-before-midnight` | 2000-08-15 23:59, 서울 | 자시 및 civil-day 경계 전 입력 | 없음 (`unverified`) |
| `virtual-seoul-after-midnight` | 2000-08-16 00:01, 서울 | 자정 직후 입력과 전날 프로필 구분 | 없음 (`unverified`) |
| `virtual-ipchun-before` | 2025-02-03 23:58, 서울 | 입춘 경계 직전 규칙 회귀 | KASI 절입 시각만 해당 구성요소에 비교 가능; 명식 전체는 없음 |
| `virtual-ipchun-after` | 2025-02-04 00:02, 서울 | 입춘 경계 직후 규칙 회귀 | KASI 절입 시각만 해당 구성요소에 비교 가능; 명식 전체는 없음 |
| `virtual-jie-boundary` | 2025-03-05 17:00, 서울 | 경칩의 KASI 공표 분 전후 테스트 입력 구성용 | fixture의 실제 절입 분으로 경계를 구성; 전체 월주 정답 없음 |
| `virtual-lunar-leap-month` | 한국 음력 2025 윤6월 1일, 12:00, 서울 | 윤달 입력 정규화 및 시간 미상 아님 확인 | KASI 변환 fixture 범위만 해당 달력 구성요소 비교 가능; 명식 전체는 없음 |
| `virtual-jeju-standard` | 2000-08-16 11:30, 제주도 | 서울과 동일 시각/시간대, 시·도 대표 좌표가 다른 입력 비교 | 없음 (`unverified`) |
| `virtual-seoul-same-day-other-time` | 2000-08-16 13:30, 서울 | 동일 날짜에서 시각만 바꾼 프로필의 입력 전달/시진 의존성 확인 | 없음 (`unverified`) |
| `virtual-seoul-time-unknown` | 2000-08-16, 시간 미상, 서울 | 미상 시간에서 시주/시간 의존 결과를 만들지 않는지 확인 | 날짜 자체 외 독립 기준 없음 (`partial`) |

이 시나리오들은 기존 엔진 내부 동작 및 경계 처리를 검사하는 테스트 입력이다. 가상의 생시로 계산한 결과를 독립 기준 명식으로 사용하지 않는다. KASI 분 단위 자료는 분 정밀도만 검증하며 초 단위 정확도를 주장하지 않는다.

## 이미 보유한 외부 기준 자료

| 엔진 | 자료 | 비교 가능한 범위 | 현재 판정 |
| --- | --- | --- | --- |
| 자미두수 | KASI 달력 원자료 기반 fixture 11행 | 기록된 날짜의 음양력 변환 및 윤달 표기. 전체 명반은 아님 | 해당 제한 날짜 변환 `verified`; 전체 엔진 `unverified` |
| 자미두수 | 독립 전체 명반 | 명궁·신궁·국·궁·주성·사화 전부 | 적격 사례 0; `unverified` |
| 사주 | KASI 절기 자료 36건 (2024–2026) | 12절 절입의 공표 분 값 | 해당 값 `verified`; 월주/전체 명식은 `unverified` |
| 사주 | KASI 달력 자료 11행 및 일진 1행 | 기록된 달력행과 2026-12-01 일진 | fixture 범위만 `verified`; 전체 명식은 `unverified` |
| 사주 | 독립 전체 명식 | 연·월·일·시주와 분석 데이터 | 적격 사례 0; `unverified` |
| 점성술 | Astro-Databank/Astrodienst AA 출생기록 사례 5건 | 트로피컬 태양·달 부호 및 공개 도분 반올림 범위 | 5건 일치, 이 범위만 `partial`; ASC/전체 천문력은 미검증 |

## STEP 6.23에서 추가한 공개 비교 사례

| ID | 자료/등급 | 공개 입력 | 실제 비교 범위 | 결과/제한 |
| --- | --- | --- | --- | --- |
| `ziwei-afsi-case-1-ms-a` | American Feng Shui Institute, 2007 공개 사례집, B등급 후보 | 1946-05-22, 오후 3–5시(申시), 음력 4/22, 여성 | 명궁 酉, 火六局, 14주성의 지지별 위치, 병년 사화 대상/궁위 | 비교 필드 일치. 출생기록·정확한 분·출생지/시간대·알고리즘 설정이 부족하여 부분 대조만 인정. 전체 명반 `verified` 아님. |

입력 원문, 확인된 기대값, 출처 URL 및 제한은 `lib/ziwei/__tests__/fixtures/afs-case-1-ms-a.json`에 기록한다. 회귀 비교 테스트는 `lib/ziwei/__tests__/afs-reference.test.ts`다. 이 사례는 기존 적격 **전체 차트 독립 검증 사례 수 0**을 변경하지 않는다. 공개 범위의 필드 비교 후보가 1건 추가된 것이다.

KASI 1946 역서 표의 4월 1일=양력 5월 1일과 AFSI의 4월 22일=양력 5월 22일이 날짜 단위로 맞는다. AFSI의 세부 chart 규칙이 완전히 기술되지 않았기 때문에 사주 네 기둥 기준 사례로는 사용하지 않는다.

## 자료 미확보 내역 및 해석

- 사주: 신규 완성 명식 기준 자료 0건. KASI의 역법 데이터는 음양력·일진·절기 기준값으로만 사용하며 네 기둥·십성·대운의 정답 표로 보지 않는다. KASI 2027 연간 달력 페이지는 공식 월력요항 발표 전 잠정 자료라고 표시되어 있어 이번 fixture에 추가하지 않았다.
- 점성술: 신규 황경/황위 기대값 0건. JPL Horizons를 공식 비교 원천 후보로 확인했으나 이 단계에서 API 조회·fixture 전사는 하지 않았다. 기존 AA 사례 5건을 유지한다.
- 출생지: 기존 17개 시·도 대표 좌표의 기록된 행정경계 계보를 재확인했지만, 각각의 좌표를 geometry 원본과 재계산하는 독립 좌표 감사는 수행하지 않았다.

기존 상세 출처·fixture 위치: `lib/fortune-pipeline/validation/step-6-5-registry.json`, `lib/fortune-pipeline/validation/step-6-6-registry.json`, `lib/ziwei/__tests__/fixtures/kasi-lunar-reference.json`, `lib/saju/__tests__/fixtures/kasi-boundary-data.json`, `lib/astrology/__tests__/fixtures/astrodatabank-aa-reference.json`.
