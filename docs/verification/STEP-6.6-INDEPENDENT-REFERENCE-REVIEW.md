# STEP 6.6 — 독립 기준 자료 확보 및 대조

확인일: 2026-12-01 (Asia/Seoul). 출처 및 케이스 원자료는 [`step-6-6-registry.json`](../../lib/fortune-pipeline/validation/step-6-6-registry.json), 점성술 공개 입력 fixture는 [`astrodatabank-aa-reference.json`](../../lib/astrology/__tests__/fixtures/astrodatabank-aa-reference.json)에 둔다. 테스트는 실행 시 네트워크를 호출하지 않는다.

## 결과 요약

| 엔진 | 적격 독립 사례 | 결과 | 해석 |
| --- | ---: | --- | --- |
| 자미두수 | 전체 명반 0건 | **UNVERIFIED** | 공개 사례 후보 일부가 `iztro`를 직접 사용하거나 입력이 가상/부분 사례다. 계산 코드와 같은 계보 결과는 독립 검증으로 세지 않았다. |
| 사주명리학 | 전체 네 기둥 0건 | **UNVERIFIED** | KASI 자료는 음양력·절기·일진의 구성요소 기준이며 전체 명식 기준이 아니다. 발견한 완전 차트 후보는 베이징 역사 DST와 진태양시를 적용해 한국 civil-time 전용 프로젝트와 조건이 맞지 않는다. |
| 서양 점성술 | 5건 | **PASS (태양·달만)** | Astro-Databank AA 출생기록 사례 5건의 tropical Sun/Moon 부호와 공개된 분 단위 위치가 프로젝트 계산과 일치했다. 공개 페이지에 상세 에페머리스 옵션이 전부 명시되지 않으므로 이 범위의 교차확인이지 전체 엔진 인증은 아니다. |

