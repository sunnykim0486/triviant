"use client";

import { create } from "zustand";
import type {
  MeetingConfig,
  MeetingSummary,
  RecommendationResponse,
  SecurityWarning,
  TranscriptEntry,
} from "./schemas";
import { EMPTY_RECOMMENDATION } from "./schemas";
import { deleteAllMeetingData, loadSession, saveSession } from "./storage";

interface MeetingStore {
  config: MeetingConfig | null;
  entries: TranscriptEntry[];
  recommendation: RecommendationResponse;
  warnings: SecurityWarning[];
  askedQuestions: string[];
  excludedQuestionIds: string[];
  summary: MeetingSummary | null;
  hydrated: boolean;

  hydrate: () => void;
  setConfig: (c: MeetingConfig) => void;
  addEntry: (e: TranscriptEntry) => void;
  updateEntry: (id: string, patch: Partial<TranscriptEntry>) => void;
  setRecommendation: (r: RecommendationResponse) => void;
  addWarnings: (w: SecurityWarning[]) => void;
  dismissWarning: (id: string) => void;
  markAsked: (question: string) => void;
  excludeQuestion: (id: string) => void;
  setSummary: (s: MeetingSummary | null) => void;
  deleteAll: () => void;
}

function persist(get: () => MeetingStore): void {
  const s = get();
  if (!s.config) return;
  saveSession({
    config: s.config,
    entries: s.entries,
    recommendation: s.recommendation,
    warnings: s.warnings,
    askedQuestions: s.askedQuestions,
    excludedQuestionIds: s.excludedQuestionIds,
    summary: s.summary,
  });
}

export const useMeetingStore = create<MeetingStore>((set, get) => ({
  config: null,
  entries: [],
  recommendation: EMPTY_RECOMMENDATION,
  warnings: [],
  askedQuestions: [],
  excludedQuestionIds: [],
  summary: null,
  hydrated: false,

  hydrate: () => {
    if (get().hydrated) return;
    const s = loadSession();
    if (s) {
      set({
        config: s.config,
        entries: s.entries,
        recommendation: s.recommendation ?? EMPTY_RECOMMENDATION,
        warnings: s.warnings,
        askedQuestions: s.askedQuestions,
        excludedQuestionIds: s.excludedQuestionIds,
        summary: s.summary,
        hydrated: true,
      });
    } else {
      set({ hydrated: true });
    }
  },

  setConfig: (c) => {
    set({ config: c, entries: [], recommendation: EMPTY_RECOMMENDATION, warnings: [], askedQuestions: [], excludedQuestionIds: [], summary: null });
    persist(get);
  },
  addEntry: (e) => {
    set({ entries: [...get().entries, e] });
    persist(get);
  },
  updateEntry: (id, patch) => {
    set({ entries: get().entries.map((x) => (x.id === id ? { ...x, ...patch } : x)) });
    persist(get);
  },
  setRecommendation: (r) => {
    set({ recommendation: r });
    persist(get);
  },
  addWarnings: (w) => {
    if (w.length === 0) return;
    set({ warnings: [...w, ...get().warnings].slice(0, 30) });
    persist(get);
  },
  dismissWarning: (id) => {
    set({ warnings: get().warnings.filter((w) => w.id !== id) });
    persist(get);
  },
  markAsked: (q) => {
    set({ askedQuestions: [...get().askedQuestions, q] });
    persist(get);
  },
  excludeQuestion: (id) => {
    set({ excludedQuestionIds: [...get().excludedQuestionIds, id] });
    persist(get);
  },
  setSummary: (s) => {
    set({ summary: s });
    persist(get);
  },
  deleteAll: () => {
    deleteAllMeetingData();
    set({
      config: null,
      entries: [],
      recommendation: EMPTY_RECOMMENDATION,
      warnings: [],
      askedQuestions: [],
      excludedQuestionIds: [],
      summary: null,
    });
  },
}));
