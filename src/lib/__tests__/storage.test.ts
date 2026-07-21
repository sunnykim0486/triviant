import { describe, expect, it } from "vitest";
import { MemoryStorage, deleteAllMeetingData, loadSession, saveSession, storageStatus } from "../storage";
import { SAMPLE_MEETING } from "../sample-data";
import { EMPTY_RECOMMENDATION } from "../schemas";

describe("storage abstraction", () => {
  it("stores and retrieves a session round-trip", () => {
    const s = new MemoryStorage();
    saveSession(
      {
        config: SAMPLE_MEETING,
        entries: [],
        recommendation: EMPTY_RECOMMENDATION,
        warnings: [],
        askedQuestions: ["q1"],
        excludedQuestionIds: [],
        summary: null,
      },
      s
    );
    const loaded = loadSession(s);
    expect(loaded?.config.title).toBe(SAMPLE_MEETING.title);
    expect(loaded?.askedQuestions).toEqual(["q1"]);
  });

  it("deleteAllMeetingData wipes everything and status reflects it", () => {
    const s = new MemoryStorage();
    s.set("a", 1);
    s.set("b", 2);
    expect(storageStatus(s).stored).toBe(true);
    deleteAllMeetingData(s);
    expect(storageStatus(s)).toEqual({ stored: false, keys: [] });
  });
});