A/B 자료 등급은 해당 데이터가 뒷받침하는 항목에만 적용했다. Astro-Databank는 AA를 출생증명서 또는 출생기록 기반으로 정의하지만, AA도 절대 무오류 보증은 아니다. [등급 안내](https://www.astro.com/astro-databank/Astro-Databank%3AHandbook_chapter_01), [Rodden rating 정의](https://www.astro.com/astro-databank/Help%3ARR?lang=s).

## 점성술 기준 사례와 비교

Astro-Databank 공개 natal chart의 별자리 및 도·분 위치를, 서로 다른 계산 구현인 프로젝트 `astronomy-engine@2.1.19` 출력과 비교했다. 출생기록 신뢰도는 각 사례가 표시한 `BC/BR in hand`, Rodden `AA`; 기준 산출물 등급은 독립 계산 구현의 공개 차트 출력인 B다. 시각대는 공개된 EST/PDT/MET/CDT에서 해당 날짜의 IANA 식별자를 적용했다. 모든 차이는 공개된 분 반올림과 비교해 1분 미만이었다.

| 사례 | 출생 입력 | 공개 기준 Sun / Moon | 프로젝트 Sun / Moon | 판정 |
| --- | --- | --- | --- | --- |
| JoJo | 1990-12-20 10:41, Brattleboro, EST | 사수 28°30′ / 물병 6°23′ | 사수 28°29′46″ / 물병 6°23′15″ | PASS |
| Sean Penn | 1960-08-17 15:17, Burbank, PDT | 사자 24°58′ / 게 5°43′ | 사자 24°58′17″ / 게 5°42′55″ | PASS |
| Prince Constantijn | 1969-10-11 08:20, Utrecht, MET | 천칭 17°48′ / 천칭 16°37′ | 천칭 17°48′14″ / 천칭 16°37′02″ | PASS |
| Lindsey Vonn | 1984-10-18 03:26, Saint Paul, CDT | 천칭 25°08′ / 사자 1°00′ | 천칭 25°08′12″ / 사자 0°59′33″ | PASS |
| Barbara Smith | 1946-11-16 02:13, Cleveland, EST | 전갈 23°20′ / 사자 27°50′ | 전갈 23°19′49″ / 사자 27°50′17″ | PASS |

사례별 공개 출생기록과 결과: [JoJo](https://www.astro.com/adbvip/adbvip_12_20.htm?lang=e&nho2=8&pa=nmo), [Sean Penn](https://www.astro.com/adbvip/adbvip_08_17.htm?nho2=126&nhor=1), [Prince Constantijn](https://www.astro.com/astro-databank/Constantijn%2C_Prince_of_the_Netherlands), [Lindsey Vonn](https://www.astro.com/adbvip/adbvip_10_18.htm?nhor=33688516btyp%3Dvipnho2%3D2btyp%3Datxlang%3Di&pa=nmo), [Barbara Smith](https://www.astro.com/adbvip/adbvip_11_16.htm?nhor=196). Fixture는 실행 반복을 위해 각 결과와 입력을 정적으로 기록한다.

차이가 1분 미만이어서 계산 오류를 재현하지 못했다. 계산 공식을 바꿀 근거는 없으며 이번 단계에서는 엔진 코드를 수정하지 않았다. 비교는 별자리 및 공개된 반올림 경도만 대상으로 한다. Astro-Databank의 좌표계/에페머리스 세부 옵션을 케이스 페이지에서 완전히 대조할 수 없어, 분 단위 근접 일치가 전체 달력·시간대·황도 좌표 범위의 무오류를 증명하지는 않는다. 상승궁·하우스는 미구현이므로 검증 범위 밖이다.

## 자미두수 자료 검토

| 후보 | 입력·출력 공개 범위 | 등급 / 판정 | 이유 |
| --- | --- | --- | --- |
| Tinkei worked example | 1995-01-15, 남성, 오시. 명궁·신궁/오행국 일부·일부 주성·갑간 사화 공개 | C / UNVERIFIED | 방법 문서가 자체 차트 생성에 `iztro`를 쓴다고 명시한다. 프로젝트도 `iztro@2.6.5`를 사용하므로 같은 계보이며 독립 비교 불가. 예시는 실제 출생기록이라고 확인되지 않는다. [방법·예시](https://tinkei.ai/en/method) |
| Mingyu/HIMIAO, 1688.monster | 차트/예시가 있으나 기준 입력의 실제성·옵션·구현 계보가 적격하지 않음 | C / UNVERIFIED | Mingyu/HIMIAO에서 `iztro` 위임이 확인된 자료가 있어 독립 근거로 세지 않았다. |
| ZhiZhou / 교육용 예시 | 부분 명궁/신궁 또는 가상 chart 사례 | C / UNVERIFIED | 전체 12궁·14주성·사화 및 실제 출생 기록/동일 규칙을 함께 확인하지 못했다. |

**자미두수 전체 명반 A/B 기준 사례: 0건.** 따라서 명궁·신궁, 오행국, 14주성, 사화, 대운에 불일치가 있다고도 없다고도 판정할 수 없다. 기존 iztro 계산 코드는 변경하지 않았다.

## 사주 자료 검토

| 후보/자료 | 공개값 | 규칙 호환성 | 판정 |
| --- | --- | --- | --- |
| KASI 공식 달력 및 기존 fixture | 양음력 일부 날짜, 2024~2026 절기 36개, 일진 1개 | 달력·절기 구성요소에만 적용 가능. KASI는 전체 사주 네 기둥의 출생 사례 자료가 아님 | 해당 구성요소 범위만 기존 PASS; 전체 명식은 UNVERIFIED. [KASI 달력](https://astro.kasi.re.kr/kor/life/post/calendarData?search_year=2025) |
| BaZi Lab worked chart | 1990-06-15 10:30 Beijing 남성; 庚午·壬午·辛亥·癸巳를 공개하고 “real chart”라 설명 | 출생 시각 10:30을 09:16으로 바꾸는 중국 DST + 경도 기반 진태양시 보정. 프로젝트는 한국만 지원하고 진태양시 미적용. 독립 원 출생기록도 확인할 수 없음 | C / UNVERIFIED, 자동 fixture 제외. [사례 및 보정 설명](https://www.bazi-lab.com/bazi-chart) |

사주 전체 명식에 대해 비교 가능한 A/B 기준 사례는 **0건**이다. 기준이 호환되지 않는 사례를 일부러 한국 입력으로 바꾸어 비교하지 않았다. 계산 불일치가 확인되지 않아 기존 사주 공식도 수정하지 않았다.

## 수정 및 검사

- 수정/추가: 이 보고서, STEP 6.6 registry, Astro-Databank 정적 fixture, 점성술 차트 테스트, registry 테스트, `PROJECT_CONTEXT.md`의 STEP 6.6 상태.
- 계산 엔진 공식과 홈페이지 변경 없음. 새 라이브러리/API 연결 없음.
- 적격 비교: 점성술 태양·달 5건 PASS, MISMATCH 0건. 자미두수·사주 전체 결과는 UNVERIFIED.
- 검사: `npm test` 11개 파일 / 318개 통과, `npx tsc --noEmit` 통과, `npm run lint` 통과, `npm run build` 통과.
- **STEP 7 진입 조건은 아직 미충족:** 자미두수 전체 명반과 사주 전체 명식의 독립 기준 사례가 없다. 점성술도 태양·달로 범위를 한정한 부분 검증이며 상승궁/하우스 검증은 포함하지 않았다.

## 우선순위

1. 자미두수: `iztro`를 쓰지 않는 독립 계산 경로의 전체 명반 예시를 출생정보·학파·윤달/자시 설정과 함께 확보하거나, 자격을 확인할 수 있는 전문가의 공개 검산 chart를 확보한다.
2. 사주: 한국 출생으로 입력·양음력·절입 시각·자정/야자시·진태양시 정책이 명시된 전체 네 기둥 사례 5~10건을 모은다. 가능한 한 출생 기록 기반 A/B 입력과 독립 산출 경로를 선택한다.
3. 점성술: 같은 입력을 더 확보해 별자리 경계에 가까운 Sun/Moon 사례를 포함하고, 좌표계/겉보기 위치/시간 척도 설정을 출처와 대조한다.
4. 원자료와 프로젝트 결과의 mismatch만 재현해 계산 공식 수정 필요성을 판단한다. 그 전에는 GPT 전달 데이터의 미검증 상태를 유지한다.
