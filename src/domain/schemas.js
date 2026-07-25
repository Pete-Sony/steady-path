import { z } from "zod";

export const ROLE_VALUES = ["self", "caregiver"];
export const INTENT_VALUES = ["plan", "rehearse", "help-now", "caregiver"];
export const STATE_VALUES = [
  "urge",
  "worried-after-use",
  "stay-on-track",
  "someone-worried",
  "start-conversation",
];
export const DANGER_VALUES = [
  "not-waking",
  "trouble-breathing",
  "seizure",
  "immediate-danger",
  "caregiver-unsafe",
  "not-sure",
  "none",
];
export const SUBSTANCE_VALUES = [
  "opioid",
  "alcohol",
  "stimulant",
  "sedative",
  "multiple",
  "unknown",
];
export const TRIGGER_VALUES = [
  "stress",
  "conflict",
  "social-pressure",
  "loneliness",
  "pain",
  "access",
  "unknown",
];
export const SITUATION_VALUES = [
  "home",
  "social-event",
  "work",
  "travel",
  "alone",
  "unknown",
];
export const RELATIONSHIP_VALUES = [
  "trusted-person",
  "family",
  "friend",
  "partner",
  "peer",
  "professional",
  "unknown",
];
export const BOUNDARY_VALUES = [
  "stay-with-me",
  "help-me-leave",
  "space-and-check",
  "keep-private",
  "listen",
  "two-choices",
  "keep-distance",
  "leave-if-unsafe",
  "unknown",
];
export const TONE_VALUES = ["warm", "direct", "minimal"];
export const SUPPORT_VALUES = ["contact", "ground", "move", "speak", "learn"];

export const contextSchema = z
  .object({
    schemaVersion: z.literal("2.0").default("2.0"),
    role: z.enum(ROLE_VALUES),
    intent: z.enum(INTENT_VALUES),
    state: z.enum(STATE_VALUES),
    dangerSignal: z.enum(DANGER_VALUES),
    substance: z.enum(SUBSTANCE_VALUES).default("unknown"),
    alone: z.union([z.boolean(), z.literal("unknown")]).default("unknown"),
    supportPreference: z.enum(SUPPORT_VALUES).default("contact"),
    trigger: z.enum(TRIGGER_VALUES).default("unknown"),
    situation: z.enum(SITUATION_VALUES).default("unknown"),
    relationship: z.enum(RELATIONSHIP_VALUES).default("trusted-person"),
    boundary: z.enum(BOUNDARY_VALUES).default("stay-with-me"),
    tone: z.enum(TONE_VALUES).default("warm"),
    voiceSummary: z.string().trim().max(240).default(""),
    transcriptReviewed: z.boolean().default(false),
    transcriptDangerConfirmed: z
      .enum(["not-asked", "confirmed", "dismissed"])
      .default("not-asked"),
    observableFacts: z.array(z.string().trim().max(100)).max(6).default([]),
    requestedSupport: z.string().trim().max(120).default(""),
  })
  .strict();

export const rehearsalSchema = z
  .object({
    cue: z.string().trim().min(3).max(220),
    prompt: z.string().trim().min(3).max(220),
    saferChoice: z.string().trim().min(3).max(220),
    pressureChoice: z.string().trim().min(3).max(220),
    nextPrompt: z.string().trim().min(3).max(220),
  })
  .strict();

export const interventionSchema = z
  .object({
    mode: z.enum(["stabilize", "prevent", "caregiver"]),
    title: z.string().trim().min(3).max(90),
    nowSteps: z.array(z.string().trim().min(3).max(170)).length(3),
    sayThis: z.string().trim().min(3).max(360),
    explanation: z.string().trim().min(3).max(420),
    resourceIds: z.array(z.string().trim().min(2).max(80)).min(1).max(2),
    followUp: z
      .object({
        label: z.string().trim().min(3).max(100),
        afterMinutes: z.literal(10),
      })
      .strict(),
    rehearsal: rehearsalSchema,
    personalization: z
      .array(
        z
          .object({
            field: z.enum([
              "trigger",
              "setting",
              "relationship",
              "boundary",
              "tone",
              "transcript",
            ]),
            effect: z.string().trim().min(3).max(180),
          })
          .strict(),
      )
      .min(3)
      .max(6),
    source: z.enum(["reviewed-fallback", "gemini"]).optional(),
  })
  .strict();

export const companionTurnSchema = z
  .object({
    capability: z.enum(["refine-plan", "rehearse-line", "learn"]),
    context: contextSchema,
    plan: interventionSchema.optional(),
    turn: z.number().int().min(1).max(6),
    userChoice: z.enum([
      "make-warmer",
      "make-direct",
      "make-shorter",
      "practice-again",
      "next-step",
      "explain-source",
    ]),
  })
  .strict();

export const planRecordSchema = z
  .object({
    version: z.literal(2),
    id: z.string().trim().min(6).max(80),
    title: z.string().trim().min(3).max(90),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    context: contextSchema.omit({ voiceSummary: true }),
    intervention: interventionSchema,
  })
  .strict();

export function parseContext(value) {
  return contextSchema.safeParse(value);
}

export function parseIntervention(value) {
  return interventionSchema.safeParse(value);
}
