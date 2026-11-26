import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

const querySchema = z.object({
  text: z.string().trim().min(1).max(500),
  speed: z.enum(["normal", "slow"]).default("normal"),
});

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse({
    text: request.nextUrl.searchParams.get("text"),
    speed: request.nextUrl.searchParams.get("speed") ?? "normal",
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid audio request." }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_CLOUD_TTS_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Gujarati audio is not configured. A detected gu-* browser voice may be used instead.",
      },
      { status: 503 },
    );
  }

  const response = await fetch(
    `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        input: { text: parsed.data.text },
        voice: {
          languageCode: "gu-IN",
          name: process.env.GOOGLE_CLOUD_TTS_VOICE || "gu-IN-Standard-A",
        },
        audioConfig: {
          audioEncoding: "MP3",
          speakingRate: parsed.data.speed === "slow" ? 0.72 : 0.95,
        },
      }),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    console.error("Google Gujarati TTS failed", response.status, await response.text());
    return NextResponse.json(
      { error: "The configured Gujarati speech provider is unavailable." },
      { status: 502 },
    );
  }

  const body = (await response.json()) as { audioContent?: string };
  if (!body.audioContent) {
    return NextResponse.json({ error: "Speech provider returned no audio." }, { status: 502 });
  }

  return new NextResponse(Buffer.from(body.audioContent, "base64"), {
    headers: {
      "content-type": "audio/mpeg",
      "cache-control": "public, max-age=86400, stale-while-revalidate=604800",
      "x-audio-source": "google-cloud-tts-synthetic",
    },
  });
}
