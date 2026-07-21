import { NextResponse } from "next/server";
import { z } from "zod";
import { MeetingConfigSchema, MeetingSummarySchema } from "@/lib/schemas";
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
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid body" }, { status: 400 });
  const { config, transcript } = parsed.data;

  const provider = getProvider(!config.externalAiEnabled);

  let sendConfig = config;
  let sendTranscript = transcript;
  let map: Record<string, string> = {};
  if (config.maskingEnabled && provider.name !== "mock") {
    const termMap = buildTermMap(buildSensitiveTerms(config));
    sendConfig = maskConfig(config, termMap);
    sendTranscript = transcript.map((l) => ({
      ...l,
      text: applyMask(l.text, termMap),
      translated: l.translated ? applyMask(l.translated, termMap) : undefined,
    }));
    map = termMap;
  }

  try {
    const result = await provider.summarize({ config: sendConfig, transcript: sendTranscript });
    const unmasked = JSON.parse(unmaskText(JSON.stringify(result), map));
    const validated = MeetingSummarySchema.safeParse(unmasked);
    return NextResponse.json({
      ...(validated.success ? validated.data : MeetingSummarySchema.parse({})),
      provider: provider.name,
    });
  } catch {
    return NextResponse.json({ ...MeetingSummarySchema.parse({ overview: "요약 생성 실패" }), provider: provider.name });
  }
}
