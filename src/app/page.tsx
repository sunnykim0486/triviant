"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LANGUAGES, MeetingConfigSchema, SECURITY_LEVEL_LABELS } from "@/lib/schemas";
import type { Language, MeetingConfig, SecurityLevel } from "@/lib/schemas";
import { SAMPLE_MEETING } from "@/lib/sample-data";
import { useMeetingStore } from "@/lib/store";
import ListEditor from "@/components/ListEditor";

const EMPTY: MeetingConfig = MeetingConfigSchema.parse({ id: "new", title: "새 미팅" });

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      {children}
    </div>
  );
}

const inputCls = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none";

export default function SetupPage() {
  const router = useRouter();
  const setConfig = useMeetingStore((s) => s.setConfig);
  const hydrate = useMeetingStore((s) => s.hydrate);
  const [c, setC] = useState<MeetingConfig>(EMPTY);
  const [error, setError] = useState("");

  useEffect(() => hydrate(), [hydrate]);

  const patch = (p: Partial<MeetingConfig>) => setC((prev) => ({ ...prev, ...p }));

  const start = () => {
    const parsed = MeetingConfigSchema.safeParse({ ...c, id: `m-${Date.now()}` });
    if (!parsed.success) {
      setError("미팅 제목을 입력해 주세요.");
      return;
    }
    const cfg = parsed.data;
    // Confidential meetings: external AI disabled unless the user explicitly re-enables.
    setConfig(cfg);
    router.push("/meeting");
  };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">미팅 준비</h1>
          <p className="text-sm text-slate-500">미팅 정보를 입력하면 AI가 회의 맥락에 맞는 질문을 추천합니다.</p>
        </div>
        <button
          type="button"
          onClick={() => setC({ ...SAMPLE_MEETING })}
          className="rounded-lg border border-indigo-300 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
        >
          샘플 데이터 불러오기
        </button>
      </div>

      <div className="space-y-6">
        {/* 기본 정보 */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-bold text-slate-500">기본 정보</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="미팅 제목 *">
                <input className={inputCls} value={c.title} onChange={(e) => patch({ title: e.target.value })} />
              </Field>
            </div>
            <Field label="우리 회사명">
              <input className={inputCls} value={c.ourCompany} onChange={(e) => patch({ ourCompany: e.target.value })} />
            </Field>
            <Field label="상대 회사명">
              <input className={inputCls} value={c.counterpartCompany} onChange={(e) => patch({ counterpartCompany: e.target.value })} />
            </Field>
            <Field label="제품 또는 서비스">
              <input className={inputCls} value={c.product} onChange={(e) => patch({ product: e.target.value })} />
            </Field>
            <Field label="미팅 유형">
              <select className={inputCls} value={c.meetingType} onChange={(e) => patch({ meetingType: e.target.value })}>
                <option>영상회의</option>
                <option>현장 미팅</option>
                <option>전화 회의</option>
              </select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="미팅 목적">
                <textarea className={inputCls} rows={2} value={c.purpose} onChange={(e) => patch({ purpose: e.target.value })} />
              </Field>
            </div>
            <Field label="출발 언어 (우리측)">
              <select className={inputCls} value={c.sourceLang} onChange={(e) => patch({ sourceLang: e.target.value as Language })}>
                {Object.entries(LANGUAGES).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </Field>
            <Field label="상대 언어">
              <select className={inputCls} value={c.targetLang} onChange={(e) => patch({ targetLang: e.target.value as Language })}>
                {Object.entries(LANGUAGES).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </Field>
          </div>
        </section>

        {/* 협상 컨텍스트 */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-bold text-slate-500">협상 컨텍스트</h2>
          <div className="space-y-4">
            <ListEditor label="핵심 키워드" items={c.keywords} onChange={(v) => patch({ keywords: v })} placeholder="예: MOQ, 납기, 독점권" />
            <ListEditor label="반드시 확인해야 할 질문" items={c.mustAskQuestions} onChange={(v) => patch({ mustAskQuestions: v })} placeholder="예: 예상 연간 구매량" />
            <ListEditor label="상대 기업에 반드시 확인할 사항" items={c.mustConfirmFromCounterpart} onChange={(v) => patch({ mustConfirmFromCounterpart: v })} placeholder="예: 실제 최종사용자" />
            <Field label="참고할 제품·회사 정보">
              <textarea className={inputCls} rows={2} value={c.referenceInfo} onChange={(e) => patch({ referenceInfo: e.target.value })} />
            </Field>
            <Field label="협상 시 주의사항">
              <textarea className={inputCls} rows={2} value={c.cautions} onChange={(e) => patch({ cautions: e.target.value })} />
            </Field>
            <Field label="협상 중단 또는 보류 조건">
              <textarea className={inputCls} rows={2} value={c.dealBreakConditions} onChange={(e) => patch({ dealBreakConditions: e.target.value })} />
            </Field>
          </div>
        </section>

        {/* 보안 설정 */}
        <section className="rounded-xl border border-amber-200 bg-amber-50/50 p-5">
          <h2 className="mb-4 text-sm font-bold text-amber-700">보안 설정</h2>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="미팅 보안등급">
                <select
                  className={inputCls}
                  value={c.securityLevel}
                  onChange={(e) => {
                    const lvl = e.target.value as SecurityLevel;
                    patch({ securityLevel: lvl, externalAiEnabled: lvl === "confidential" ? false : c.externalAiEnabled });
                  }}
                >
                  {Object.entries(SECURITY_LEVEL_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </Field>
              <Field label="NDA 체결 여부">
                <select className={inputCls} value={c.ndaSigned ? "yes" : "no"} onChange={(e) => patch({ ndaSigned: e.target.value === "yes" })}>
                  <option value="no">미체결</option>
                  <option value="yes">체결 완료</option>
                </select>
              </Field>
            </div>
            <Field label="공개 가능한 정보">
              <textarea className={inputCls} rows={2} value={c.allowedInfo} onChange={(e) => patch({ allowedInfo: e.target.value })} />
            </Field>
            <ListEditor label="공개 금지 정보" items={c.forbiddenInfo} onChange={(v) => patch({ forbiddenInfo: v })} placeholder="예: 상세 제조공정" accent="danger" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="기술자료 제공 가능 범위">
                <textarea className={inputCls} rows={2} value={c.techDataScope} onChange={(e) => patch({ techDataScope: e.target.value })} />
              </Field>
              <Field label="가격 공개 가능 범위">
                <textarea className={inputCls} rows={2} value={c.priceDisclosureScope} onChange={(e) => patch({ priceDisclosureScope: e.target.value })} />
              </Field>
            </div>
            <ListEditor label="대표 승인 없이 답변할 수 없는 항목" items={c.approvalRequiredItems} onChange={(v) => patch({ approvalRequiredItems: v })} placeholder="예: 확정 단가" accent="danger" />
            <div className="flex flex-wrap gap-6 pt-1">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={c.maskingEnabled} onChange={(e) => patch({ maskingEnabled: e.target.checked })} className="h-4 w-4" />
                민감정보 마스킹 (외부 AI 전송 전 회사명·제품명·금지항목 치환)
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={c.externalAiEnabled}
                  onChange={(e) => patch({ externalAiEnabled: e.target.checked })}
                  className="h-4 w-4"
                />
                외부 AI API 사용 {c.securityLevel === "confidential" && "(대외비 미팅 — 기본 비활성화)"}
              </label>
            </div>
            <p className="rounded-lg bg-white p-3 text-xs text-slate-500">
              {c.externalAiEnabled
                ? `외부 AI API로 전송되는 데이터: 발언 텍스트, 미팅 설정(제목·목적·키워드·확인사항)${c.maskingEnabled ? " — 민감정보는 마스킹 후 전송됩니다." : ""} 음성 원본은 저장·전송되지 않습니다.`
                : "외부 AI API 비활성화 상태 — 모든 처리는 로컬 Mock 모드로 실행되며 어떤 데이터도 외부로 전송되지 않습니다."}
            </p>
          </div>
        </section>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="button"
          onClick={start}
          className="w-full rounded-xl bg-indigo-600 py-3 text-base font-bold text-white shadow hover:bg-indigo-700"
        >
          미팅 시작
        </button>
      </div>
    </div>
  );
}
