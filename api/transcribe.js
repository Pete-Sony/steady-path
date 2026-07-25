import { scanTranscriptForDanger } from "../src/domain/safety.js";

const AUDIO_TYPES = new Set([
  "audio/webm",
  "audio/webm;codecs=opus",
  "audio/ogg",
  "audio/ogg;codecs=opus",
  "audio/mp4",
  "audio/wav",
]);

function extractText(payload) {
  return payload?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();
}

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "method_not_allowed" });
  }
  if (Number(request.headers["content-length"] || 0) > 4_200_000) {
    return response.status(413).json({ error: "audio_too_large" });
  }

  const { audio, mimeType } = request.body || {};
  if (
    typeof audio !== "string" ||
    audio.length < 32 ||
    audio.length > 4_000_000 ||
    typeof mimeType !== "string" ||
    !AUDIO_TYPES.has(mimeType)
  ) {
    return response.status(400).json({ error: "invalid_audio" });
  }
  if (!process.env.GEMINI_API_KEY) {
    return response.status(503).json({ error: "transcription_unavailable" });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const model = process.env.GEMINI_AUDIO_MODEL || process.env.GEMINI_MODEL || "gemini-3.5-flash";
    const providerResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text:
                    "Transcribe this short English voice note exactly enough for the speaker to review it. Do not infer emotion, impairment, identity, diagnosis, or missing words. Return transcript text only.",
                },
                { inlineData: { mimeType, data: audio } },
              ],
            },
          ],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 180,
          },
        }),
        signal: controller.signal,
      },
    );
    if (!providerResponse.ok) {
      return response.status(503).json({ error: "transcription_unavailable" });
    }
    const transcript = extractText(await providerResponse.json())
      ?.replace(/^["']|["']$/g, "")
      .trim()
      .slice(0, 240);
    if (!transcript) {
      return response.status(422).json({ error: "empty_transcript" });
    }
    response.setHeader("Cache-Control", "no-store");
    return response.status(200).json({
      transcript,
      possibleDangerSignals: scanTranscriptForDanger(transcript),
      retained: false,
    });
  } catch {
    return response.status(503).json({ error: "transcription_unavailable" });
  } finally {
    clearTimeout(timeout);
  }
}
