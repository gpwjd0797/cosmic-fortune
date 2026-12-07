# STEP 7.1 — 외부 계산 MCP 도입 사전 조사

- 조사일: 2026-12-07 (Asia/Seoul)
- 조사 범위: 현재 COSMIC FORTUNE 계산 코드/규칙 문서와 각 후보 저장소의 공개 README, 라이선스 표기, 도구 입력 계약
- 변경 범위: 이 보고서만 작성. 코드, UI, 계산 엔진, 패키지 및 환경변수는 변경하지 않음

## 요약 결론

| 후보 | 판단 | 핵심 이유 |
| --- | --- | --- |
| `shunshi-ai/ziwei-mcp` | 보류 | 12궁·주성·사화 등을 제공하지만 기존 `iztro` 기반 계산과 기능 및 계산 계보가 겹친다. 독립 정확도 검증 목적에는 맞지 않는다. MIT, 로컬 stdio 실행은 장점이나 시간대·진태양시 보정은 없다. |
| `alexsu1212/freebazi-mcp` | 조건부 보류, 1순위 시험 후보 | 현재 사주 결과와 크게 겹치면서 십신·지장간·오행·대운을 보완하고 진태양시 옵션이 있다. 저장소는 MIT와 오프라인 계산을 표방한다. 다만 기본 경계 정책이 우리 설정과 다르고, `Asia/Seoul`을 직접 지정하는 입력 계약은 확인되지 않았다. 우선 코드·규칙·라이선스를 고정 버전에서 검토한 뒤 로컬 시험이 적절하다. |
| `intellecat/astrology-mcp` | 상업 서비스 도입 보류 | 현재 태양·달 별자리만 계산하는 엔진에 ASC·MC·행성·하우스·애스펙트를 보탤 수 있다. 그러나 저장소와 Swiss Ephemeris 모두 라이선스 의무가 크며, 도구 스키마에서 IANA 시간대를 명시적으로 전달하는 방식도 확인되지 않았다. |

**권장 적용 순서:** (1) freebazi를 로컬 격리 환경에서 입력·규칙·결과 비교만 하는 기술 검토 → (2) 유용성과 규칙 차이가 확인되면 사주 엔진 채택 여부 결정 → (3) 점성술은 Swiss Ephemeris 상업 라이선스와 전체 서비스 라이선스 검토가 끝난 뒤 검토 → (4) ziwei-mcp는 독립 검증용으로 채택하지 않고, 기능 비교가 꼭 필요할 때만 보조 비교 대상으로 사용.

이 보고서의 라이선스 요약은 기술적 사전 검토이며 법률 자문이 아니다. 상용 배포 전에 실제 배포 형태와 전체 의존성의 라이선스를 별도로 확인해야 한다.

## 현재 COSMIC FORTUNE 계산 구조

| 엔진 | 현재 구현 및 파일 | 후보와 비교할 때 중요한 현재 기준 |
| --- | --- | --- |
| 자미두수 | `lib/ziwei/chart-generator.ts`가 `iztro@2.6.5`에 명반 생성을 위임하고 `palaces.ts`, `main-stars.ts`, `transformations.ts`, `major-limits.ts`가 결과를 정규화·검사한다. 달력은 `kor-lunar@1.7.0`을 사용한다. | 기본 알고리즘, 음력 설 연 경계, 윤달 1–15일 분할, 야자시 당일 유지, 진태양시 미적용. 전체 명반 독립 정확도는 미검증. 상세: `lib/ziwei/RULES.md`. |
| 사주 | `lib/saju/chart-generator.ts`, `ganzhi.ts`, `solar-terms.ts`, `core-analysis.ts`, `calendar.ts`. 직접 계산하는 연·월·일·시주와 기본 오행·지장간·십성 분석이 있다. 달력 변환은 기존 `kor-lunar`를 이용한다. | 입춘·12절의 실제 시각, 자정 일주 경계, 한국 `Asia/Seoul`, 진태양시 미적용. 대운은 현재 미구현. 전체 명식 독립 검증은 미완료. 상세: `lib/saju/RULES.md`. |
| 서양 점성술 | `lib/astrology/chart-generator.ts`가 `astronomy-engine@2.1.19`로 트로피컬 태양궁·달궁을 계산한다. | ASC·MC·하우스·외행성·애스펙트는 미구현. 시간 미상은 해당 항목을 보류한다. 독립 검증은 제한된 태양·달 교차 확인에 한정. 상세: `lib/astrology/RULES.md`. |

