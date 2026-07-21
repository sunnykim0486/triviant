import { describe, expect, it } from "vitest";
import { MockProvider } from "../ai/mock";
import { RecommendationResponseSchema, MeetingSummarySchema } from "../schemas";
import { SAMPLE_MEETING, MOCK_SCRIPT } from "../sample-data";

const provider = new MockProvider();

describe("MockProvider", () => {
  it("translates known sample lines via dictionary", async () => {
    const r = await provider.translate({
      text: MOCK_SCRIPT[1].text,
      sourceLang: "es",
      targetLang: "ko",
      config: SAMPLE_MEETING,
    });
    expect(r.confidence).toBe("high");
    expect(r.translation).toContain("8월");
  });

  it("returns schema-valid recommendations, max 3", async () => {
    const r = await provider.recommend({
      config: SAMPLE_MEETING,
      transcript: MOCK_SCRIPT.map((l) => ({ speaker: l.speaker, text: l.text })),
      askedQuestions: [],
    });
    expect(RecommendationResponseSchema.safeParse(r).success).toBe(true);
    expect(r.recommended_questions.length).toBeLessThanOrEqual(3);
    expect(r.meeting_state.answered_topics).toContain("예상 연간 구매량");
  });

  it("does not re-recommend already asked questions", async () => {
    const r = await provider.recommend({
      config: SAMPLE_MEETING,
      transcript: [],
      askedQuestions: ["독점권 관련 질문", "MOQ 확인"],
    });
    for (const q of r.recommended_questions) {
      expect(q.already_asked).toBe(false);
    }
    expect(r.recommended_questions.some((q) => q.related_keywords.includes("MOQ"))).toBe(false);
  });

  it("produces a schema-valid summary that marks unconfirmed items", async () => {
    const s = await provider.summarize({
      config: SAMPLE_MEETING,
      transcript: MOCK_SCRIPT.map((l) => ({ speaker: l.speaker, text: l.text })),
    });
    expect(MeetingSummarySchema.safeParse(s).success).toBe(true);
    expect(s.unconfirmed.join(" ")).toContain("확인되지 않았습니다");
  });
});
