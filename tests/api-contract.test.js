import { describe, expect, it } from "vitest";
import {
  isValidContext,
  requiresEmergencyRoute,
  validateGeneratedIntervention,
} from "../api/intervention.js";

const context = {
  role: "self",
  intent: "plan",
  state: "stay-on-track",
  dangerSignal: "none",
  substance: "unknown",
  alone: "unknown",
  supportPreference: "contact",
  trigger: "stress",
  situation: "home",
};

const validOutput = {
  mode: "prevent",
  title: "Prepare one steady choice",
  nowSteps: [
    "Notice the first sign that pressure is building.",
    "Move to the place you selected.",
    "Contact one trusted person before another decision.",
  ],
  sayThis:
    "Pressure is building. Please stay with me while I use the plan I made.",
  explanation:
    "A prepared action can reduce decisions during a harder moment.",
  resourceIds: ["samhsa-recovery"],
  followUp: {
    label: "Review this plan in 10 minutes",
    afterMinutes: 10,
  },
  rehearsal: {
    cue: "You notice social pressure starting to build.",
    prompt: "Which first move protects your next choice?",
    saferChoice: "Call a trusted person and ask them to stay with you.",
    pressureChoice: "Stay with the pressure and decide later.",
    nextPrompt: "Practice the support line once in your own voice.",
  },
};

describe("server request contract", () => {
  it("accepts the typed prevention context", () => {
    expect(isValidContext(context)).toBe(true);
  });

  it("rejects unsupported enum values", () => {
    expect(isValidContext({ ...context, role: "administrator" })).toBe(false);
  });

  it("rechecks emergency routing on the server", () => {
    expect(
      requiresEmergencyRoute({
        ...context,
        dangerSignal: "trouble-breathing",
      }),
    ).toBe(true);
    expect(
      requiresEmergencyRoute({
        ...context,
        state: "worried-after-use",
        dangerSignal: "not-sure",
      }),
    ).toBe(true);
  });
});

describe("server response contract", () => {
  it("accepts a bounded, allowlisted response", () => {
    expect(validateGeneratedIntervention(validOutput)).toBe(true);
  });

  it("rejects extra fields and invented confidence", () => {
    expect(
      validateGeneratedIntervention({
        ...validOutput,
        confidence: 0.98,
      }),
    ).toBe(false);
  });

  it("rejects coercive, stigmatizing, or falsely completed actions", () => {
    expect(
      validateGeneratedIntervention({
        ...validOutput,
        sayThis: "The message was sent. You are safe.",
      }),
    ).toBe(false);
  });
});
