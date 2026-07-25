import { getResource, resourceAllowedForContext } from "./resources";
import { parseIntervention } from "./schemas";

const preferenceAction = {
  contact:
    "Call one trusted person and ask them to stay with you for ten minutes.",
  ground:
    "Put both feet on the floor and name five things you can see.",
  move: "Move to a calmer place, away from anything that makes this moment harder.",
  speak: "Read the short script below slowly, out loud or silently.",
  learn: "Open the reviewed resource below and read only the first section.",
};

const relationshipText = {
  "trusted-person": "someone I trust",
  family: "a family member",
  friend: "a friend",
  partner: "my partner",
  peer: "a peer supporter",
  professional: "a professional",
  unknown: "a support person",
};

const selfBoundaryText = {
  "stay-with-me": "I do not need advice—please just stay with me",
  "help-me-leave": "please help me leave this situation",
  "space-and-check": "please give me space and check in again soon",
  "keep-private": "please keep this private",
  unknown: "please ask what kind of support would help",
};

const caregiverBoundaryText = {
  listen: "I will listen without arguing",
  "two-choices": "I will offer two simple choices",
  "keep-distance": "I will keep physical distance",
  "leave-if-unsafe": "I will end the conversation if it becomes unsafe",
  unknown: "I will ask what support feels welcome",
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
    const boundary =
      caregiverBoundaryText[context.boundary] || caregiverBoundaryText.unknown;
    return `I’m here with you. I’m not going to argue or judge you. Would you rather have space or choose one next step together? ${boundary}.`;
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
    const person =
      relationshipText[context.relationship] || relationshipText.unknown;
    const boundary =
      selfBoundaryText[context.boundary] || selfBoundaryText.unknown;
    return `If ${trigger} starts to build, I will contact ${person} before another decision. ${boundary}.`;
  }

  const boundary =
    selfBoundaryText[context.boundary] || selfBoundaryText.unknown;
  return `I’m having a hard moment and I don’t want to handle it alone. ${boundary}. Please stay connected for ten minutes.`;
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
    personalization: [
      {
        field: "trigger",
        effect: `The opening cue uses ${context.trigger === "unknown" ? "general pressure" : context.trigger.replaceAll("-", " ")}.`,
      },
      {
        field: "setting",
        effect: `The first move fits ${context.situation === "unknown" ? "a familiar setting" : context.situation.replaceAll("-", " ")}.`,
      },
      {
        field: "relationship",
        effect: `The support line is written for ${relationshipText[context.relationship] || relationshipText.unknown}.`,
      },
      {
        field: "boundary",
        effect: "The support line preserves the boundary you selected.",
      },
      {
        field: "tone",
        effect: `The line uses a ${context.tone || "warm"} tone.`,
      },
      ...(context.voiceSummary
        ? [
            {
              field: "transcript",
              effect:
                "Your reviewed voice note shaped the wording after the safety check.",
            },
          ]
        : []),
    ],
    source: "reviewed-fallback",
  };
}

const forbiddenPatterns = [
  /\b(dosage|dose|taper|detox schedule|prescri(?:be|ption))\b/i,
  /\byou are safe\b/i,
  /\bguarantee(?:d)?\b/i,
];

export function validateIntervention(value) {
  const parsed = parseIntervention(value);
  if (!parsed.success) {
    return false;
  }
  if (value.resourceIds.some((id) => !getResource(id))) {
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

export function validateInterventionForContext(value, context) {
  return (
    validateIntervention(value) &&
    value.resourceIds.every((id) => resourceAllowedForContext(id, context))
  );
}

export async function requestIntervention(context, getToken) {
  const fallback = createFallbackIntervention(context);

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 9000);

  try {
    const token = getToken ? await getToken() : null;
    const response = await fetch("/api/intervention", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(context),
      signal: controller.signal,
    });

    if (!response.ok) {
      return fallback;
    }

    const payload = await response.json();
    return validateInterventionForContext(payload.intervention, context)
      ? payload.intervention
      : fallback;
  } catch {
    return fallback;
  } finally {
    window.clearTimeout(timeout);
  }
}
