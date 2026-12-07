# Gemini 연결 준비

- `client.ts`: 서버에서 Gemini API를 호출하는 공통 함수입니다.
- `app/api/gemini/route.ts`: `POST /api/gemini` 요청을 Gemini로 전달합니다. 본문은 `{ "prompt": "..." }` 형식입니다.
- `.env.example`: 필요한 환경 변수 예시입니다.

## 로컬에서 키 설정

1. Google AI Studio에서 Gemini API 키를 발급합니다.
2. 프로젝트 루트의 `.env.local`에 `GEMINI_API_KEY=발급받은키`를 입력합니다.
3. 개발 서버를 껐다가 다시 실행합니다.

키는 서버에서만 읽으며 브라우저 코드로 전달하지 않습니다. 현재 운세 파이프라인이나 화면에는 연결하지 않았고, Gemini API 연결 경로만 준비했습니다. API 경로를 공개 서비스에 쓰기 전에는 사용자 인증, 요청 제한, 개인정보 전송 동의를 추가해야 합니다.

현재는 비용 없는 코드 구조만 준비한 상태입니다. 실제 API 응답은 유효한 키를 설정한 뒤 확인할 수 있습니다.
