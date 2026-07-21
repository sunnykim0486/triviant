import { NextResponse } from "next/server";
import { LanguageSchema } from "@/lib/schemas";
import { getSTTProvider } from "@/lib/stt";

/** GET: availability probe — the client decides whether to show the server-STT option. */
export async function GET() {
  const provider = getSTTProvider();
  return NextResponse.json({ available: provider !== null, provider: provider?.name ?? null });
}

/**
 * POST: transcribe an audio blob (multipart/form-data: file, lang).
 * Audio is held in memory only for the duration of the request and never persisted.
 */
export async function POST(req: Request) {
  const provider = getSTTProvider();
  if (!provider) return NextResponse.json({ error: "server STT not configured" }, { status: 503 });

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "invalid form data" }, { status: 400 });

  const file = form.get("file");
  const lang = LanguageSchema.safeParse(form.get("lang"));
  if (!(file instanceof Blob) || !lang.success) {
    return NextResponse.json({ error: "file and lang are required" }, { status: 400 });
  }

  try {
    const result = await provider.transcribe(file, lang.data);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "transcription failed" }, { status: 502 });
  }
}
