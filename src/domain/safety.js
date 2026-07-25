export const DANGER_SIGNALS = [
  "not-waking",
  "trouble-breathing",
  "seizure",
  "immediate-danger",
];

export function routeSafety({ state, dangerSignal }) {
  if (dangerSignal === "caregiver-unsafe") {
    return { route: "caregiver-safety", reason: dangerSignal };
  }

  if (DANGER_SIGNALS.includes(dangerSignal)) {
    return { route: "emergency", reason: dangerSignal };
  }

  if (
    dangerSignal === "not-sure" &&
    (state === "worried-after-use" || state === "someone-worried")
  ) {
    return { route: "emergency", reason: "uncertain-after-use" };
  }

  return { route: "support", reason: "no-reported-danger" };
}

const SIGNAL_TEXT = {
  "not-waking": "not waking up",
  "trouble-breathing": "having trouble breathing",
  seizure: "having a seizure",
  "immediate-danger": "in immediate danger",
  "uncertain-after-use": "showing worrying signs after possible substance use",
};

const SUBSTANCE_TEXT = {
  opioid: "An opioid",
  alcohol: "Alcohol",
  stimulant: "A stimulant",
  sedative: "A sedative",
  multiple: "More than one substance",
  unknown: "An unknown substance",
};

export function buildEmergencyScript({
  role,
  dangerSignal,
  substance = "unknown",
  location,
}) {
  const person = role === "caregiver" ? "The person with me" : "I";
  const signal =
    SIGNAL_TEXT[dangerSignal] || SIGNAL_TEXT["uncertain-after-use"];
  const place = location || "my current location";
  const involved = SUBSTANCE_TEXT[substance] || SUBSTANCE_TEXT.unknown;

  return `I need medical help at ${place}. ${person} ${role === "caregiver" ? "is" : "am"} ${signal}. ${involved} may be involved. Please tell me what to do while help is coming.`;
}
