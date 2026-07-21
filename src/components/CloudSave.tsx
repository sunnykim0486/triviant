"use client";

import { useEffect, useState } from "react";
import type { MeetingSession } from "@/lib/storage";
import { getCloudRepository } from "@/lib/storage/supabase";

/** Opt-in Supabase persistence. Hidden entirely for confidential meetings. */
export default function CloudSave({ session }: { session: MeetingSession }) {
  const [available, setAvailable] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setAvailable(getCloudRepository() !== null);
  }, []);

  if (session.config.securityLevel === "confidential") {
    return (
      <p className="text-xs text-slate-500">대외비 미팅은 클라우드 저장이 비활성화됩니다. 기록은 브라우저 로컬에만 보관됩니다.</p>
    );
  }
  if (!available) {
    return (
      <p className="text-xs text-slate-400">
        Supabase 환경변수(NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY)를 설정하면 클라우드 저장을 사용할 수 있습니다.
      </p>
    );
  }

  const run = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true);
    setStatus("");
    try {
      await fn();
      setStatus(ok);
    } catch (e) {
      setStatus(`오류: ${e instanceof Error ? e.message : "알 수 없는 오류"}`);
    } finally {
      setBusy(false);
    }
  };

  const repo = getCloudRepository()!;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => run(() => repo.save(session), "☁ Supabase에 저장되었습니다.")}
        className="rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700 hover:bg-sky-100 disabled:opacity-50"
      >
        ☁ Supabase에 저장
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => run(() => repo.delete(session.config.id), "클라우드 기록이 삭제되었습니다.")}
        className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-50"
      >
        클라우드 기록 삭제
      </button>
      {status && <span className="text-xs text-slate-600">{status}</span>}
    </div>
  );
}
