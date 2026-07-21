import {
  safeParseRecommendation,
  safeParseSummary,
  safeParseTranslation,
} from "../schemas";
import type { MeetingSummary, RecommendationResponse, TranslationResponse } from "../schemas";
import {
  recommendationSystemPrompt,
  recommendationUserPrompt,
  summarySystemPrompt,
  summaryUserPrompt,
  translationSystemPrompt,
  translationUserPrompt,
} from "../prompts";
import type { AIProvider, RecommendInput, SummaryInput, TranslateInput } from "./provider";

const API_URL = "https://api.anthropic.com/v1/messages";

async function callClaude(system: string, user: string, maxTokens = 2000): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5";

  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: user }],
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Anthropic API error ${res.status}: ${body.slice(0, 300)}`);
  }
  const data = (await res.json()) as { content?: Array<{ type: string; text?: string }> };
  return (data.content ?? [])
    .filter((b) => b.type === "text")
    .map((b) => b.text ?? "")
    .join("");
}

/** Call once; if JSON parsing fails at the caller level, retry once with a stricter instruction. */
async function callWithRetry(system: string, user: string, maxTokens: number, isValid: (raw: string) => boolean): Promise<string> {
  const first = await callClaude(system, user, maxTokens);
  if (isValid(first)) return first;
  return callClaude(system, `${user}\n\n주의: 반드시 유효한 JSON만 반환하라. JSON 외의 텍스트를 출력하지 마라.`, maxTokens);
}

function looksLikeJson(raw: string): boolean {
  const s = raw.indexOf("{");
  const e = raw.lastIndexOf("}");
  if (s === -1 || e <= s) return false;
  try {
    JSON.parse(raw.slice(s, e + 1));
    return true;
  } catch {
    return false;
  }
}

export class AnthropicProvider implements AIProvider {
  readonly name = "anthropic";

  async translate(input: TranslateInput): Promise<TranslationResponse> {
    try {
      const raw = await callWithRetry(
        translationSystemPrompt(input.sourceLang, input.targetLang),
        translationUserPrompt(input.text, input.config),
        1500,
        looksLikeJson
      );
      return safeParseTranslation(raw, input.text);
    } catch {
      return { translation: input.text, confidence: "low", notes: "번역 API 호출 실패 — 원문을 표시합니다." };
    }
  }

  async recommend(input: RecommendInput): Promise<RecommendationResponse> {
    const raw = await callWithRetry(
      recommendationSystemPrompt(input.config),
      recommendationUserPrompt(input.transcript, input.askedQuestions, input.config),
      3000,
      looksLikeJson
    );
    return safeParseRecommendation(raw);
  }

  async summarize(input: SummaryInput): Promise<MeetingSummary> {
    const raw = await callWithRetry(
      summarySystemPrompt(input.config),
      summaryUserPrompt(input.transcript, input.config),
      4000,
      looksLikeJson
    );
    return safeParseSummary(raw);
  }
}
