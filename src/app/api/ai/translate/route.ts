import { NextResponse } from "next/server";
import { z } from "zod";
import { LanguageSchema, MeetingConfigSchema } from "@/lib/schemas";
import { getProvider } from "@/lib/ai";
import { buildSensitiveTerms, buildTermMap, applyMask, maskConfig, unmaskText } from "@/lib/masking";

const Body = z.object({
  text: z.string().min(1),
  sourceLang: LanguageSchema,
  targetLang: LanguageSchema,
  config: MeetingConfigSchema,
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid body" }, { status: 400 });
  const { text, sourceLang, targetLang, config } = parsed.data;

  // Confidential meetings / user opt-out: never call an external AI API.
  const provider = getProvider(!config.externalAiEnabled);

  let sendText = text;
  let sendConfig = config;
  let map: Record<string, string> = {};
  if (config.maskingEnabled && provider.name !== "mock") {
    const termMap = buildTermMap(buildSensitiveTerms(config));
    sendText = applyMask(text, termMap);
    sendConfig = maskConfig(config, termMap);
    map = termMap;
  }

  const result = await provider.translate({ text: sendText, sourceLang, targetLang, config: sendConfig });
  return NextResponse.json({
    ...result,
    translation: unmaskText(result.translation, map),
    provider: provider.name,
  });
}
