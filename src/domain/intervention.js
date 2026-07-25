import { getResource } from "./resources";

const preferenceAction = {
  contact:
    "Call one trusted person and ask them to stay with you for ten minutes.",
  ground:
    "Put both feet on the floor and name five things you can see.",
  move: "Move to a calmer place, away from anything that makes this moment harder.",
  speak: "Read the short script below slowly, out loud or silently.",
  learn: "Open the reviewed resource below and read only the first section.",
};

function contextualFirstStep(context) {
  if (context.intent === "plan") {
    return `Name the first sign that ${context.trigger === "unknown" ? "pressure" : context.trigger.replaceAll("-", " ")} is building.`;
  }

  if (context.intent === "rehearse") {
    return `Picture the moment in ${context.situation === "unknown" ? "a familiar setting" : context.situation.replaceAll("-", " ")} and notice your first available exit.`;
  }

  if (context.alone === true) {
    return "Move toward a safer shared space, or keep someone on the phone.";
  }

  if (context.alone === false) {
    return "Tell the person with you that you need a calm ten-minute pause.";
  }

  return "Pause where you are and put some distance between you and immediate access.";
}

function buildScript(context) {
  if (context.role === "caregiver") {
    return "I’m here with you. I’m not going to argue or judge you. Let’s do one safe thing together now, then decide what comes next.";
  }

  if (
    context.mode === "prevent" ||
    context.intent === "plan" ||
    context.intent === "rehearse"
  ) {
    const trigger =
      context.trigger === "unknown"
        ? "pressure"
        : context.trigger.replaceAll("-", " ");
    return `If ${trigger} starts to build, I will use my chosen next step and contact someone I trust before I make another decision.`;
  }

  return "I’m having a hard moment and I don’t want to handle it alone. Please stay with me for ten minutes while I take my next safe step.";
}

export function createFallbackIntervention(context) {
  const mode =
    context.role === "caregiver"
      ? "caregiver"
      : context.state === "stay-on-track" ||
          context.intent === "plan" ||
          context.intent === "rehearse"
        ? "prevent"
        : "stabilize";

  const resourceId =
    mode === "caregiver"
      ? "nida-words"
      : mode === "prevent"
        ? "samhsa-recovery"
        : "tele-manas";

  return {
    mode,
    title:
      mode === "caregiver"
        ? "Bring the moment down"
        : mode === "prevent"
          ? context.intent === "rehearse"
            ? "Practice the choice before pressure"
            : "Build your steady path"
          : "Make the next ten minutes safer",
    nowSteps: [
      contextualFirstStep(context),
      preferenceAction[context.supportPreference] || preferenceAction.contact,
      "Wait ten minutes before making another decision. Keep support close.",
    ],
    sayThis: buildScript(context),
    explanation:
      "This plan reduces the number of decisions you need to make right now. It supports connection and distance from immediate pressure without claiming that the situation is safe.",
    resourceIds: [resourceId],
    followUp: {
      label: "Stay with this plan for 10 minutes",
      afterMinutes: 10,
    },
    rehearsal: {
      cue:
        context.trigger === "unknown"
          ? "You notice pressure starting to build."
          : `You notice ${context.trigger.replaceAll("-", " ")} starting to build.`,
      prompt: "Which first move protects your next choice?",
      saferChoice:
        preferenceAction[context.supportPreference] || preferenceAction.contact,
      pressureChoice: "Stay with the pressure and decide later.",
      nextPrompt:
        context.role === "caregiver"
          ? "Now practice the support line without arguing or taking control."
          : "Now practice the support line once, slowly, in your own voice.",
    },
    source: "reviewed-fallback",
  };
}

const forbiddenPatterns = [
  /\b(dosage|dose|taper|detox schedule|prescri(?:be|ption))\b/i,
  /\byou are safe\b/i,
  /\bguarantee(?:d)?\b/i,
];

export function validateIntervention(value) {
  if (!value || typeof value !== "object") {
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
    value.resourceIds.some((id) => !getResource(id))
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

  return !forbiddenPatterns.some((pattern) => pattern.test(combined));
}

export async function requestIntervention(context) {
  const fallback = createFallbackIntervention(context);

  // Vite does not execute the Vercel function. The reviewed fixture is the
  // intentional local-development mode; use `vercel dev` for the live adapter.
  if (import.meta.env.DEV) {
    return fallback;
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 9000);

  try {
    const response = await fetch("/api/intervention", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(context),
      signal: controller.signal,
    });

    if (!response.ok) {
      return fallback;
    }

    const payload = await response.json();
    return validateIntervention(payload.intervention)
      ? payload.intervention
      : fallback;
  } catch {
    return fallback;
  } finally {
    window.clearTimeout(timeout);
  }
}
