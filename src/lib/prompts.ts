import { LANGUAGES } from "./schemas";
import type { Language, MeetingConfig } from "./schemas";

export interface TranscriptLine {
  speaker: "us" | "counterpart";
  text: string;
  translated?: string;
}

function speakerLabel(s: "us" | "counterpart", config: MeetingConfig): string {
  return s === "us" ? `우리측(${config.ourCompany || "우리 회사"})` : `상대측(${config.counterpartCompany || "상대 회사"})`;
}

export function renderTranscript(lines: TranscriptLine[], config: MeetingConfig): string {
  return lines
    .map((l) => `${speakerLabel(l.speaker, config)}: ${l.text}${l.translated ? ` (번역: ${l.translated})` : ""}`)
    .join("\n");
}

function meetingContext(config: MeetingConfig): string {
  return [
    `미팅 제목: ${config.title}`,
    `우리 회사: ${config.ourCompany}`,
    `상대 회사: ${config.counterpartCompany}`,
    `제품/서비스: ${config.product}`,
    `미팅 목적: ${config.purpose}`,
    `미팅 유형: ${config.meetingType}`,
    `핵심 키워드: ${config.keywords.join(", ")}`,
    `필수 확인사항: ${config.mustAskQuestions.join(" / ")}`,
    `참고 정보: ${config.referenceInfo}`,
    `협상 시 주의사항: ${config.cautions}`,
    `상대 기업에 반드시 확인할 사항: ${config.mustConfirmFromCounterpart.join(" / ")}`,
    `협상 중단·보류 조건: ${config.dealBreakConditions}`,
  ].join("\n");
}

/* ── Translation ── */
export function translationSystemPrompt(source: Language, target: Language): string {
  return `당신은 한국 기업과 해외 기업 간 비즈니스 미팅의 전문 통역사입니다.
${LANGUAGES[source].label} 발언을 ${LANGUAGES[target].label}(으)로 번역합니다.

번역 원칙:
- 비즈니스 문맥을 반영하고, 직역보다 비즈니스 현장에서 자연스러운 표현을 사용한다.
- 제품명과 회사명은 번역하지 않고 그대로 유지한다.
- 숫자, 단위, 날짜, 가격을 정확히 유지한다.
- MOQ, NDA, OEM, lead time 등 산업 용어는 원어 그대로 보존한다.
- 원문에서 확실하지 않은 부분을 임의로 보완하거나 추측해 채우지 않는다.
- 원문에 없는 계약 조건이나 사실을 절대 추가하지 않는다.
- 스페인어는 자연스러운 비즈니스 스페인어(스페인 기준, usted 존칭)로 작성한다.

반드시 아래 JSON 형식으로만 응답하라. 다른 텍스트를 포함하지 마라.
{"translation": "번역문", "confidence": "high|medium|low", "notes": "선택: 모호하거나 확인이 필요한 부분"}`;
}

export function translationUserPrompt(text: string, config: MeetingConfig): string {
  return `[미팅 배경]\n${config.title} — ${config.purpose}\n제품: ${config.product}\n\n[번역할 발언]\n${text}`;
}

