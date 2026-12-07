# STEP 7.2 — MCP 통합 및 중복 정리 점검

작성일: 2026-12-08

## 결론

이번 변경에서는 계산 엔진 파일이나 패키지를 삭제하지 않았고, 웹 API 경로도 MCP로 전환하지 않았다. 현재 제공된 연결 정보는 Codex 개발 도구용 stdio MCP 설정이며, Next.js 웹사이트가 호출할 배포용 HTTP MCP 주소는 없다. 자미두수 MCP의 실제 서버 호출도 이 실행 환경의 Windows 하위 Git 프로세스 권한 오류로 검증되지 않았다. 따라서 대체 정상 작동과 기존 테스트 대체를 확인하기 전에 기존 계산기를 제거하거나 MCP 결과를 Gemini 파이프라인에 연결하면 안 된다.

현재 안전하게 확인된 상태는 “Codex에서 MCP 도구를 사용할 수 있도록 등록됨”이다. “웹사이트가 MCP를 호출함”은 아직 구현되지 않았다.

## Git 및 변경사항 확인

- 작업 폴더에서 `git status --short`를 실행했으나, 현재 폴더와 상위 경로에 Git 저장소가 없어 기준 변경사항을 확인할 수 없었다 (`fatal: not a git repository`).
- 기존 파일을 덮어쓰거나 삭제하지 않았다. 이 보고서만 추가했다.
- 기존 계산 코드와 패키지 manifest/lockfile 변경: 없음.

## MCP와 웹 런타임 비교

| 엔진 | 현재 연결 | MCP에서 확인된 계산/조건 | 기존 코드와의 중요한 차이 | 정리 판정 |
|---|---|---|---|---|
| 자미두수 | `.codex/config.toml`의 `uvx` stdio 서버, `getZiweiChart` | 날짜·시각·성별 입력. 저장소 README는 기본 경계가 음력 설, 야자시 기존 규칙, 진태양시 보정 없음이라고 설명한다. 엔진은 iztro 계열에서 파생됐다. | 로컬 어댑터는 `kor-lunar` 변환과 iztro 옵션을 직접 관리하며, 음력 입력 및 시간 미상 처리가 별도로 있다. MCP 호출 경로는 현재 검증되지 않았다. | 기존 `lib/ziwei/**`와 `iztro`, `kor-lunar` 제거 보류. |
| 사주 | `.codex/config.toml`의 Node stdio 서버, `compute_bazi_chart` | `yearRule: lichun`, `dayRule: midnight`, `trueSolarTime: false`를 명시할 수 있다. 성별은 남/녀 필수, 날짜는 양력 연·월·일로 입력한다. `timeUnknown`은 MCP 설명상 시주를 tentative로 다룬다. | 기존 계산 정책 일부는 옵션으로 맞출 수 있지만, 윤달 입력 필드가 없고 출생시간 미상도 임시 시간 인자를 받는 서버 내부 동작과 구분해야 한다. 기존 모듈은 음력/윤달 변환, 절입 순간과 `partial` 상태를 구조화한다. | 기존 `lib/saju/**`, `kor-lunar`, `lunar-typescript` 제거 보류. 윤달/성별 미선택 프로필은 대체 계약이 없음. |
| 점성술 | `.codex/config.toml`의 Node stdio 서버, `compute_natal_chart` | 현지 날짜시간, IANA 시간대, 위도·경도, 열대황도/하우스 옵션 입력. 태양·달 및 ASC/MC·하우스 등 반환 범위가 기존 최소 엔진보다 넓다. | Auseklis의 MCP 계산 경로는 `astronomy-engine`을 사용하며, 기존 엔진과 천문 계산 계보가 겹친다. 시간 미상 입력은 MCP 도구 스키마가 받지 않는다. | 기존 `lib/astrology/**` 삭제 보류. 시간 미상 처리가 동등하지 않고 독립 계산기가 아니다. |

위 비교는 서비스 계산 정확도 검증을 뜻하지 않는다. MCP와 기존 구현의 일부 계보가 겹치며, 서로 결과가 같아도 독립 정확도 검증으로 볼 수 없다.

## 삭제 전 후보와 판정

### 삭제 후보 — 삭제하지 않음

- `lib/ziwei/**`, `lib/saju/**`, `lib/astrology/**`: 현재 `lib/fortune-pipeline/index.ts`와 해당 엔진 테스트가 직접 참조한다. MCP를 실제 호출하는 앱 경로, MCP 응답 정규화기, 동일 계약의 대체 테스트가 아직 없다.
- `iztro`, `kor-lunar`, `lunar-typescript`: 계산기 외에도 검사/fixture/test 경로와 달력 변환에 직접 사용된다. MCP에 윤달 입력 대응이 없으므로 완전 대체라고 판단할 수 없다.
- `astronomy-engine`: Auseklis의 런타임 의존성이며, 현재 프로젝트 직접 코드도 사용한다. 제거 시 의존성 그래프와 기존 테스트를 깨뜨릴 수 있다.

삭제 이유를 확인했지만, 삭제 안전 조건(대체 호출 성공, 계약 호환, 대체 테스트)이 충족되지 않아 삭제를 실행하지 않았다.

## 실제 코드 연결 영향

