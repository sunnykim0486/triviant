"use client";

import type { SecurityWarning } from "@/lib/schemas";
import { WARNING_TYPE_LABELS } from "@/lib/schemas";

interface Props {
  warnings: SecurityWarning[];
  onDismiss: (id: string) => void;
}

export default function WarningsPanel({ warnings, onDismiss }: Props) {
  return (
    <section aria-label="보안·협상 경고" aria-live="polite" className="rounded-xl border border-red-200 bg-red-50/60 p-4">
      <h2 className="mb-2 text-sm font-bold text-red-700">보안·협상 경고</h2>
      {warnings.length === 0 && <p className="text-xs text-slate-400">현재 감지된 경고가 없습니다.</p>}
      <div className="space-y-2">
        {warnings.slice(0, 5).map((w) => (
          <div key={w.id} className="rounded-lg border border-red-200 bg-white p-2.5">
            <div className="flex items-start justify-between gap-2">
              <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">{WARNING_TYPE_LABELS[w.type]}</span>
              <button type="button" aria-label="경고 닫기" onClick={() => onDismiss(w.id)} className="text-xs text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <p className="mt-1 text-xs leading-snug text-slate-700">{w.message}</p>
            <p className="mt-1 truncate text-[11px] text-slate-400">발언: “{w.relatedText}”</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[10px] leading-snug text-slate-400">
        ※ 이 경고는 규칙 기반 참고 정보이며 법적·보안적 판정이 아닙니다. 최종 판단은 담당자가 수행합니다.
      </p>
    </section>
  );
}
