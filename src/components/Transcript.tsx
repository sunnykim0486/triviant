"use client";

import { useEffect, useRef } from "react";
import type { MeetingConfig, TranscriptEntry } from "@/lib/schemas";
import { LANGUAGES } from "@/lib/schemas";

export default function Transcript({ entries, config }: { entries: TranscriptEntry[]; config: MeetingConfig }) {
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries.length]);

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto pr-1" role="log" aria-label="실시간 대화 기록">
      {entries.length === 0 && (
        <p className="mt-10 text-center text-sm text-slate-400">
          아직 발언이 없습니다. 아래 입력창 또는 마이크로 발언을 추가하세요.
        </p>
      )}
      {entries.map((e) => {
        const isUs = e.speaker === "us";
        return (
          <div key={e.id} className={`max-w-[92%] rounded-xl border p-3 ${isUs ? "self-end border-indigo-200 bg-indigo-50" : "self-start border-slate-200 bg-white"}`}>
            <div className="mb-1 flex items-center gap-2 text-[11px] text-slate-500">
              <span className={`font-bold ${isUs ? "text-indigo-700" : "text-slate-700"}`}>
                {isUs ? config.ourCompany || "우리측" : config.counterpartCompany || "상대측"}
              </span>
              <span>{new Date(e.timestamp).toLocaleTimeString("ko-KR")}</span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5">{LANGUAGES[e.lang].label}</span>
              {e.translationStatus === "pending" && <span className="text-amber-600">번역 중…</span>}
              {e.translationStatus === "error" && <span className="text-red-600">번역 실패</span>}
              {(e.translationStatus === "low_confidence" || e.confidence === "low") && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-700">확인 필요</span>
              )}
              {e.fromRecommendation && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-700">추천 질문 사용</span>}
            </div>
            <p className="text-sm leading-relaxed">{e.originalText}</p>
            {e.translatedText && (
              <p className="mt-1.5 border-t border-slate-200/70 pt-1.5 text-sm leading-relaxed text-slate-600">{e.translatedText}</p>
            )}
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
