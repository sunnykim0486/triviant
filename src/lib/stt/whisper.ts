import { LANGUAGES } from "../schemas";
import type { Language } from "../schemas";
import type { STTProvider, STTResult } from "./provider";

/**
 * OpenAI Whisper implementation. Used only when OPENAI_API_KEY is configured;
 * the browser Web Speech API remains the default input path.
 */
export class WhisperProvider implements STTProvider {
  readonly name = "whisper";

  async transcribe(audio: Blob, lang: Language): Promise<STTResult> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("OPENAI_API_KEY is not set");

    const form = new FormData();
    form.append("file", audio, "speech.webm");
    form.append("model", process.env.OPENAI_STT_MODEL || "whisper-1");
    form.append("language", LANGUAGES[lang].bcp47.split("-")[0]);

    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}` },
      body: form,
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Whisper API error ${res.status}: ${body.slice(0, 200)}`);
    }
    const data = (await res.json()) as { text?: string };
    return { text: (data.text ?? "").trim(), provider: this.name };
  }
}
