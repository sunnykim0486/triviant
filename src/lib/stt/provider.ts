import type { Language } from "../schemas";

export interface STTResult {
  text: string;
  provider: string;
}

/**
 * Server-side speech-to-text abstraction.
 * Audio is processed in memory only and never written to disk or stored
 * (security principle: no raw-audio persistence).
 */
export interface STTProvider {
  readonly name: string;
  transcribe(audio: Blob, lang: Language): Promise<STTResult>;
}
