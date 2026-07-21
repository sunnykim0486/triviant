"use client";

import { useEffect, useRef, useState } from "react";
import type { MeetingConfig, Speaker } from "@/lib/schemas";
import { LANGUAGES } from "@/lib/schemas";
import { MOCK_SCRIPT } from "@/lib/sample-data";
import {
  isSpeechRecognitionSupported,
  startRecognition,
  startAudioRecording,
  type AudioRecorder,
  type Recognizer,
} from "@/lib/speech";

interface Props {
  config: MeetingConfig;
  disabled: boolean;
  onUtterance: (text: string, speaker: Speaker) => void;
}

export default function InputBar({ config, disabled, onUtterance }: Props) {
  const [speaker, setSpeaker] = useState<Speaker>("us");
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [speechNote, setSpeechNote] = useState("");
  const [serverStt, setServerStt] = useState<string | null>(null);
  const [mockIdx, setMockIdx] = useState(0);
  const recRef = useRef<Recognizer | null>(null);
  const audioRef = useRef<AudioRecorder | null>(null);
  const speakerRef = useRef<Speaker>("us");
  speakerRef.current = speaker;

  const lang = speaker === "us" ? config.sourceLang : config.targetLang;

  // Probe server STT availability (only offered when external APIs are allowed).
  useEffect(() => {
    if (!config.externalAiEnabled) return;
    fetch("/api/stt")
      .then((r) => r.json())
      .then((d: { available: boolean; provider: string | null }) => {
        if (d.available) setServerStt(d.provider);
      })
      .catch(() => undefined);
  }, [config.externalAiEnabled]);

  useEffect(
    () => () => {
      recRef.current?.stop();
      audioRef.current?.stop();
    },
    []
  );

  const submit = () => {
    const v = text.trim();
    if (!v) return;
    onUtterance(v, speaker);
    setText("");
  };

  const toggleMic = () => {
    if (listening) {
      recRef.current?.stop();
      recRef.current = null;
      setListening(false);
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setSpeechNote("이 브라우저는 음성 인식을 지원하지 않습니다. 텍스트 입력 또는 서버 STT를 사용하세요.");
      return;
    }
    const rec = startRecognition(
      lang,
      (finalText) => onUtterance(finalText, speakerRef.current),
      (reason) => {
        setListening(false);
        recRef.current = null;
        setSpeechNote(
          reason === "not-allowed"
            ? "마이크 권한이 거부되었습니다. 텍스트 입력 모드로 전환합니다."
            : "음성 인식을 사용할 수 없습니다. 텍스트 입력 모드로 전환합니다."
        );
      }
    );
    if (rec) {
      recRef.current = rec;
      setListening(true);
      setSpeechNote("");
    }
  };

  const toggleServerStt = async () => {
    if (recording) {
      audioRef.current?.stop();
      audioRef.current = null;
      setRecording(false);
      return;
    }
    const langNow = speakerRef.current === "us" ? config.sourceLang : config.targetLang;
    const rec = await startAudioRecording(
      async (blob) => {
        setTranscribing(true);
        try {
          const form = new FormData();
          form.append("file", blob);
          form.append("lang", langNow);
          const res = await fetch("/api/stt", { method: "POST", body: form });
          const data = (await res.json()) as { text?: string; error?: string };
          if (res.ok && data.text) onUtterance(data.text, speakerRef.current);
          else setSpeechNote("서버 STT 변환에 실패했습니다. 텍스트 입력을 사용하세요.");
        } catch {
          setSpeechNote("서버 STT 호출에 실패했습니다.");
        } finally {
          setTranscribing(false);
        }
      },
      () => setSpeechNote("마이크 권한이 거부되어 서버 STT를 사용할 수 없습니다.")
    );
    if (rec) {
      audioRef.current = rec;
      setRecording(true);
      setSpeechNote("");
    }
  };

  const playMockLine = () => {
    const line = MOCK_SCRIPT[mockIdx % MOCK_SCRIPT.length];
    setMockIdx((i) => i + 1);
    onUtterance(line.text, line.speaker);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <div role="radiogroup" aria-label="발언자 선택" className="flex overflow-hidden rounded-lg border border-slate-300 text-xs font-medium">
          <button
            type="button"
            role="radio"
            aria-checked={speaker === "us"}
            onClick={() => setSpeaker("us")}
            className={`px-3 py-1.5 ${speaker === "us" ? "bg-indigo-600 text-white" : "bg-white text-slate-600"}`}
          >
            {config.ourCompany || "우리측"} ({LANGUAGES[config.sourceLang].label})
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={speaker === "counterpart"}
            onClick={() => setSpeaker("counterpart")}
            className={`px-3 py-1.5 ${speaker === "counterpart" ? "bg-slate-700 text-white" : "bg-white text-slate-600"}`}
          >
            {config.counterpartCompany || "상대측"} ({LANGUAGES[config.targetLang].label})
          </button>
        </div>
        <button
          type="button"
          onClick={toggleMic}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium ${listening ? "bg-red-600 text-white" : "border border-slate-300 text-slate-600 hover:bg-slate-50"}`}
        >
          {listening ? "⏹ 음성 인식 중지" : "🎙 브라우저 음성 인식"}
        </button>
        {serverStt && (
          <button
            type="button"
            onClick={toggleServerStt}
            disabled={transcribing}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${recording ? "bg-red-600 text-white" : "border border-emerald-300 text-emerald-700 hover:bg-emerald-50"} disabled:opacity-50`}
          >
            {transcribing ? "변환 중…" : recording ? "⏹ 녹음 종료 → 변환" : `🎧 서버 STT (${serverStt})`}
          </button>
        )}
        <button
          type="button"
          onClick={playMockLine}
          title="음성 API 없이 전체 앱을 테스트하기 위한 시나리오 재생"
          className="rounded-lg border border-dashed border-slate-300 px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-50"
        >
          ▶ Mock Audio (샘플 대화 재생)
        </button>
      </div>
      {speechNote && <p className="mb-2 text-xs text-amber-600">{speechNote}</p>}
      <div className="flex gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={2}
          placeholder={`${LANGUAGES[lang].label} 발언 입력 후 Enter (Shift+Enter 줄바꿈)`}
          aria-label="발언 텍스트 입력"
          className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={submit}
          disabled={disabled}
          className="shrink-0 rounded-lg bg-indigo-600 px-4 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          입력
        </button>
      </div>
    </div>
  );
}
