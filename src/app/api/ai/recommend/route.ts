import { NextResponse } from "next/server";
import { z } from "zod";
import { MeetingConfigSchema, RecommendationResponseSchema, EMPTY_RECOMMENDATION } from "@/lib/schemas";
import { getProvider } from "@/lib/ai";
import { buildSensitiveTerms, buildTermMap, applyMask, maskConfig, unmaskText } from "@/lib/masking";

const Line = z.object({
  speaker: z.enum(["us", "counterpart"]),
  text: z.string(),
  translated: z.string().optional(),
});

const Body = z.object({
  config: MeetingConfigSchema,
  transcript: z.array(Line),
  askedQuestions: z.array(z.string()).default([]),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid body" }, { status: 400 });
  const { config, transcript, askedQuestions } = parsed.data;

  const provider = getProvider(!config.externalAiEnabled);

  let sendConfig = config;
  let sendTranscript = transcript;
  let sendAsked = askedQuestions;
  let map: Record<string, string> = {};
  if (config.maskingEnabled && provider.name !== "mock") {
    const termMap = buildTermMap(buildSensitiveTerms(config));
    sendConfig = maskConfig(config, termMap);
    sendTranscript = transcript.map((l) => ({
      ...l,
      text: applyMask(l.text, termMap),
      translated: l.translated ? applyMask(l.translated, termMap) : undefined,
    }));
    sendAsked = askedQuestions.map((q) => applyMask(q, termMap));
    map = termMap;
  }

  try {
    const result = await provider.recommend({ config: sendConfig, transcript: sendTranscript, askedQuestions: sendAsked });
    // Unmask every string in the structured result at once.
    const unmasked = JSON.parse(unmaskText(JSON.stringify(result), map));
    const validated = RecommendationResponseSchema.safeParse(unmasked);
    return NextResponse.json({ ...(validated.success ? validated.data : EMPTY_RECOMMENDATION), provider: provider.name });
  } catch {
    return NextResponse.json({ ...EMPTY_RECOMMENDATION, provider: provider.name });
  }
}
