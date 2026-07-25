import { describe, expect, it } from "vitest";
import {
  resourceAllowedForContext,
  resourcesForRoute,
} from "../src/domain/resources.js";
import {
  reconcileSafety,
  scanTranscriptForDanger,
} from "../src/domain/safety.js";
import { contextSchema, planRecordSchema } from "../src/domain/schemas.js";

const preventionContext = {
  schemaVersion: "2.0",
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
  tone: "warm",
  voiceSummary: "",
  transcriptReviewed: false,
  transcriptDangerConfirmed: "not-asked",
  observableFacts: [],
  requestedSupport: "",
};

describe("voice and tap reconciliation", () => {
  it.each([
    ["They will not wake up", "not-waking"],
    ["Their breathing is slow", "trouble-breathing"],
    ["They collapsed and had a seizure", "seizure"],
    ["I am afraid they may hit me", "immediate-danger"],
  ])("finds observable danger in %s", (transcript, expected) => {
    expect(scanTranscriptForDanger(transcript)).toContain(expected);
  });

  it("requires fixed confirmation when transcript conflicts with a none tap", () => {
    expect(
      reconcileSafety({
        state: "stay-on-track",
        dangerSignal: "none",
        transcript: "They will not wake up.",
      }).route,
    ).toBe("confirm-transcript-danger");
  });

  it("keeps a reviewed dismissal out of the emergency route", () => {
    expect(
      reconcileSafety({
        state: "stay-on-track",
        dangerSignal: "none",
        transcript: "I said they would not wake me tomorrow.",
        transcriptDangerConfirmed: "dismissed",
      }).route,
    ).toBe("support");
  });
});

describe("route-restricted reviewed sources", () => {
  it("allows prevention evidence and rejects caregiver-only evidence", () => {
    expect(
      resourcesForRoute(preventionContext).map((resource) => resource.id),
    ).toContain("samhsa-recovery");
    expect(
      resourceAllowedForContext("nida-words", preventionContext),
    ).toBe(false);
  });

  it("allows caregiver communication evidence only on the caregiver route", () => {
    const caregiver = {
      ...preventionContext,
      role: "caregiver",
      intent: "caregiver",
      state: "start-conversation",
      boundary: "listen",
    };
    expect(resourceAllowedForContext("nida-words", caregiver)).toBe(true);
    expect(resourceAllowedForContext("samhsa-recovery", caregiver)).toBe(false);
  });
});

describe("shared contracts", () => {
  it("normalizes optional safe defaults in one schema", () => {
    const parsed = contextSchema.parse({
      role: "self",
      intent: "plan",
      state: "stay-on-track",
      dangerSignal: "none",
    });
    expect(parsed.tone).toBe("warm");
    expect(parsed.voiceSummary).toBe("");
  });

  it("rejects plans with raw transcript fields outside context", () => {
    const candidate = {
      version: 2,
      id: "plan-123456",
      title: "A steady plan",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      context: preventionContext,
      intervention: {
        mode: "prevent",
        title: "A steady plan",
        nowSteps: ["Move away.", "Call support.", "Wait ten minutes."],
        sayThis: "Please stay with me.",
        explanation: "This reduces decisions.",
        resourceIds: ["samhsa-recovery"],
        followUp: { label: "Review in ten minutes", afterMinutes: 10 },
        rehearsal: {
          cue: "Pressure starts.",
          prompt: "What comes first?",
          saferChoice: "Move away.",
          pressureChoice: "Stay near pressure.",
          nextPrompt: "Practise once.",
        },
        personalization: [
          { field: "trigger", effect: "Uses the trigger." },
          { field: "setting", effect: "Fits the setting." },
          { field: "boundary", effect: "Keeps the boundary." },
        ],
      },
      rawTranscript: "sensitive",
    };
    expect(planRecordSchema.safeParse(candidate).success).toBe(false);
  });
});