- `app/api/fortune-reading/route.ts`는 동기식 `generateFortunePipeline(input)`을 호출한 뒤 `buildGeminiFortunePrompt()`에 그 결과를 전달한다.
- `lib/fortune-pipeline/index.ts`는 세 로컬 `generate*Chart()` 함수를 직접 호출한다.
- `lib/fortune-pipeline/evidence-mapping.ts`와 `lib/ai/gemini/fortune-reading.ts`는 기존 결과의 `chart.*` JSON 경로와 타입에 의존한다. 원본 MCP 결과를 그대로 넣으면 주제별 근거 검증과 Gemini의 allowlist가 맞지 않는다.
- 즉 실제 교체에는 MCP 결과 정규화, 새 sourcePath/ruleId 매핑, 서버 파이프라인 비동기화, 오류·부분 결과 정책 및 해당 테스트가 필요하다. 이번에는 어느 단계도 임의로 축약하거나 기존 근거 검증을 우회하지 않았다.

## 실행 및 배포 제약

- FreeBazi와 Auseklis의 Node stdio 도구 목록/입력 스키마는 현재 설치된 패키지로 조회했다.
- 자미두수 `uvx`는 고정된 Git 태그를 내려받았지만, MCP SDK 하위 프로세스가 Git을 실행할 때 Windows 실행 환경에서 `NtCreateDirectoryObject ... 0xC0000022` 오류로 서버 연결이 닫혔다. MCP 호출 결과를 검증할 수 없어 응답 파서를 만들지 않았다.
- 기존 `.codex/config.toml`은 개발 도구 설정이며 웹 Route Handler가 이를 자동 호출하지 않는다.
- Vercel 공식 문서는 stdio 하위 프로세스 방식은 로컬 개발에서만 사용할 수 있고 배포 환경에서는 HTTP 전송을 사용하도록 안내한다. 세 MCP의 배포용 HTTP 주소/인증 설정은 현재 프로젝트에 없다. Auseklis는 별도 self-hosted Worker 형태가 가능하지만, Ziwei와 FreeBazi도 각각 배포 가능한 HTTP 서버를 마련해야 한다.
- 따라서 현재 구성으로 MCP가 Vercel 웹사이트에서 직접 실행된다고 보고하지 않는다.

## 파일 및 패키지 정리 결과

| 분류 | 대상 | 결과 |
|---|---|---|
| 생성 | `docs/verification/STEP-7.2-MCP-INTEGRATION-CLEANUP.md` | 이 점검 보고서만 추가 |
| 삭제 | 로컬 계산 함수/모듈 | 없음 — MCP 대체 동등성 미확인 |
| 삭제 | 패키지 | 없음 — 기존 모듈/테스트/타 계산기의 참조 존재 |
| 교체 | 웹 계산 파이프라인 | 없음 — 연결 및 출력 계약 검증 미완료 |
| 유지 | `iztro`, `kor-lunar`, `lunar-typescript`, `astronomy-engine`, `auseklis`, `freebazi-mcp` | 기존 manifest 상태 그대로 |

용량 변화: 코드 및 npm 의존성에서 제거된 바이트는 **0 B**. 이번 작업이 추가한 것은 Markdown 보고서뿐이며, 파일 크기나 의존성 용량 절감을 주장하지 않는다. `.mcp-runtime`은 로컬 실행 캐시/바이너리 영역이며 package cleanup 결과로 세지 않았다.

남은 중복: 세 로컬 계산기 구현과 MCP 계산기가 개념적으로 겹친다. 다만 현 상태에서 웹사이트 활성 계산 경로는 여전히 기존 로컬 계산기 한 경로이므로 런타임 중복 계산은 발생하지 않는다.

## 검사 결과

| 검사 | 결과 |
|---|---|
| 기존 자동 테스트 | 통과 — 18개 파일, 347개 테스트 |
| TypeScript (`npx tsc --noEmit`) | 통과 |
| ESLint (`npm run lint`) | 통과 |
| Production Build (`npm run build`) | 통과 — Next.js 16.4.6 |
| MCP 통합 테스트 | 미실행/미통과가 아니라 **미검증** — 실제 앱 경로는 아직 MCP를 호출하지 않고, Ziwei stdio 서버 기동 확인이 권한 오류로 완료되지 않음 |

기존 검사 통과는 MCP 대체 계산의 정확도나 웹 연결 성공을 의미하지 않는다.

## 다음에 필요한 일

1. 세 MCP를 웹 배포 환경에서 접근할 수 있는 보호된 HTTP MCP 서비스로 배포하고 각 URL·인증 방식을 확정한다. Vercel 배포가 필요 없고 로컬 개발만 목표라면 로컬 stdio 실행 환경을 먼저 고정한다.
2. MCP 별 출력 정규화 타입을 별도로 설계하고, 민감 입력·FreeBazi 공유 링크를 제거한 뒤 허용된 결과만 보존한다.
3. 날짜계·성별·시간 미상·음력 윤달에서 MCP가 지원하지 않는 입력을 `partial/withheld`로 명시하고 계산값을 만들지 않는다.
4. 정규화기 및 오류·시간초과·한 엔진 실패를 포함한 대체 테스트를 만든 후 `app/api/fortune-reading`을 MCP 기반 비동기 파이프라인으로 교체한다.
5. 기존 로컬 모듈은 새로운 경로와 테스트가 통과한 이후에만, 실제로 참조되지 않는 범위부터 제거한다. 그 다음 `npm ls` 및 빌드 결과를 기준으로 패키지 의존성을 재평가한다.

참고: [Ziwei MCP README](https://github.com/shunshi-ai/ziwei-mcp), [FreeBazi MCP README](https://github.com/alexsu1212/freebazi-mcp), [Auseklis README](https://github.com/igmizo/auseklis), [Vercel stdio MCP 안내](https://vercel.com/docs/mcp/integrations/ai-sdk).
