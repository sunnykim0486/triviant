import { describe, expect, it } from "vitest";
import {
  safeParseRecommendation,
  safeParseSummary,
  safeParseTranslation,
  EMPTY_RECOMMENDATION,
} from "../schemas";

const validRec = JSON.stringify({
  meeting_state: {
    summary: "요약",
    answered_topics: ["연간 구매량"],
    partially_answered_topics: [],
    unanswered_topics: ["가격"],
    risks: [],
    important_facts: [],
    next_focus: "가격",
  },
  recommended_questions: [1, 2, 3, 4].map((i) => ({
    id: `q${i}`,
    question_ko: `질문${i}`,
    question_es: `Pregunta ${i}`,
    reason: "이유",
    related_keywords: ["MOQ"],
    priority: "high",
    evidence: "근거",
    already_asked: false,
  })),
});

describe("safeParseRecommendation", () => {
  it("parses valid JSON and caps questions at 3", () => {
    const r = safeParseRecommendation(validRec);
    expect(r.recommended_questions).toHaveLength(3);
    expect(r.meeting_state.answered_topics).toContain("연간 구매량");
  });

  it("extracts JSON embedded in surrounding text", () => {
    const r = safeParseRecommendation(`다음은 결과입니다:\n${validRec}\n감사합니다.`);
    expect(r.recommended_questions.length).toBeGreaterThan(0);
  });

  it("falls back to a safe empty result on garbage", () => {
    const r = safeParseRecommendation("완전히 잘못된 응답 {{{");
    expect(r).toEqual(EMPTY_RECOMMENDATION);
    expect(r.recommended_questions).toHaveLength(0);
  });
});

describe("safeParseTranslation", () => {
  it("parses valid translation JSON", () => {
    const r = safeParseTranslation(JSON.stringify({ translation: "Hola", confidence: "high" }), "원문");
    expect(r.translation).toBe("Hola");
    expect(r.confidence).toBe("high");
  });

  it("treats plain text as low-confidence translation", () => {
    const r = safeParseTranslation("Hola, buenos días", "원문");
    expect(r.translation).toBe("Hola, buenos días");
    expect(r.confidence).toBe("low");
  });

  it("returns original text when nothing usable is returned", () => {
    const r = safeParseTranslation("", "원문입니다");
    expect(r.translation).toBe("원문입니다");
    expect(r.confidence).toBe("low");
  });
});

describe("safeParseSummary", () => {
  it("falls back safely on invalid input", () => {
    const r = safeParseSummary("not json");
    expect(r.overview).toContain("확인되지 않았습니다");
    expect(r.our_actions).toEqual([]);
  });
});
