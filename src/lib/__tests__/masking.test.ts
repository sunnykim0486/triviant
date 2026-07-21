import { describe, expect, it } from "vitest";
import { applyMask, buildSensitiveTerms, buildTermMap, maskConfig, maskText, unmaskText } from "../masking";
import { SAMPLE_MEETING } from "../sample-data";

describe("masking", () => {
  it("collects sensitive terms from the config", () => {
    const terms = buildSensitiveTerms(SAMPLE_MEETING);
    expect(terms).toContain("데크카본");
    expect(terms).toContain("상세 제조공정");
  });

  it("mask → unmask round-trips the original text", () => {
    const terms = buildSensitiveTerms(SAMPLE_MEETING);
    const original = "데크카본의 상세 제조공정은 공개할 수 없습니다.";
    const { masked, map } = maskText(original, terms);
    expect(masked).not.toContain("데크카본");
    expect(masked).not.toContain("상세 제조공정");
    expect(unmaskText(masked, map)).toBe(original);
  });

  it("masks case-insensitively", () => {
    const { masked } = maskText("IBERIA ADVANCED MATERIALS S.L. 미팅", ["Iberia Advanced Materials S.L."]);
    expect(masked).toContain("[민감정보");
  });

  it("masks config string fields", () => {
    const termMap = buildTermMap(buildSensitiveTerms(SAMPLE_MEETING));
    const masked = maskConfig(SAMPLE_MEETING, termMap);
    expect(masked.title).not.toContain("데크카본");
    expect(applyMask("데크카본", termMap)).not.toBe("데크카본");
  });

  it("unmasks serialized JSON strings (structured responses)", () => {
    const termMap = buildTermMap(["데크카본"]);
    const json = JSON.stringify({ q: applyMask("데크카본 제품 관련 질문", termMap) });
    const restored = JSON.parse(unmaskText(json, termMap));
    expect(restored.q).toBe("데크카본 제품 관련 질문");
  });
});
