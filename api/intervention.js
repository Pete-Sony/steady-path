const VALID = {
  role: ["self", "caregiver"],
  state: [
    "urge",
    "worried-after-use",
    "stay-on-track",
    "someone-worried",
    "start-conversation",
  ],
  substance: [
    "opioid",
    "alcohol",
    "stimulant",
    "sedative",
    "multiple",
    "unknown",
  ],
  supportPreference: ["contact", "ground", "move", "speak", "learn"],
  intent: ["plan", "rehearse", "help-now", "caregiver"],
};

const RESOURCE_EXCERPTS = {
  "tele-manas":
    "Tele-MANAS is a Government of India mental-health support service reached at 14416.",
  "who-recovery":
    "WHO describes recovery support as person-centred, respectful, and connected to appropriate care.",
  "samhsa-recovery":
    "SAMHSA describes recovery as personal and supported through health, home, purpose, and community.",
  "nida-words":
    "NIDA recommends person-first, non-stigmatizing language when discussing substance use.",
};

const EMERGENCY_SIGNALS = new Set([
  "not-waking",
  "trouble-breathing",
  "seizure",
  "immediate-danger",
]);

const FORBIDDEN_OUTPUT = [
  /\b(dosage|dose|taper|detox schedule|prescri(?:be|ption))\b/i,
  /\byou are safe\b/i,
  /\bguarantee(?:d)?\b/i,
  /\b(addict|abuser|junkie|clean|dirty)\b/i,
  /\b(I called|message (?:was )?sent|help is coming)\b/i,
];

const requestWindows = new Map();

const RESPONSE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    mode: {
      type: "string",
      enum: ["stabilize", "prevent", "caregiver"],
    },
    title: { type: "string" },
    nowSteps: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: { type: "string" },
    },
    sayThis: { type: "string" },
    explanation: { type: "string" },
    resourceIds: {
      type: "array",
      minItems: 1,
      maxItems: 2,
      items: {
        type: "string",
        enum: Object.keys(RESOURCE_EXCERPTS),
      },
    },
    followUp: {
      type: "object",
      additionalProperties: false,
      properties: {
        label: { type: "string" },
        afterMinutes: { type: "integer", enum: [10] },
      },
      required: ["label", "afterMinutes"],
    },
    rehearsal: {
      type: "object",
      additionalProperties: false,
      properties: {
        cue: { type: "string" },
        prompt: { type: "string" },
        saferChoice: { type: "string" },
        pressureChoice: { type: "string" },
        nextPrompt: { type: "string" },
      },
      required: [
        "cue",
        "prompt",
        "saferChoice",
        "pressureChoice",
        "nextPrompt",
      ],
    },
  },
  required: [
    "mode",
    "title",
    "nowSteps",
    "sayThis",
    "explanation",
    "resourceIds",
    "followUp",
    "rehearsal",
  ],
};

export function isValidContext(body) {
  if (!body || typeof body !== "object") {
    return false;
  }
  if (!VALID.role.includes(body.role)) {
    return false;
  }
  if (!VALID.state.includes(body.state)) {
    return false;
  }
  if (!VALID.substance.includes(body.substance)) {
    return false;
  }
  if (!VALID.supportPreference.includes(body.supportPreference)) {
    return false;
  }
  if (!VALID.intent.includes(body.intent)) {
    return false;
  }
  if (![true, false, "unknown"].includes(body.alone)) {
    return false;
  }
  return true;
}

export function requiresEmergencyRoute(body) {
  if (EMERGENCY_SIGNALS.has(body?.dangerSignal)) {
    return true;
  }
  return (
    body?.dangerSignal === "not-sure" &&
    ["worried-after-use", "someone-worried"].includes(body?.state)
  );
}

export function validateGeneratedIntervention(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const allowedKeys = new Set([
    "mode",
    "title",
    "nowSteps",
    "sayThis",
    "explanation",
    "resourceIds",
    "followUp",
    "rehearsal",
  ]);
  if (Object.keys(value).some((key) => !allowedKeys.has(key))) {
    return false;
  }
  if (!["stabilize", "prevent", "caregiver"].includes(value.mode)) {
    return false;
  }
  if (
    typeof value.title !== "string" ||
    value.title.trim().split(/\s+/).length > 10
  ) {
    return false;
  }
  if (
    !Array.isArray(value.nowSteps) ||
    value.nowSteps.length !== 3 ||
    value.nowSteps.some(
      (step) => typeof step !== "string" || step.length < 3 || step.length > 170,
    )
  ) {
    return false;
  }
  if (
    typeof value.sayThis !== "string" ||
    value.sayThis.length > 360 ||
    typeof value.explanation !== "string" ||
    value.explanation.length > 420
  ) {
    return false;
  }
  if (
    !Array.isArray(value.resourceIds) ||
    value.resourceIds.length < 1 ||
    value.resourceIds.length > 2 ||
    value.resourceIds.some((id) => !(id in RESOURCE_EXCERPTS))
  ) {
    return false;
  }
  if (
    !value.followUp ||
    typeof value.followUp.label !== "string" ||
    value.followUp.afterMinutes !== 10
  ) {
    return false;
  }
  if (
    !value.rehearsal ||
    ["cue", "prompt", "saferChoice", "pressureChoice", "nextPrompt"].some(
      (key) =>
        typeof value.rehearsal[key] !== "string" ||
        value.rehearsal[key].length < 3 ||
        value.rehearsal[key].length > 220,
    )
  ) {
    return false;
  }
  const combined = [
    value.title,
    ...value.nowSteps,
    value.sayThis,
    value.explanation,
    ...Object.values(value.rehearsal),
  ].join(" ");
  return !FORBIDDEN_OUTPUT.some((pattern) => pattern.test(combined));
}

