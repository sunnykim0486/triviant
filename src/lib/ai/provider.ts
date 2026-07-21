import type {
  Language,
  MeetingConfig,
  MeetingSummary,
  RecommendationResponse,
  TranslationResponse,
} from "../schemas";
import type { TranscriptLine } from "../prompts";

export interface TranslateInput {
  text: string;
  sourceLang: Language;
  targetLang: Language;
  config: MeetingConfig;
}

export interface RecommendInput {
  config: MeetingConfig;
  transcript: TranscriptLine[];
  askedQuestions: string[];
}

export interface SummaryInput {
  config: MeetingConfig;
  transcript: TranscriptLine[];
}

/**
 * AI provider abstraction. Swap implementations (Anthropic, OpenAI, on-prem…)
 * without touching UI or API routes.
 */
export interface AIProvider {
  readonly name: string;
  translate(input: TranslateInput): Promise<TranslationResponse>;
  recommend(input: RecommendInput): Promise<RecommendationResponse>;
  summarize(input: SummaryInput): Promise<MeetingSummary>;
}
