"use client";

import type { MeetingState } from "@/lib/schemas";

function Row({ title, items, tone }: { title: string; items: string[]; tone: string }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className={`text-[11px] font-bold ${tone}`}>{title}</h3>
      <ul className="mt-0.5 space-y-0.5">
        {items.map((i) => (
          <li key={i} className="text-xs leading-snug text-slate-600">· {i}</li>
        ))}
      </ul>
    </div>
  );
}

export default function StatusPanel({ state }: { state: MeetingState }) {
  return (
    <section aria-label="미팅 진행 현황" className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="mb-2 text-sm font-bold text-slate-700">미팅 진행 현황</h2>
      {state.summary && <p className="mb-3 rounded-lg bg-slate-50 p-2 text-xs leading-relaxed text-slate-600">{state.summary}</p>}
      <div className="space-y-2.5">
        <Row title="✅ 확인 완료" items={state.answered_topics} tone="text-emerald-700" />
        <Row title="🟡 일부 확인" items={state.partially_answered_topics} tone="text-amber-700" />
        <Row title="⬜ 미확인" items={state.unanswered_topics} tone="text-slate-500" />
        <Row title="⚠️ 핵심 리스크" items={state.risks} tone="text-red-700" />
        <Row title="📌 최근 발견된 중요 정보" items={state.important_facts} tone="text-indigo-700" />
      </div>
      {state.next_focus && (
        <p className="mt-3 rounded-lg bg-indigo-50 p-2 text-xs font-medium text-indigo-700">다음 우선 확인 주제: {state.next_focus}</p>
      )}
    </section>
  );
}
