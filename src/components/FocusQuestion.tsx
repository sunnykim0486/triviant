"use client";

import type { MeetingConfig, RecommendedQuestion } from "@/lib/schemas";
import { speak } from "@/lib/speech";

interface Props {
  question: RecommendedQuestion;
  config: MeetingConfig;
  onAsk: (q: RecommendedQuestion) => void;
  onSwap: () => void;
  onClose: () => void;
}

/** Full-screen display of the selected question (show it to the room / read it aloud). */
export default function FocusQuestion({ question, config, onAsk, onSwap, onClose }: Props) {
  return (
    <div role="dialog" aria-modal="true" aria-label="선택한 질문 표시" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4">
      <div className="w-full max-w-3xl rounded-2xl bg-white p-6 sm:p-10">
        <p className="mb-2 text-center text-xs font-bold tracking-widest text-indigo-500">선택한 질문</p>
        <p className="text-center text-2xl font-bold leading-snug sm:text-3xl">{question.question_ko}</p>
        <p className="mt-4 text-center text-xl leading-snug text-indigo-700 sm:text-2xl">{question.question_es}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => speak(question.question_es, config.targetLang)}
            className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700"
          >
            🔊 {config.targetLang === "es" ? "스페인어" : "상대 언어"}로 읽기
          </button>
          <button
            type="button"
            onClick={() => onAsk(question)}
            className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700"
          >
            ✓ 질문함 — 대화 기록에 추가
          </button>
          <button type="button" onClick={onSwap} className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
            다른 질문 보기
          </button>
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
