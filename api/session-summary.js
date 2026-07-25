import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { get, put } from "@vercel/blob";
import { z } from "zod";

const summarySchema = z
  .object({
    id: z.string().uuid(),
    createdAt: z.string().datetime(),
    expiresAt: z.string().datetime(),
    intent: z.enum(["plan", "rehearse", "help-now", "caregiver"]),
    role: z.enum(["self", "caregiver"]),
    usedFallback: z.boolean(),
    resourceIds: z.array(z.string().max(80)).max(2),
  })
  .strict();

function readToken(request) {
  const header = String(request.headers.authorization || "");
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  return /^[a-f0-9]{64}$/.test(token) ? token : null;
}

async function readSummaries(pathname) {
  const result = await get(pathname, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) {
    return [];
  }
  const reader = result.stream.getReader();
  const chunks = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    chunks.push(Buffer.from(value));
  }
  const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  return Array.isArray(parsed) ? parsed : [];
}

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "method_not_allowed" });
  }
  const token = readToken(request);
  if (!token) {
    return response.status(401).json({ error: "pilot_session_required" });
  }
  const parsed = summarySchema.safeParse(request.body?.summary);
  if (!parsed.success) {
    return response.status(400).json({ error: "invalid_summary" });
  }
  const maximumExpiry =
    new Date(parsed.data.createdAt).getTime() + 30 * 24 * 60 * 60 * 1000;
  if (new Date(parsed.data.expiresAt).getTime() > maximumExpiry) {
    return response.status(400).json({ error: "retention_too_long" });
  }

  try {
    const userId = createHash("sha256").update(token).digest("hex");
    const pathname = `pilot-users/${userId}/summaries.json`;
    const now = Date.now();
    const existing = await readSummaries(pathname);
    const summaries = [
      parsed.data,
      ...existing.filter(
        (summary) =>
          summary.id !== parsed.data.id &&
          new Date(summary.expiresAt).getTime() > now,
      ),
    ].slice(0, 60);
    await put(pathname, JSON.stringify(summaries), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 0,
    });
    return response.status(200).json({
      accepted: true,
      retentionDays: 30,
    });
  } catch {
    return response.status(503).json({ error: "cloud_store_unavailable" });
  }
}
