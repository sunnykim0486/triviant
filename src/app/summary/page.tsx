"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeetingSummarySchema } from "@/lib/schemas";
import { summaryToJson, summaryToMarkdown, summaryToPlainText } from "@/lib/report";
import { storageStatus } from "@/lib/storage";
import { useMeetingStore } from "@/lib/store";
import CloudSave from "@/components/CloudSave";

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="mb-2 text-sm font-bold text-slate-700">{title}</h2>
      {items.length === 0 ? (
        <p className="text-xs text-slate-400">현재 대화만으로는 확인되지 않았습니다.</p>
      ) : (
        <ul className="space-y-1">
          {items.map((i) => (
            <li key={i} className="text-sm leading-snug text-slate-700">· {i}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Actions({ title, list }: { title: string; list: { action: string; owner: string; due: string }[] }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="mb-2 text-sm font-bold text-slate-700">{title}</h2>
      {list.length === 0 ? (
        <p className="text-xs text-slate-400">현재 대화만으로는 확인되지 않았습니다.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-400">
              <th className="pb-1 font-medium">후속조치</th>
              <th className="pb-1 font-medium">담당자</th>
              <th className="pb-1 font-medium">기한</th>
            </tr>
          </thead>
          <tbody>
            {list.map((a, i) => (
              <tr key={i} className="border-t border-slate-100">
                <td className="py-1.5 pr-2">{a.action}</td>
                <td className="py-1.5 pr-2 text-slate-500">{a.owner}</td>
                <td className="py-1.5 text-slate-500">{a.due}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default function SummaryPage() {
  const router = useRouter();
  const store = useMeetingStore();
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [storage, setStorage] = useState<{ stored: boolean; keys: string[] }>({ stored: false, keys: [] });

  useEffect(() => store.hydrate(), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setStorage(storageStatus()), [store.summary, store.config]);

  const generate = useCallback(async () => {
    const s = useMeetingStore.getState();
    if (!s.config) return;
    setLoading(true);
    try {
      const res = await fetch("/api/ai/summary", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          config: s.config,
          transcript: s.entries.map((e) => ({
            speaker: e.speaker,
            text: e.originalText,
            translated: e.translatedText || undefined,
          })),
        }),
      });
      const data = await res.json();
      const parsed = MeetingSummarySchema.safeParse(data);
      if (parsed.success) s.setSummary(parsed.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (store.hydrated && store.config && !store.summary && store.entries.length > 0 && !loading) {
      void generate();
    }
  }, [store.hydrated, store.config, store.summary, store.entries.length, loading, generate]);

  if (!store.hydrated) return <p className="text-sm text-slate-400">불러오는 중…</p>;
  if (!store.config) {
    return (
      <div className="mx-auto max-w-md text-center">
        <p className="mb-4 text-sm text-slate-500">미팅 데이터가 없습니다.</p>
        <Link href="/" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white">미팅 준비로 이동</Link>
      </div>
    );
  }

  const { config, entries, summary } = store;

  const md = summary ? summaryToMarkdown(summary, config, entries) : "";
  const txt = summary ? summaryToPlainText(summary, config, entries) : "";
  const json = summary ? summaryToJson(summary, config, entries) : "";

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">미팅 결과 — {config.title}</h1>
          <p className="text-xs text-slate-500">{config.ourCompany} ↔ {config.counterpartCompany}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/meeting" className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">← 미팅으로</Link>
          <button type="button" onClick={generate} disabled={loading} className="rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50">
            {loading ? "생성 중…" : "회의록 다시 생성"}
          </button>
        </div>
      </div>

      {loading && <p className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-600">회의록을 생성하고 있습니다…</p>}
      {!summary && !loading && entries.length === 0 && (
        <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-500">대화 기록이 없어 회의록을 생성할 수 없습니다.</p>
      )}

      {summary && (
        <>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => download("meeting-minutes.md", md, "text/markdown")} className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700">⬇ Markdown</button>
            <button type="button" onClick={() => download("meeting-minutes.json", json, "application/json")} className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700">⬇ JSON</button>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(txt);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              {copied ? "✓ 복사됨" : "📋 텍스트 복사"}
            </button>
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-2 text-sm font-bold text-slate-700">미팅 개요</h2>
            <p className="text-sm leading-relaxed text-slate-700">{summary.overview}</p>
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <List title="주요 논의 내용" items={summary.key_discussions} />
            <List title="상대방이 제공한 핵심 정보" items={summary.counterpart_key_info} />
            <List title="합의된 내용" items={summary.agreed} />
            <List title="미합의 내용" items={summary.not_agreed} />
            <List title="확인하지 못한 항목" items={summary.unconfirmed} />
            <List title="리스크와 주의사항" items={summary.risks} />
          </div>

          <List title="다음 미팅에서 물어야 할 질문" items={summary.next_meeting_questions} />

          <div className="grid gap-4 sm:grid-cols-2">
            <Actions title={`${config.ourCompany || "우리 회사"} 후속조치`} list={summary.our_actions} />
            <Actions title={`${config.counterpartCompany || "상대 회사"} 후속조치`} list={summary.counterpart_actions} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="mb-2 text-sm font-bold text-slate-700">후속 이메일 초안 (한국어)</h2>
              <pre className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{summary.followup_email_ko}</pre>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="mb-2 text-sm font-bold text-slate-700">후속 이메일 초안 (Español)</h2>
              <pre className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{summary.followup_email_es}</pre>
            </section>
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-2 text-sm font-bold text-slate-700">전체 대화 기록 ({entries.length}건)</h2>
            <div className="max-h-80 space-y-2 overflow-y-auto">
              {entries.map((e) => (
                <div key={e.id} className="rounded-lg bg-slate-50 p-2 text-sm">
                  <span className="mr-2 text-xs font-bold text-slate-500">
                    [{new Date(e.timestamp).toLocaleTimeString("ko-KR")}] {e.speaker === "us" ? config.ourCompany || "우리측" : config.counterpartCompany || "상대측"}
                  </span>
                  {e.originalText}
                  {e.translatedText && <span className="block text-xs text-slate-500">→ {e.translatedText}</span>}
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Data lifecycle */}
      <section className="rounded-xl border border-red-200 bg-red-50/50 p-4">
        <h2 className="mb-2 text-sm font-bold text-red-700">데이터 저장 상태</h2>
        <p className="text-xs text-slate-600">
          {storage.stored
            ? `현재 브라우저 로컬 저장소에 미팅 데이터가 저장되어 있습니다 (${storage.keys.length}개 항목). 서버나 외부에는 저장되지 않습니다.`
            : "저장된 미팅 데이터가 없습니다."}
        </p>
        <div className="mt-3">
          <CloudSave
            session={{
              config,
              entries,
              recommendation: store.recommendation,
              warnings: store.warnings,
              askedQuestions: store.askedQuestions,
              excludedQuestionIds: store.excludedQuestionIds,
              summary,
            }}
          />
        </div>
        <button
          type="button"
          onClick={() => {
            if (window.confirm("모든 미팅 기록·요약을 즉시 삭제합니다. 되돌릴 수 없습니다. 계속할까요?")) {
              store.deleteAll();
              setStorage(storageStatus());
              router.push("/");
            }
          }}
          className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
        >
          🗑 기록 즉시 삭제
        </button>
      </section>
    </div>
  );
}