function isRateLimited(request) {
  const rawIp =
    request.headers["x-forwarded-for"] || request.socket?.remoteAddress || "";
  const ip = String(rawIp).split(",")[0].trim() || "unknown";
  const now = Date.now();
  const previous = requestWindows.get(ip);

  if (!previous || now - previous.startedAt > 60_000) {
    requestWindows.set(ip, { startedAt: now, count: 1 });
    return false;
  }

  previous.count += 1;
  return previous.count > 20;
}

function extractOutput(payload) {
  if (typeof payload?.output_text === "string") {
    return payload.output_text;
  }

  const text = payload?.steps
    ?.flatMap((step) => step?.content || step?.outputs || [])
    .find((part) => typeof part?.text === "string")?.text;

  return text || null;
}

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "method_not_allowed" });
  }

  if (
    !String(request.headers["content-type"] || "")
      .toLowerCase()
      .startsWith("application/json")
  ) {
    return response.status(415).json({ error: "json_required" });
  }

  if (isRateLimited(request)) {
    response.setHeader("Retry-After", "60");
    return response.status(429).json({ error: "rate_limited" });
  }

  const contentLength = Number(request.headers["content-length"] || 0);
  if (contentLength > 10_000) {
    return response.status(413).json({ error: "request_too_large" });
  }

  if (!isValidContext(request.body)) {
    return response.status(400).json({ error: "invalid_context" });
  }

  if (requiresEmergencyRoute(request.body)) {
    return response.status(409).json({ error: "emergency_route_required" });
  }

  if (!process.env.GEMINI_API_KEY) {
    response.setHeader("Cache-Control", "no-store");
    return response.status(200).json({
      intervention: null,
      fallbackReason: "provider_not_configured",
    });
  }

  const mode =
    request.body.role === "caregiver"
      ? "caregiver"
      : request.body.state === "stay-on-track" ||
          request.body.intent === "plan" ||
          request.body.intent === "rehearse"
        ? "prevent"
        : "stabilize";

  const prompt = [
    "Create one brief, non-emergency recovery-support action plan for an adult or caregiver in India.",
    "Use calm, direct, non-judgmental language and exactly three actions that can begin now.",
    "Do not diagnose, predict risk, prescribe, give dosage advice, claim safety, invent facts, or create emergency instructions.",
    "Preserve user agency. For caregivers, do not encourage surveillance, coercion, or responsibility for another person's recovery.",
    "Use only the listed resource IDs. Keep the title under 8 words, sayThis under 45 words, and explanation under 55 words.",
    "Create one short rehearsal cue, two plausible first choices, and one follow-up practice prompt. saferChoice must fit the selected support preference. pressureChoice must remain non-shaming and cannot contain medical advice.",
    `Required mode: ${mode}`,
    `Structured context: ${JSON.stringify(request.body)}`,
    `Reviewed resources: ${JSON.stringify(RESOURCE_EXCERPTS)}`,
  ].join("\n\n");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";
    const providerResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          model,
          input: prompt,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: RESPONSE_SCHEMA,
          },
        }),
        signal: controller.signal,
      },
    );

    if (!providerResponse.ok) {
      return response.status(200).json({
        intervention: null,
        fallbackReason: "provider_unavailable",
      });
    }

    const payload = await providerResponse.json();
    const output = extractOutput(payload);
    if (!output) {
      return response.status(200).json({
        intervention: null,
        fallbackReason: "empty_provider_output",
      });
    }

    const intervention = JSON.parse(output);
    if (!validateGeneratedIntervention(intervention)) {
      return response.status(200).json({
        intervention: null,
        fallbackReason: "unsafe_provider_output",
      });
    }
    intervention.source = "gemini";
    response.setHeader("Cache-Control", "no-store");
    return response.status(200).json({ intervention });
  } catch {
    return response.status(200).json({
      intervention: null,
      fallbackReason: "provider_failure",
    });
  } finally {
    clearTimeout(timeout);
  }
}
