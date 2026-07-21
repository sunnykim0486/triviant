import { describe, expect, it } from "vitest";
import { detectWarnings } from "../security";
import { SAMPLE_MEETING } from "../sample-data";

describe("detectWarnings", () => {
  it("flags user-defined forbidden topics with a non-definitive message", () => {
    const w = detectWarnings("상세 제조공정에 대해 알려드릴게요", SAMPLE_MEETING);
    const forbidden = w.find((x) => x.type === "forbidden_topic");
    expect(forbidden).toBeDefined();
    expect(forbidden!.message).toContain("가능성");
    expect(forbidden!.message).toContain("권장");
  });

  it("flags price talk", () => {
    const w = detectWarnings("확정 단가를 지금 알려드리겠습니다", SAMPLE_MEETING);
    expect(w.some((x) => x.type === "price_approval")).toBe(true);
  });

  it("flags export-control related utterances (Spanish included)", () => {
    const w = detectWarnings("¿Quién es el usuario final del material?", SAMPLE_MEETING);
    expect(w.some((x) => x.type === "export_control")).toBe(true);
  });

  it("flags CEO-approval-required items", () => {
    const w = detectWarnings("독점권 부여를 바로 약속드리죠", SAMPLE_MEETING);
    expect(w.some((x) => x.type === "security_review")).toBe(true);
  });

  it("returns no warnings for neutral talk", () => {
    const w = detectWarnings("오늘 날씨가 좋네요", SAMPLE_MEETING);
    expect(w).toHaveLength(0);
  });
});
