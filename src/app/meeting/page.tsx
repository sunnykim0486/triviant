"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { RecommendedQuestion, Speaker, TranscriptEntry } from "@/lib/schemas";
import { RecommendationResponseSchema, SECURITY_LEVEL_LABELS, TranslationResponseSchema } from "@/lib/schemas";
import { detectWarnings } from "@/lib/security";
import { useMeetingStore } from "@/lib/store";
import Transcript from "@/components/Transcript";
import QuestionCards from "@/components/QuestionCards";
import StatusPanel from "@/components/StatusPanel";
import WarningsPanel from "@/components/WarningsPanel";
import FocusQuestion from "@/components/FocusQuestion";
import InputBar from "@/components/InputBar";

let idSeq = 0;
const newId = () => `e-${Date.now()}-${++idSeq}`;

export default function MeetingPage() {
  const router = useRouter();
  const store = useMeetingStore();
  const [recLoading, setRecLoading] = useState(false);
  const [focusQ, setFocusQ] = useState<RecommendedQuestion | null>(null);

  useEffect(() => store.hydrate(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const config = store.config;

  const refreshRecommendations = useCallback(async () => {
    const s = useMeetingStore.getState();
    if (!s.config) return;
    setRecLoading(true);
    try {
      const res = await fetch("/api/ai/recommend", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          config: s.config,
          transcript: s.entries.map((e) => ({
            speaker: e.speaker,
            text: e.originalText,
            translated: e.translatedText || undefined,
          })),
          askedQuestions: s.askedQuestions,
        }),
      });
      const data = await res.json();
      const parsed = RecommendationResponseSchema.safeParse(data);
      if (parsed.success) s.setRecommendation(parsed.data);
    } finally {
      setRecLoading(false);
    }
  }, []);

  const handleUtterance = useCallback(
    async (text: string, speaker: Speaker) => {
      const s = useMeetingStore.getState();
      if (!s.config) return;
      const cfg = s.config;
      const lang = speaker === "us" ? cfg.sourceLang : cfg.targetLang;
      const target = speaker === "us" ? cfg.targetLang : cfg.sourceLang;
      const entry: TranscriptEntry = {
        id: newId(),
        speaker,
        timestamp: Date.now(),
        lang,
        originalText: text,
        translatedText: "",
        translationStatus: "pending",
      };
      s.addEntry(entry);
      s.addWarnings(detectWarnings(text, cfg));

      try {
        const res = await fetch("/api/ai/translate", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text, sourceLang: lang, targetLang: target, config: cfg }),
        });
        const data = await res.json();
        const parsed = TranslationResponseSchema.safeParse(data);
        if (parsed.success) {
          useMeetingStore.getState().updateEntry(entry.id, {
            translatedText: parsed.data.translation,
            translationStatus: parsed.data.confidence === "low" ? "low_confidence" : "done",
            confidence: parsed.data.confidence,
          });
          if (speaker === "counterpart") {
            useMeetingStore.getState().addWarnings(detectWarnings(parsed.data.translation, cfg));
          }
        } else {
          useMeetingStore.getState().updateEntry(entry.id, { translationStatus: "error" });
        }
      } catch {
        useMeetingStore.getState().updateEntry(entry.id, { translationStatus: "error" });
      }
      void refreshRecommendations();
    },
    [refreshRecommendations]
  );

  const handleAskSelected = useCallback(
    (q: RecommendedQuestion) => {
      const s = useMeetingStore.getState();
      if (!s.config) return;
      s.markAsked(q.question_ko);
      s.addEntry({
        id: newId(),
        speaker: "us",
        timestamp: Date.now(),
        lang: s.config.sourceLang,
        originalText: q.question_ko,
        translatedText: q.question_es,
        translationStatus: "done",
        confidence: "high",
        fromRecommendation: true,
      });
      setFocusQ(null);
      void refreshRecommendations();
    },
    [refreshRecommendations]
  );

  if (!store.hydrated) return <p className="text-sm text-slate-400">불러오는 중…</p>;
  if (!config) {
    return (
      <div className="mx-auto max-w-md text-center">
        <p className="mb-4 text-sm text-slate-500">진행 중인 미팅이 없습니다. 먼저 미팅을 준비해 주세요.</p>
        <Link href="/" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white">미팅 준비로 이동</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold">{config.title}</h1>
          <p className="text-xs text-slate-500">
            {config.ourCompany} ↔ {config.counterpartCompany} · {config.meetingType}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${config.securityLevel === "confidential" ? "bg-red-100 text-red-700" : config.securityLevel === "internal" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>
            {SECURITY_LEVEL_LABELS[config.securityLevel]}
          </span>
          <button
            type="button"
            onClick={() => router.push("/summary")}
            className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-bold text-white hover:bg-slate-700"
          >
            미팅 종료 → 회의록 생성
          </button>
        </div>
      </div>

      {/* Data transmission transparency */}
      <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-500">
        {config.externalAiEnabled
          ? `🔐 외부 AI API 전송 범위: 발언 텍스트 + 미팅 설정(제목·목적·키워드·확인사항). 음성 원본은 저장·전송되지 않습니다.${config.maskingEnabled ? " 민감정보 마스킹 적용 중." : ""} 기록은 브라우저 로컬에만 저장됩니다.`
          : "🔐 외부 AI API 비활성화 — 모든 분석이 로컬 Mock 모드로 실행되며 데이터가 외부로 전송되지 않습니다."}
      </p>

      {/* Main grid */}
      <div className="grid gap-4 lg:grid-cols-5">
        {/* Left: transcript + input */}
        <div className="flex min-h-[60vh] flex-col gap-3 lg:col-span-3">
          <div className="max-h-[62vh] min-h-[40vh] flex-1 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/60 p-3">
            <Transcript entries={store.entries} config={config} />
          </div>
          <InputBar config={config} disabled={false} onUtterance={handleUtterance} />
        </div>

        {/* Right: questions / status / warnings */}
        <div className="space-y-4 lg:col-span-2">
          <QuestionCards
            questions={store.recommendation.recommended_questions}
            excludedIds={store.excludedQuestionIds}
            askedQuestions={store.askedQuestions}
            loading={recLoading}
            onSelect={(q) => setFocusQ(q)}
            onExclude={(id) => store.excludeQuestion(id)}
          />
          <StatusPanel state={store.recommendation.meeting_state} />
          <WarningsPanel warnings={store.warnings} onDismiss={(id) => store.dismissWarning(id)} />
        </div>
      </div>

      {focusQ && (
        <FocusQuestion
          question={focusQ}
          config={config}
          onAsk={handleAskSelected}
          onSwap={() => setFocusQ(null)}
          onClose={() => setFocusQ(null)}
        />
      )}
    </div>
  );
}
