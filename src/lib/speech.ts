"use client";

import { LANGUAGES } from "./schemas";
import type { Language } from "./schemas";

/* Minimal typings for the Web Speech API (not in lib.dom for all TS versions). */
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>; resultIndex: number }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition as SpeechRecognitionCtor) ?? (w.webkitSpeechRecognition as SpeechRecognitionCtor) ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getCtor() !== null;
}

export interface Recognizer {
  stop: () => void;
}

/**
 * Start browser speech recognition. Audio is processed by the browser engine;
 * TRIVIAN never stores raw audio (security principle: no audio persistence).
 * Falls back to text input mode when unsupported or permission is denied.
 */
export function startRecognition(
  lang: Language,
  onFinalText: (text: string) => void,
  onError: (reason: string) => void
): Recognizer | null {
  const Ctor = getCtor();
  if (!Ctor) {
    onError("unsupported");
    return null;
  }
  const rec = new Ctor();
  rec.lang = LANGUAGES[lang].bcp47;
  rec.continuous = true;
  rec.interimResults = false;
  rec.onresult = (ev) => {
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const res = ev.results[i];
      if (res.isFinal && res[0]?.transcript?.trim()) {
        onFinalText(res[0].transcript.trim());
      }
    }
  };
  rec.onerror = (ev) => onError(ev.error);
  try {
    rec.start();
  } catch {
    onError("start-failed");
    return null;
  }
  return { stop: () => rec.stop() };
}

/** Speak text aloud (e.g. the selected Spanish question). */
export function speak(text: string, lang: Language): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LANGUAGES[lang].ttsVoice;
  u.rate = 0.95;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
  return true;
}

/* ── Server STT (MediaRecorder) support ── */
export interface AudioRecorder {
  stop: () => void;
}

/**
 * Record microphone audio and hand the final blob to the caller (for server STT).
 * The blob is sent to /api/stt and discarded — never stored.
 */
export async function startAudioRecording(onBlob: (blob: Blob) => void, onError: (reason: string) => void): Promise<AudioRecorder | null> {
  if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    onError("unsupported");
    return null;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks: BlobPart[] = [];
    const rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      onBlob(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
    };
    rec.start();
    return { stop: () => rec.stop() };
  } catch {
    onError("not-allowed");
    return null;
  }
}
