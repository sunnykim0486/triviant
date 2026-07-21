import { describe, expect, it } from "vitest";
import { InMemoryTable, TableSessionRepository } from "../storage/repository";
import type { MeetingSession } from "../storage";
import { SAMPLE_MEETING } from "../sample-data";
import { EMPTY_RECOMMENDATION } from "../schemas";

function makeSession(overrides: Partial<MeetingSession["config"]> = {}): MeetingSession {
  return {
    config: { ...SAMPLE_MEETING, ...overrides },
    entries: [],
    recommendation: EMPTY_RECOMMENDATION,
    warnings: [],
    askedQuestions: [],
    excludedQuestionIds: [],
    summary: null,
  };
}

describe("TableSessionRepository", () => {
  it("saves, loads, lists and deletes sessions", async () => {
    const repo = new TableSessionRepository(new InMemoryTable());
    const session = makeSession({ id: "m1" });
    await repo.save(session);
    const loaded = await repo.load("m1");
    expect(loaded?.config.title).toBe(SAMPLE_MEETING.title);
    expect(await repo.list()).toHaveLength(1);
    await repo.delete("m1");
    expect(await repo.load("m1")).toBeNull();
  });

  it("refuses to upload confidential meetings", async () => {
    const repo = new TableSessionRepository(new InMemoryTable());
    await expect(repo.save(makeSession({ id: "m2", securityLevel: "confidential" }))).rejects.toThrow(
      "대외비"
    );
    expect(await repo.list()).toHaveLength(0);
  });
});