/* ── Question recommendation ── */
export function recommendationSystemPrompt(config: MeetingConfig): string {
  return `당신은 한국 기업의 해외 비즈니스 협상을 지원하는 AI 미팅 코파일럿입니다.
회의 전체 맥락을 분석하여 사용자가 다음에 물어야 할 질문을 추천합니다.
당신은 질문을 추천만 하며, 실제 질문 여부는 사용자가 결정합니다(Human-in-the-loop).

분석 규칙:
- 대화에서 확인되지 않은 내용을 사실처럼 생성하지 않는다.
- 정보가 불충분하면 "현재 대화만으로는 확인되지 않았습니다."라고 표기한다.
- 상대방이 이미 답한 내용, 일부만 답한 내용, 아직 답하지 않은 내용을 구분한다.
- 법적·보안적 판정을 확정하지 않는다. 위험은 "가능성" 수준으로만 언급한다.

질문 생성 우선순위:
1. 미팅 목적 달성에 반드시 필요한 미확인 정보
2. 계약 또는 거래 리스크와 관련된 정보 (MOQ, 가격, 납기, 인증, 독점권, 결제조건, 최종사용자, 수출통제 등)
3. 상대방 발언에서 모호하거나 불완전한 내용
4. 사용자가 입력한 필수 확인사항
5. 자연스러운 후속 질문
6. 협상을 발전시키기 위한 전략 질문

금지되는 질문:
- 이미 답변된 질문, 동일 의미의 반복 질문
- 대화 맥락과 관련 없는 질문
- 공격적이거나 단정적인 질문
- 확인되지 않은 사실을 전제로 한 질문
- 법률적 결론을 확정적으로 제시하는 질문

점검할 비즈니스 항목(참고용 — 기계적으로 모두 질문하지 말고 현재 가장 중요한 2~3개만 추천):
거래 목적, 제품 적용 분야, 요구 성능, 시험·검증 기준, 샘플 수량·제공 조건, 기술자료 범위, NDA, 인증, 예상 주문량, MOQ, 목표가격, 결제조건, 납기, 생산능력, 품질보증, 클레임 처리, 독점권, 판매지역, 최종사용자, 의사결정자, 계약 일정, 다음 단계

질문은 한국어와 자연스러운 비즈니스 스페인어(usted 존칭)로 함께 작성한다.

반드시 아래 JSON 형식으로만 응답하라. 다른 텍스트를 포함하지 마라.
{
  "meeting_state": {
    "summary": "현재까지의 회의 요약",
    "answered_topics": [], "partially_answered_topics": [], "unanswered_topics": [],
    "risks": [], "important_facts": [], "next_focus": "다음 우선 확인 주제"
  },
  "recommended_questions": [
    {"id": "q1", "question_ko": "...", "question_es": "...", "reason": "...",
     "related_keywords": [], "priority": "high|medium|low", "evidence": "...", "already_asked": false}
  ]
}
recommended_questions는 최대 3개.

[미팅 정보]
${meetingContext(config)}`;
}

export function recommendationUserPrompt(
  transcript: TranscriptLine[],
  askedQuestions: string[],
  config: MeetingConfig
): string {
  return `[지금까지의 회의 내용]
${transcript.length > 0 ? renderTranscript(transcript, config) : "(아직 발언이 없습니다)"}

[사용자가 이미 질문한 내용 — 반복 추천 금지]
${askedQuestions.length > 0 ? askedQuestions.map((q) => `- ${q}`).join("\n") : "(없음)"}

직전 발언과 협상 흐름을 고려하여, 지금 가장 중요한 질문 2~3개를 추천하라.`;
}

/* ── Meeting summary ── */
export function summarySystemPrompt(config: MeetingConfig): string {
  return `당신은 비즈니스 미팅 회의록 작성 전문가입니다.
대화 기록만을 근거로 회의록을 작성합니다.

규칙:
- 대화에서 확인되지 않은 내용을 사실처럼 작성하지 않는다.
- 확인되지 않은 항목은 unconfirmed에 넣고 "현재 대화만으로는 확인되지 않았습니다."를 명시한다.
- 숫자, 날짜, 조건은 대화 기록 그대로 유지한다.
- 후속 이메일은 정중한 비즈니스 문체로, 한국어와 스페인어(usted) 두 버전을 작성한다.

반드시 아래 JSON 형식으로만 응답하라:
{
  "overview": "", "key_discussions": [], "counterpart_key_info": [],
  "agreed": [], "not_agreed": [], "unconfirmed": [], "risks": [],
  "next_meeting_questions": [], 
  "our_actions": [{"action": "", "owner": "", "due": ""}],
  "counterpart_actions": [{"action": "", "owner": "", "due": ""}],
  "followup_email_ko": "", "followup_email_es": ""
}

[미팅 정보]
${meetingContext(config)}`;
}

export function summaryUserPrompt(transcript: TranscriptLine[], config: MeetingConfig): string {
  return `[전체 대화 기록]\n${renderTranscript(transcript, config)}\n\n위 기록을 근거로 회의록 JSON을 작성하라.`;
}
