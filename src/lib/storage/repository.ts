import type { MeetingSession } from "./index";

/**
 * Async persistence abstraction for cloud/DB backends.
 * localStorage remains the default; a cloud repository is strictly opt-in
 * and is never offered for confidential meetings.
 */
export interface KeyValueTable {
  upsert(id: string, data: unknown): Promise<void>;
  get(id: string): Promise<unknown | null>;
  remove(id: string): Promise<void>;
  list(): Promise<{ id: string; updatedAt: string }[]>;
}

export interface SessionRepository {
  save(session: MeetingSession): Promise<void>;
  load(id: string): Promise<MeetingSession | null>;
  delete(id: string): Promise<void>;
  list(): Promise<{ id: string; updatedAt: string }[]>;
}

export class TableSessionRepository implements SessionRepository {
  constructor(private table: KeyValueTable) {}

  async save(session: MeetingSession): Promise<void> {
    if (session.config.securityLevel === "confidential") {
      throw new Error("대외비 미팅은 클라우드에 저장할 수 없습니다.");
    }
    await this.table.upsert(session.config.id, session);
  }

  async load(id: string): Promise<MeetingSession | null> {
    const data = await this.table.get(id);
    return (data as MeetingSession) ?? null;
  }

  async delete(id: string): Promise<void> {
    await this.table.remove(id);
  }

  async list(): Promise<{ id: string; updatedAt: string }[]> {
    return this.table.list();
  }
}

/** In-memory table — used in unit tests and as a reference implementation. */
export class InMemoryTable implements KeyValueTable {
  private map = new Map<string, { data: unknown; updatedAt: string }>();

  async upsert(id: string, data: unknown): Promise<void> {
    this.map.set(id, { data, updatedAt: new Date().toISOString() });
  }
  async get(id: string): Promise<unknown | null> {
    return this.map.get(id)?.data ?? null;
  }
  async remove(id: string): Promise<void> {
    this.map.delete(id);
  }
  async list(): Promise<{ id: string; updatedAt: string }[]> {
    return [...this.map.entries()].map(([id, v]) => ({ id, updatedAt: v.updatedAt }));
  }
}
