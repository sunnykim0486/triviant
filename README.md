# TRIVIAN Global Meeting Copilot (MVP)

한국 기업(데크카본)과 해외 기업 간 비즈니스 미팅을 위한 **AI 실시간 통역 + 질문 추천 + 보안 경고** 웹 애플리케이션.
단순 번역기가 아니라, 회의 전체 맥락을 누적 분석하여 다음에 물어야 할 질문을 추천하는 Human-in-the-loop 미팅 코파일럿입니다.

## 실행 방법

```bash
npm install
cp .env.example .env      # API 키 입력
npm run dev               # http://localhost:3000
```

`.env` 설정:

| 변수 | 설명 |
|---|---|
| `AI_PROVIDER` | `anthropic`(실제 AI) 또는 `mock`(키 없이 전체 앱 테스트) |
| `ANTHROPIC_API_KEY` | Claude API 키 — **서버 전용, 클라이언트에 노출되지 않음** |
| `ANTHROPIC_MODEL` | 기본 `claude-sonnet-4-5` |

키가 없어도 `AI_PROVIDER=mock` 또는 키 미설정 시 자동으로 Mock 모드로 동작하며,
실시간 미팅 화면의 **"▶ Mock Audio"** 버튼으로 그래핀 협상 샘플 시나리오 전체를 재생할 수 있습니다.

```bash
npm test        # Vitest 단위 테스트 (스키마 검증·마스킹·보안 감지·Mock 추천·저장 계층)
npm run build   # 프로덕션 빌드
```

## 화면 구성

1. **미팅 준비 (`/`)** — 미팅 정보·핵심 키워드·필수 확인사항 + 보안등급·공개 금지 정보·NDA·승인 필요 항목. "샘플 데이터 불러오기" 제공.
2. **실시간 미팅 (`/meeting`)** — 좌: 대화 기록(원문+번역+신뢰도), 우: 추천 질문 3개 / 진행 현황(확인·미확인·리스크) / 보안·협상 경고.
3. **선택 질문 표시** — 질문 카드 선택 시 대형 화면 표시 + 스페인어 TTS 읽기 + 대화 기록 추가.
4. **미팅 결과 (`/summary`)** — 회의록·합의/미합의·후속조치·이메일 초안(한/서), Markdown·JSON·텍스트 내보내기, 기록 즉시 삭제.

## 아키텍처

```
src/lib/schemas.ts      Zod 스키마 + 안전한 JSON 파싱(재시도·기본값 폴백)
src/lib/ai/provider.ts  AIProvider 인터페이스 (교체 가능)
src/lib/ai/anthropic.ts Claude 구현 (서버 전용, JSON 재시도 로직 포함)
src/lib/ai/mock.ts      Mock 구현 (오프라인·대외비 미팅용)
src/lib/storage/        저장 계층 추상화 (localStorage / memory → Supabase·PG 교체 가능)
src/lib/masking.ts      민감정보 마스킹 (외부 전송 전 치환, 응답 복원)
src/lib/security.ts     규칙 기반 보안·협상 경고 (100% 로컬 실행)
src/lib/speech.ts       Web Speech API 음성 인식·TTS (미지원 시 텍스트 모드 폴백)
src/app/api/ai/*        모든 AI 호출은 서버 라우트 경유 (키 비노출)
```

언어는 `schemas.ts`의 `LANGUAGES`에 항목 추가만으로 확장됩니다 (영어·중국어·일본어 기본 등록됨).

## 보안 원칙 (구현됨)

- 음성 원본은 저장하지 않음 (브라우저 음성인식 결과 텍스트만 사용)
- 대화 기록·요약은 **브라우저 로컬(localStorage)에만** 저장
- 외부 AI API 전송 데이터 범위를 화면에 상시 표시
- API 키는 서버 환경변수로만 관리, 모든 AI 호출은 서버 라우트 경유
- 회사명·제품명·공개 금지 항목 마스킹 옵션
- 미팅별 공개/내부/대외비 등급 — 대외비는 외부 AI 기본 비활성화(로컬 Mock으로 동작)
- 회의 종료 시 기록 즉시 삭제 + 저장 상태 표시
- 경고는 "가능성" 수준으로만 표기하며 최종 판단은 사용자가 수행

## 서버 STT (Whisper) — 선택 사항

`OPENAI_API_KEY`를 설정하면 실시간 미팅 화면에 **"🎧 서버 STT"** 버튼이 나타납니다.
MediaRecorder로 녹음한 음성을 `/api/stt`로 전송해 Whisper로 변환하며, 오디오는 요청 처리 중 메모리에서만 사용되고 저장되지 않습니다.
미설정 시 브라우저 음성 인식·텍스트 입력만 표시됩니다. 대외비(외부 AI 비활성화) 미팅에서는 서버 STT 옵션이 숨겨집니다.
`src/lib/stt/provider.ts` 인터페이스로 다른 STT 엔진으로 교체 가능합니다.

## Supabase 클라우드 저장 — 선택 사항

1. Supabase 프로젝트 생성 후 `supabase/migrations/001_meeting_sessions.sql` 실행
2. `.env`에 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` 설정
3. 미팅 결과 화면에 **"☁ Supabase에 저장"** 버튼이 나타남 (옵트인 방식)

**대외비 미팅은 코드 수준에서 클라우드 업로드가 차단됩니다** (`TableSessionRepository`가 예외 발생).
저장 계층은 `KeyValueTable` 인터페이스로 추상화되어 PostgreSQL 등 다른 백엔드로 교체 가능합니다.
프로덕션 전 RLS 정책에 사용자별 소유권(user_id + auth.uid())을 추가하세요.

## Playwright E2E

```bash
npm run build
npx playwright install chromium   # 최초 1회
npm run test:e2e
```

시나리오: 준비→미팅 시작, Mock 대화→번역 표시, 추천 질문 카드→선택→대형 표시→기록 추가,
보안 경고 감지(승인 필요 항목), 회의록 생성·내보내기, 대외비 모드 외부 AI 차단, 기록 즉시 삭제 검증.
Mock AI 모드로 실행되므로 API 키가 필요 없습니다.

## 알려진 MVP 한계

- 브라우저 음성 인식은 Chrome/Edge 계열에서 동작 (미지원 시 텍스트 모드 자동 폴백)
- Mock 번역은 샘플 시나리오 외 문장에 대해 실제 번역을 제공하지 않음
- 서버 STT는 발화 단위 녹음-변환 방식 (연속 스트리밍 STT는 다음 단계)
