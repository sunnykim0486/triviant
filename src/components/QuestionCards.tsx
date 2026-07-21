"use client";

import type { RecommendedQuestion } from "@/lib/schemas";

const PRIORITY: Record<string, { label: string; cls: string }> = {
  high: { label: "높음", cls: "bg-red-100 text-red-700" },
  medium: { label: "중간", cls: "bg-amber-100 text-amber-700" },
  low: { label: "낮음", cls: "bg-slate-100 text-slate-600" },
};

interface Props {
  questions: RecommendedQuestion[];
  excludedIds: string[];
  askedQuestions: string[];
  loading: boolean;
  onSelect: (q: RecommendedQuestion) => void;
  onExclude: (id: string) => void;
}

export default function QuestionCards({ questions, excludedIds, askedQuestions, loading, onSelect, onExclude }: Props) {
  const visible = questions.filter((q) => !excludedIds.includes(q.id));
  return (
    <section aria-label="실시간 추천 질문" className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-700">실시간 추천 질문</h2>
        {loading && <span className="text-xs text-indigo-600">분석 중…</span>}
      </div>
      {visible.length === 0 && !loading && (
        <p className="text-xs text-slate-400">발언이 추가되면 회의 맥락을 분석하여 질문을 추천합니다.</p>
      )}
      <div className="space-y-3">
        {visible.map((q) => {
          const asked = q.already_asked || askedQuestions.includes(q.question_ko);
          return (
            <div key={q.id} className={`rounded-lg border p-3 ${asked ? "border-slate-200 bg-slate-50 opacity-70" : "border-indigo-200 bg-indigo-50/50"}`}>
              <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${PRIORITY[q.priority].cls}`}>중요도 {PRIORITY[q.priority].label}</span>
                {q.related_keywords.map((k) => (
                  <span key={k} className="rounded bg-white px-1.5 py-0.5 text-[10px] text-slate-500 ring-1 ring-slate-200">{k}</span>
                ))}
                {asked && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">질문함</span>}
              </div>
              <p className="text-sm font-medium leading-snug">{q.question_ko}</p>
              <p className="mt-1 text-sm leading-snug text-slate-600">{q.question_es}</p>
              <p className="mt-1.5 text-[11px] text-slate-500">💡 {q.reason}</p>
              {q.evidence && <p className="mt-0.5 text-[11px] text-slate-400">근거: {q.evidence}</p>}
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => onSelect(q)}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  이 질문 선택
                </button>
                <button
                  type="button"
                  onClick={() => onExclude(q.id)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                >
                  제외
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
