import type { STTProvider } from "./provider";
import { WhisperProvider } from "./whisper";

/** Returns the configured server STT provider, or null if none is available. */
export function getSTTProvider(): STTProvider | null {
  if (process.env.OPENAI_API_KEY) return new WhisperProvider();
  return null;
}
