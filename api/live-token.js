import { GoogleGenAI } from "@google/genai";

const LIVE_CAPABILITIES = new Set([
  "refine-plan",
  "rehearse-line",
  "learn",
]);

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "method_not_allowed" });
  }
  if (!LIVE_CAPABILITIES.has(request.body?.capability)) {
    return response.status(400).json({ error: "invalid_capability" });
  }
  if (!process.env.GEMINI_API_KEY) {
    return response.status(503).json({ error: "live_unavailable" });
  }

  try {
    const model =
      process.env.GEMINI_LIVE_MODEL || "gemini-3.1-flash-live-preview";
    const now = Date.now();
    const client = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { apiVersion: "v1alpha" },
    });
    const token = await client.authTokens.create({
      config: {
        uses: 1,
        expireTime: new Date(now + 15 * 60 * 1000).toISOString(),
        newSessionExpireTime: new Date(now + 60 * 1000).toISOString(),
        liveConnectConstraints: {
          model,
          config: {
            responseModalities: ["AUDIO"],
          },
        },
      },
    });
    response.setHeader("Cache-Control", "no-store");
    return response.status(200).json({
      token: token.name,
      model,
      expiresInSeconds: 900,
      maxTurns: 6,
    });
  } catch {
    return response.status(503).json({ error: "live_unavailable" });
  }
}