현재 설치 의존성에는 위 세 엔진 외 MCP 후보 패키지가 없다. 이번 작업에서 설치 여부를 바꾸지 않았다.

## 후보별 검토

### 1. 자미두수 — shunshi-ai/ziwei-mcp

저장소 공개 문서는 Python 3.11+의 로컬 계산 코어와 stdio MCP 서버, MIT 라이선스를 표기한다. 12궁, 별, 밝기, 사화를 포함한 명반과 `default`/`zhongzhou` 두 알고리즘을 안내한다. 예시 도구 입력은 양력 형태의 날짜, 시각(hour), 성별이다. 문서가 명시하는 기본은 음력 설 연 경계이며 진태양시 보정은 없다. 야자시도 엔진의 기존 기본 날짜 처리에 의존한다. [저장소 README](https://github.com/shunshi-ai/ziwei-mcp), [LICENSE](https://github.com/shunshi-ai/ziwei-mcp/blob/main/LICENSE), [NOTICE](https://github.com/shunshi-ai/ziwei-mcp/blob/main/NOTICE)

| 검토 항목 | 결과 |
| --- | --- |
| 기존 기능과 중복/보완 | 명궁·신궁, 오행국, 12궁, 주요 별 및 사화는 현재 `iztro` 결과와 대부분 중복. 다른 알고리즘 옵션은 비교 가능성을 보태지만, README는 계산 코어가 `iztro`에서 유래했다고 밝힌다. 따라서 같은 결과가 나와도 독립 검증 증거가 아니다. |
| 라이선스/상업 이용 | 저장소는 MIT라고 명시한다. README/NOTICE는 기반 코드 및 데이터의 출처·별도 고지를 언급하므로, 고정할 배포 태그의 LICENSE/NOTICE와 실제 포함 데이터의 라이선스 고지를 함께 보존해야 한다. |
| 한국 출생/시간대 | 날짜와 시간 시각은 입력할 수 있으나 `Asia/Seoul` 또는 역사적 시간대 offset 필드는 공개 예시에서 확인되지 않는다. 현지 시각을 그대로 쓰는 구조로 보이며, 한국의 과거 시간대 경계 처리는 미확인. |
| 진태양시/절기/대운/ASC 등 | 진태양시 보정 없음. 사주 절기·대운 및 서양 ASC/하우스는 이 후보의 범위가 아님. 자미두수 대운을 포함한 전체 필드 계약은 실제 tool schema와 고정 버전에서 추가 확인 필요. |
| 외부 전송/개인정보 | README는 API 키, 데이터베이스, 호스팅 LLM 없이 로컬 stdio로 실행하는 방식을 안내한다. 그 구성대로 자체 실행하면 출생정보를 후보 운영자의 원격 계산 서버로 보낼 필요가 없다. 패키지 다운로드 및 의존성 설치 시에는 일반적인 공급망 검토가 필요하다. |
| 웹 연결 구조 | Next.js 브라우저에서 직접 MCP를 호출하지 않는다. 서버 측 어댑터에서 stdio MCP 프로세스를 관리하고 입력을 최소화해야 한다. 단, 현재 Vercel 배포를 고려하면 요청마다 프로세스를 띄우는 방식은 맞지 않으므로 독립 검증용 로컬 실행이나 별도 상시 서버가 필요하다. |

**판정:** 현재 계산 교체 후보로는 보류. 독립 검증 도구로는 제외. 계산 계보가 겹치므로 현재의 정확도 공백을 해결하지 못한다.

### 2. 사주 — alexsu1212/freebazi-mcp

README는 `compute_bazi_chart`가 사주 네 기둥, 일간, 십신, 지장간, 오행 분포, 신살·지지 관계, 대운을 반환한다고 설명한다. `trueSolarTime` 기본값은 true, 날짜 경계 기본값은 23시, 연주 경계 기본값은 입춘이다. 대안으로 자정 일진 및 음력 설 연 경계를 제공한다. 날짜·시간, 성별, 도시 또는 경도·UTC offset, 시간 미상과 정책 옵션을 입력받는다. 저장소는 MIT로 표기하고, README는 엔진이 오프라인이며 네트워크 호출 없이 로컬에서 동작한다고 주장한다. [저장소 README](https://github.com/alexsu1212/freebazi-mcp), [LICENSE](https://github.com/alexsu1212/freebazi-mcp/blob/master/LICENSE)

| 검토 항목 | 결과 |
| --- | --- |
| 기존 기능과 중복/보완 | 네 기둥·오행·십성·지장간은 현재 사주 엔진과 중복. 대운과 true-solar-time 보정은 현재 미구현/미적용 부분을 보완할 가능성이 있다. 신살 등은 현재 제품 범위 밖이며 가져올 필요가 없다. |
| 라이선스/상업 이용 | 저장소 라이선스는 MIT로 공개돼 있다. README의 도시 데이터 출처 GeoNames는 CC BY 4.0 표시가 있어 데이터 attribution 유지가 필요하다. 실제 npm 배포물과 전이 의존성, 고정할 버전의 라이선스도 도입 전에 다시 확인한다. |
| 한국 출생/시간대 | 도시 검색 도구는 약 490개 주요 도시와 IANA 시간대를 반환한다고 설명하므로 Seoul 도시 검색은 가능성이 높다. 그러나 `compute_bazi_chart`의 공개 입력은 `city` 또는 `longitude`+`utcOffset`이고, `Asia/Seoul` 문자열을 직접 넘기는 필드는 문서에 없다. 한국의 모든 시·도 좌표가 보장되는지와 과거 출생 시각의 시간대 이력은 미확인. |
| 진태양시/절기/대운/ASC 등 | 진태양시·일주 경계·입춘 연 경계 옵션, 절기 기반 네 기둥, 대운을 제공한다고 문서화돼 있다. 후보의 내부 공식과 현재 프로젝트 규칙의 동등성은 확인되지 않았다. ASC/하우스는 대상 기능이 아님. |
| 외부 전송/개인정보 | README의 계산 경로는 로컬 오프라인, 네트워크 요청 없음이라고 주장한다. 이 점이 사실이면 출생정보는 자체 서버 안에서 계산할 수 있다. 다만 결과에 freebazi.com 차트 링크가 포함될 수 있다고 적혀 있으므로 링크를 열거나 전달할 때 정보가 URL에 포함되는지 소스에서 확인해야 한다. 현 단계에서 코드 실행/네트워크 패킷 감사는 하지 않았으므로 README 주장 이상의 보안 보증은 하지 않는다. |
| 웹 연결 구조 | MCP stdio는 서버 프로세스 안에서 실행 가능하지만 Next.js/Vercel 함수의 수명·프로세스 실행 제약과 맞지 않을 수 있다. 장기적으로는 MCP를 그대로 붙이는 것보다 라이선스/테스트 가능한 계산 코어를 서버 전용 adapter로 호출하거나, 별도 사설 상시 서비스로 격리하는 구조가 적합하다. 출생정보를 브라우저에서 외부 hosted endpoint로 보내지 않는다. |

**기준 차이 주의:** 후보 기본값(true solar time, 23시 날짜 변경)이 COSMIC FORTUNE 기본값(진태양시 미적용, 00시 변경)과 다르다. “기본 설정 그대로” 결과를 비교하면 규칙이 달라 직접 비교가 성립하지 않는다. 후보에서 `trueSolarTime=false`, `dayRule=midnight`을 지정하고, 입춘 기준 및 시간대를 확인할 수 있을 때만 동일 조건 비교를 해야 한다. 후보 도입이 현재 사주 결과의 오류를 뜻하지는 않는다.

**판정:** 세 후보 중 우선 기술 검토 대상이지만, 아직 제품 계산 엔진으로 도입하지 않고 보류. 우선 로컬 단위 시험에서 한국 입력, 경계 정책, 대운 근거 및 결과 스키마를 검증한다.

### 3. 서양 점성술 — intellecat/astrology-mcp

README는 TypeScript MCP 서버, `@swisseph/node`, Luxon, node-geocoder를 사용한다고 밝힌다. 전체 행성 위치, ASC/MC, 하우스, 애스펙트 및 하우스 시스템 선택을 제공하며, tropical zodiac이라고 명시한다. 입력은 현지 날짜·시각과 좌표 또는 도시명이다. [저장소 README](https://github.com/intellecat/astrology-mcp), [package.json](https://github.com/intellecat/astrology-mcp/blob/main/package.json)

| 검토 항목 | 결과 |
| --- | --- |
| 기존 기능과 중복/보완 | 태양궁·달궁은 기존과 중복. ASC/MC·하우스·행성·애스펙트는 현재 범위를 보완한다. |
| 라이선스/상업 이용 | 저장소 README는 AGPL-3.0으로 표시한다. 또한 `@swisseph/node`/Swiss Ephemeris는 AGPL 또는 Astrodienst Professional License의 이중 라이선스임을 공식 문서가 설명한다. AGPL을 선택하면 네트워크로 서비스를 제공할 때 소스 공개 의무가 생길 수 있고, 폐쇄형 상용 서비스라면 별도 Professional License 조건을 먼저 확인해야 한다. 이 후보를 상용 서비스에 그대로 채택하는 것은 현재 보류해야 한다. [Swiss Ephemeris 공식 라이선스 설명](https://www.astro.com/swisseph/swephinfo_e.htm), [Swiss Ephemeris 프로그래밍 문서](https://www.astro.com/swisseph-download/doc/swephprg.pdf) |
| 한국 출생/시간대 | 위도·경도 및 로컬 시각 입력은 지원하지만, README의 도구 파라미터에 IANA timezone 필드는 명시돼 있지 않다. Luxon을 의존성으로 열거했어도 출생일의 `Asia/Seoul` historical offset/DST 처리가 입력 계약과 코드에서 확인되지 않으므로 지원 확정 불가. 좌표를 직접 보내 도시 geocoding은 피할 수 있다. |
| 진태양시/절기/대운/ASC 등 | ASC·MC·하우스·행성·애스펙트는 제공. 진태양시나 사주 절기·대운은 관련 범위가 아니다. 서양 차트의 현지시각→UTC 처리와 좌표계/황도 옵션을 도입 전에 확인해야 한다. |
| 외부 전송/개인정보 | stdio로 로컬 실행할 수 있지만 도시명 좌표 변환 기능은 node-geocoder를 사용하므로 도시 문자열이 외부 geocoding provider로 전달될 수 있다. 입력에 좌표를 직접 넣고 geocoding 도구를 쓰지 않으면 그 경로를 피할 수 있으나, Swiss Ephemeris 계산은 로컬이라는 점을 고정 버전 소스에서 확인해야 한다. MCP를 원격 호스트로 붙이면 출생정보가 해당 호스트로 전송된다. |
| 웹 연결 구조 | 로컬 stdio 서버를 서버 측에서 관리하거나, 통제되는 사설 계산 서비스로 실행해야 한다. Vercel 함수에서 자식 프로세스·네이티브 addon을 호출하는 구성이 배포상 적합한지 별도 검증이 필요하다. API route를 경계로 요청 검증, timeout, 입력 최소화, 민감 로그 차단을 둔다. |

**판정:** 계산 기능은 매력적이나 AGPL/Swiss Ephemeris 상업 라이선스 문제와 시간대 계약이 선결되지 않아 도입 보류. 상용 라이선스 또는 AGPL 공개 의무를 수용할 제품 결정 전에는 설치하지 않는다.

## 개인정보 및 서비스 구조 공통 원칙

- MCP 연결을 브라우저에 노출하지 않고 Next.js 서버 측 route/adapter에서만 호출한다.
- 사용자 이름, 저장 동의 정보, 이메일 등 계산에 불필요한 정보를 제거한다. 계산 입력도 필요한 생년월일·시간·지역·성별만 전달하고, 로그에는 원문 입력이나 전체 요청/응답을 남기지 않는다.
- 로컬 stdio라고 주장하는 후보는 실제로 고정된 소스 버전과 의존성까지 확인한 뒤 외부 네트워크 호출이 없는지 검증한다. 원격 MCP는 사업자·보유기간·전송 위치·삭제 정책을 확인하고 별도 동의와 개인정보 처리 고지를 준비하기 전에는 사용하지 않는다.
- MCP는 개발 보조 통신 규격이다. 사용자 요청마다 Vercel serverless 함수에서 MCP 프로세스를 새로 띄우는 방식보다, 계산 코어 직접 호출(가능한 라이선스일 때), 또는 사설 상시 실행 서비스와 내부 인증이 있는 서버 adapter가 안정적이다.
- 응답에는 계산 규칙 식별자, 엔진 버전, 시간대/좌표 기준, uncertainty 및 validation status를 보존하고, 현재 계산 결과와 후보 결과를 자동으로 덮어쓰지 않는다.

## 결정 및 효율적 다음 순서

1. **freebazi-mcp: 조건부 보류 / 우선 검토.** MIT와 로컬 실행은 장점. 고정 태그의 소스·전이 라이선스 확인, 오프라인 여부 점검, Seoul 및 과거 Asia/Seoul 정책 입력 가능성 확인, `trueSolarTime=false` + `midnight`로 가상 사례 비교가 선행돼야 한다. 독립 정답으로 간주하지 말고 다른 구현과의 차이 탐색 도구로만 사용한다.
2. **ziwei-mcp: 독립 검증용 도입 제외, 기능 비교는 보류.** 기존 `iztro`와 계보가 같아서 독립 검증을 해결하지 못한다. 기존 계산을 바꿔야 할 독립 근거가 생기기 전에는 도입 효익이 낮다.
3. **astrology-mcp: 상업 배포 도입 보류.** 먼저 Swiss Ephemeris Professional License 필요 여부 및 AGPL 의무에 대한 법무/사업 결정을 내린다. 그 다음 IANA timezone 및 local time→UTC 경로를 검토한다. 라이선스가 해결되지 않으면 현 `astronomy-engine` 유지 또는 별도 허용 라이선스 대안을 조사한다.
4. MCP를 실제 서비스에 붙이는 결정은 위 기준 비교와 데이터 보호 검토 이후 별도 단계로 한다. 이번 보고서에서는 어떤 서버도 설치·연결하지 않았다.

## 참고 출처

- [shunshi-ai/ziwei-mcp README](https://github.com/shunshi-ai/ziwei-mcp)
- [shunshi-ai/ziwei-mcp LICENSE](https://github.com/shunshi-ai/ziwei-mcp/blob/main/LICENSE) / [NOTICE](https://github.com/shunshi-ai/ziwei-mcp/blob/main/NOTICE)
- [alexsu1212/freebazi-mcp README](https://github.com/alexsu1212/freebazi-mcp) / [LICENSE](https://github.com/alexsu1212/freebazi-mcp/blob/master/LICENSE)
- [intellecat/astrology-mcp README](https://github.com/intellecat/astrology-mcp) / [package.json](https://github.com/intellecat/astrology-mcp/blob/main/package.json)
- [Astrodienst Swiss Ephemeris licensing](https://www.astro.com/swisseph/swephinfo_e.htm)
- [Swiss Ephemeris programming interface and dual licensing](https://www.astro.com/swisseph-download/doc/swephprg.pdf)
