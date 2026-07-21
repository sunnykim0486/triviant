import { z } from "zod";

/* ── Languages (modular: add "en" | "zh" | "ja" here to extend) ── */
export const LanguageSchema = z.enum(["ko", "es", "en", "zh", "ja"]);
export type Language = z.infer<typeof LanguageSchema>;

export const LANGUAGES: Record<Language, { label: string; bcp47: string; ttsVoice: string }> = {
  ko: { label: "한국어", bcp47: "ko-KR", ttsVoice: "ko-KR" },
  es: { label: "Español", bcp47: "es-ES", ttsVoice: "es-ES" },
  en: { label: "English", bcp47: "en-US", ttsVoice: "en-US" },
  zh: { label: "中文", bcp47: "zh-CN", ttsVoice: "zh-CN" },
  ja: { label: "日本語", bcp47: "ja-JP", ttsVoice: "ja-JP" },
};

/* ── Security ── */
export const SecurityLevelSchema = z.enum(["public", "internal", "confidential"]);
export type SecurityLevel = z.infer<typeof SecurityLevelSchema>;

export const SECURITY_LEVEL_LABELS: Record<SecurityLevel, string> = {
  public: "공개",
  internal: "내부",
  confidential: "대외비",
};

export const WarningTypeSchema = z.enum([
  "security_review",
  "nda_check",
  "undisclosed_tech",
  "price_approval",
  "contract_terms",
  "export_control",
  "certification_check",
  "forbidden_topic",
]);
export type WarningType = z.infer<typeof WarningTypeSchema>;

export const WARNING_TYPE_LABELS: Record<WarningType, string> = {
  security_review: "보안 검토 필요",
  nda_check: "NDA 확인 필요",
  undisclosed_tech: "미공개 기술정보 가능성",
  price_approval: "가격 승인 필요",
  contract_terms: "계약조건 확인 필요",
  export_control: "수출통제 검토 필요",
  certification_check: "인증·시험결과 확인 필요",
  forbidden_topic: "공개 금지 항목 관련 가능성",
};

export const SecurityWarningSchema = z.object({
  id: z.string(),
  type: WarningTypeSchema,
  message: z.string(),
  relatedText: z.string(),
  timestamp: z.number(),
});
export type SecurityWarning = z.infer<typeof SecurityWarningSchema>;

/* ── Meeting configuration ── */
export const MeetingConfigSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  ourCompany: z.string().default(""),
  counterpartCompany: z.string().default(""),
  product: z.string().default(""),
  purpose: z.string().default(""),
  meetingType: z.string().default("영상회의"),
  sourceLang: LanguageSchema.default("ko"),
  targetLang: LanguageSchema.default("es"),
  keywords: z.array(z.string()).default([]),
  mustAskQuestions: z.array(z.string()).default([]),
  referenceInfo: z.string().default(""),
  cautions: z.string().default(""),
  // Security block
  securityLevel: SecurityLevelSchema.default("internal"),
  allowedInfo: z.string().default(""),
  forbiddenInfo: z.array(z.string()).default([]),
  ndaSigned: z.boolean().default(false),
  techDataScope: z.string().default(""),
  priceDisclosureScope: z.string().default(""),
  approvalRequiredItems: z.array(z.string()).default([]),
  mustConfirmFromCounterpart: z.array(z.string()).default([]),
  dealBreakConditions: z.string().default(""),
  maskingEnabled: z.boolean().default(false),
  externalAiEnabled: z.boolean().default(true),
});
export type MeetingConfig = z.infer<typeof MeetingConfigSchema>;

/* ── Transcript ── */
export const SpeakerSchema = z.enum(["us", "counterpart"]);
export type Speaker = z.infer<typeof SpeakerSchema>;

export const TranscriptEntrySchema = z.object({
  id: z.string(),
  speaker: SpeakerSchema,
  timestamp: z.number(),
  lang: LanguageSchema,
  originalText: z.string(),
  translatedText: z.string().default(""),
  translationStatus: z.enum(["pending", "done", "error", "low_confidence"]).default("pending"),
  confidence: z.enum(["high", "medium", "low"]).optional(),
  fromRecommendation: z.boolean().optional(),
});
export type TranscriptEntry = z.infer<typeof TranscriptEntrySchema>;

