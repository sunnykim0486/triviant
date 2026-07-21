import type { MeetingConfig, MeetingSummary, RecommendationResponse, SecurityWarning, TranscriptEntry } from "../schemas";

/**
 * Storage abstraction. MVP ships with localStorage (browser) and an in-memory
 * fallback; replace with a Supabase/PostgreSQL adapter later without touching
 * callers.
 */
export interface StorageAdapter {
  get<T>(key: string): T | null;
  set<T>(key: string, value: T): void;
  remove(key: string): void;
  keys(): string[];
}

const PREFIX = "trivian:";

export class MemoryStorage implements StorageAdapter {
  private map = new Map<string, string>();
  get<T>(key: string): T | null {
    const v = this.map.get(PREFIX + key);
    return v ? (JSON.parse(v) as T) : null;
  }
  set<T>(key: string, value: T): void {
    this.map.set(PREFIX + key, JSON.stringify(value));
  }
  remove(key: string): void {
    this.map.delete(PREFIX + key);
  }
  keys(): string[] {
    return [...this.map.keys()].map((k) => k.slice(PREFIX.length));
  }
}

export class BrowserLocalStorage implements StorageAdapter {
  get<T>(key: string): T | null {
    try {
      const v = window.localStorage.getItem(PREFIX + key);
      return v ? (JSON.parse(v) as T) : null;
    } catch {
      return null;
    }
  }
  set<T>(key: string, value: T): void {
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* quota errors are non-fatal for the MVP */
    }
  }
  remove(key: string): void {
    window.localStorage.removeItem(PREFIX + key);
  }
  keys(): string[] {
    const out: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k?.startsWith(PREFIX)) out.push(k.slice(PREFIX.length));
    }
    return out;
  }
}

let singleton: StorageAdapter | null = null;
export function getStorage(): StorageAdapter {
  if (!singleton) {
    singleton = typeof window !== "undefined" ? new BrowserLocalStorage() : new MemoryStorage();
  }
  return singleton;
}

/* ── Meeting repository ── */
export interface MeetingSession {
  config: MeetingConfig;
  entries: TranscriptEntry[];
  recommendation: RecommendationResponse | null;
  warnings: SecurityWarning[];
  askedQuestions: string[];
  excludedQuestionIds: string[];
  summary: MeetingSummary | null;
}

const SESSION_KEY = "session:current";

export function saveSession(s: MeetingSession, storage: StorageAdapter = getStorage()): void {
  storage.set(SESSION_KEY, s);
}

export function loadSession(storage: StorageAdapter = getStorage()): MeetingSession | null {
  return storage.get<MeetingSession>(SESSION_KEY);
}

/** Immediate, complete wipe — for the "회의 종료 시 기록 즉시 삭제" security requirement. */
export function deleteAllMeetingData(storage: StorageAdapter = getStorage()): void {
  for (const k of storage.keys()) storage.remove(k);
}

export function storageStatus(storage: StorageAdapter = getStorage()): { stored: boolean; keys: string[] } {
  const keys = storage.keys();
  return { stored: keys.length > 0, keys };
}
