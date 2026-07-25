import { describe, expect, it } from "vitest";
import {
  createFallbackIntervention,
  validateIntervention,
} from "../src/domain/intervention.js";

const planContext = {
  role: "self",
  intent: "plan",
  state: "stay-on-track",
  dangerSignal: "none",
  substance: "unknown",
  alone: "unknown",
  supportPreference: "contact",
  trigger: "social-pressure",
  situation: "social-event",
  relationship: "trusted-person",
  boundary: "stay-with-me",
  voiceSummary: "",
};

describe("reviewed fallback", () => {
  it("creates a prevention-first plan with exactly three actions", () => {
    const intervention = createFallbackIntervention(planContext);
    expect(intervention.mode).toBe("prevent");
    expect(intervention.nowSteps).toHaveLength(3);
    expect(intervention.sayThis).toContain("social pressure");
    expect(intervention.rehearsal.cue).toContain("social pressure");
    expect(intervention.source).toBe("reviewed-fallback");
    expect(validateIntervention(intervention)).toBe(true);
  });

  it("creates a non-coercive caregiver script", () => {
    const intervention = createFallbackIntervention({
      ...planContext,
      role: "caregiver",
      intent: "caregiver",
      state: "start-conversation",
      relationship: "family",
      boundary: "listen",
    });
    expect(intervention.mode).toBe("caregiver");
    expect(intervention.sayThis).toContain("not going to argue or judge");
    expect(intervention.sayThis).toContain("listen without arguing");
  });
});

describe("client semantic validation", () => {
  it("rejects unknown resource identifiers", () => {
    const candidate = createFallbackIntervention(planContext);
    candidate.resourceIds = ["invented-service"];
    expect(validateIntervention(candidate)).toBe(false);
  });

  it("rejects medication instructions and false reassurance", () => {
    const candidate = createFallbackIntervention(planContext);
    candidate.nowSteps[0] = "Take this dose. You are safe.";
    expect(validateIntervention(candidate)).toBe(false);
  });
});