/* ── Translation response ── */
export const TranslationResponseSchema = z.object({
  translation: z.string(),
  confidence: z.enum(["high", "medium", "low"]).default("high"),
  notes: z.string().optional(),
});
export type TranslationResponse = z.infer<typeof TranslationResponseSchema>;

/* ── Recommendation response ── */
export const MeetingStateSchema = z.object({
  summary: z.string().default(""),
  answered_topics: z.array(z.string()).default([]),
  partially_answered_topics: z.array(z.string()).default([]),
  unanswered_topics: z.array(z.string()).default([]),
  risks: z.array(z.string()).default([]),
  important_facts: z.array(z.string()).default([]),
  next_focus: z.string().default(""),
});
export type MeetingState = z.infer<typeof MeetingStateSchema>;

export const RecommendedQuestionSchema = z.object({
  id: z.string(),
  question_ko: z.string(),
  question_es: z.string(),
  reason: z.string().default(""),
  related_keywords: z.array(z.string()).default([]),
  priority: z.enum(["high", "medium", "low"]).default("medium"),
  evidence: z.string().default(""),
  already_asked: z.boolean().default(false),
});
export type RecommendedQuestion = z.infer<typeof RecommendedQuestionSchema>;

export const RecommendationResponseSchema = z.object({
  meeting_state: MeetingStateSchema,
  recommended_questions: z.array(RecommendedQuestionSchema),
});
export type RecommendationResponse = z.infer<typeof RecommendationResponseSchema>;

export const EMPTY_RECOMMENDATION: RecommendationResponse = {
  meeting_state: {
    summary: "현재 대화만으로는 확인되지 않았습니다.",
    answered_topics: [],
    partially_answered_topics: [],
    unanswered_topics: [],
    risks: [],
    important_facts: [],
    next_focus: "",
  },
  recommended_questions: [],
};

/* ── Meeting summary ── */
export const ActionItemSchema = z.object({
  action: z.string(),
  owner: z.string().default("미정"),
  due: z.string().default("미정"),
});

export const MeetingSummarySchema = z.object({
  overview: z.string().default(""),
  key_discussions: z.array(z.string()).default([]),
  counterpart_key_info: z.array(z.string()).default([]),
  agreed: z.array(z.string()).default([]),
  not_agreed: z.array(z.string()).default([]),
  unconfirmed: z.array(z.string()).default([]),
  risks: z.array(z.string()).default([]),
  next_meeting_questions: z.array(z.string()).default([]),
  our_actions: z.array(ActionItemSchema).default([]),
  counterpart_actions: z.array(ActionItemSchema).default([]),
  followup_email_ko: z.string().default(""),
  followup_email_es: z.string().default(""),
});
export type MeetingSummary = z.infer<typeof MeetingSummarySchema>;

/* ── Robust JSON extraction / validation ── */
export function extractJson(raw: string): unknown | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
}

export function safeParseRecommendation(raw: string): RecommendationResponse {
  const obj = extractJson(raw);
  if (obj) {
    const parsed = RecommendationResponseSchema.safeParse(obj);
    if (parsed.success) {
      return {
        ...parsed.data,
        recommended_questions: parsed.data.recommended_questions.slice(0, 3),
      };
    }
  }
  return EMPTY_RECOMMENDATION;
}

export function safeParseTranslation(raw: string, fallbackText: string): TranslationResponse {
  const obj = extractJson(raw);
  if (obj) {
    const parsed = TranslationResponseSchema.safeParse(obj);
    if (parsed.success) return parsed.data;
  }
  // Model may have returned plain text — treat as low-confidence translation.
  const text = raw.trim();
  if (text && !text.startsWith("{")) {
    return { translation: text, confidence: "low", notes: "JSON 형식이 아닌 응답을 수신했습니다." };
  }
  return { translation: fallbackText, confidence: "low", notes: "번역 실패 — 원문을 표시합니다." };
}

export function safeParseSummary(raw: string): MeetingSummary {
  const obj = extractJson(raw);
  if (obj) {
    const parsed = MeetingSummarySchema.safeParse(obj);
    if (parsed.success) return parsed.data;
  }
  return MeetingSummarySchema.parse({
    overview: "요약 생성에 실패했습니다. 현재 대화만으로는 확인되지 않았습니다.",
  });
}
