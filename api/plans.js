import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { get, put } from "@vercel/blob";
import { planRecordSchema } from "../src/domain/schemas.js";

function readToken(request) {
  const header = String(request.headers.authorization || "");
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  return /^[a-f0-9]{64}$/.test(token) ? token : null;
}

function userPath(token) {
  const userId = createHash("sha256").update(token).digest("hex");
  return `pilot-users/${userId}/plans.json`;
}

async function readPlans(pathname) {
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

async function writePlans(pathname, plans) {
  await put(pathname, JSON.stringify(plans), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 0,
  });
}

export default async function handler(request, response) {
  const token = readToken(request);
  if (!token) {
    return response.status(401).json({ error: "pilot_session_required" });
  }
  const pathname = userPath(token);

  try {
    if (request.method === "GET") {
      const plans = await readPlans(pathname);
      response.setHeader("Cache-Control", "no-store");
      return response.status(200).json({ plans });
    }

    if (request.method === "POST") {
      const parsed = planRecordSchema.safeParse(request.body?.plan);
      if (!parsed.success) {
        return response.status(400).json({ error: "invalid_plan" });
      }
      const existing = await readPlans(pathname);
      const plans = [
        parsed.data,
        ...existing.filter((plan) => plan.id !== parsed.data.id),
      ].slice(0, 30);
      await writePlans(pathname, plans);
      return response.status(200).json({ plan: parsed.data });
    }

    if (request.method === "DELETE") {
      const planId = String(request.query?.id || "");
      if (!/^[a-zA-Z0-9-]{6,80}$/.test(planId)) {
        return response.status(400).json({ error: "invalid_plan_id" });
      }
      const existing = await readPlans(pathname);
      await writePlans(
        pathname,
        existing.filter((plan) => plan.id !== planId),
      );
      return response.status(200).json({ deleted: true });
    }

    response.setHeader("Allow", "GET, POST, DELETE");
    return response.status(405).json({ error: "method_not_allowed" });
  } catch {
    return response.status(503).json({ error: "cloud_store_unavailable" });
  }
}
