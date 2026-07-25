import { describe, expect, it } from "vitest";
import {
  buildEmergencyScript,
  routeSafety,
} from "../src/domain/safety.js";

describe("deterministic safety routing", () => {
  it.each([
    "not-waking",
    "trouble-breathing",
    "seizure",
    "immediate-danger",
  ])("routes %s directly to emergency", (dangerSignal) => {
    expect(routeSafety({ state: "urge", dangerSignal })).toEqual({
      route: "emergency",
      reason: dangerSignal,
    });
  });

  it("routes uncertainty after possible use conservatively", () => {
    expect(
      routeSafety({
        state: "worried-after-use",
        dangerSignal: "not-sure",
      }).route,
    ).toBe("emergency");
  });

  it("keeps a calm prevention scenario on the support route", () => {
    expect(
      routeSafety({ state: "stay-on-track", dangerSignal: "none" }),
    ).toEqual({
      route: "support",
      reason: "no-reported-danger",
    });
  });

  it("routes caregiver fear to a fixed personal-safety route", () => {
    expect(
      routeSafety({
        state: "start-conversation",
        dangerSignal: "caregiver-unsafe",
      }),
    ).toEqual({
      route: "caregiver-safety",
      reason: "caregiver-unsafe",
    });
  });
});

describe("emergency script", () => {
  it("uses only user-selected facts and works without location", () => {
    expect(
      buildEmergencyScript({
        role: "caregiver",
        dangerSignal: "not-waking",
        substance: "unknown",
      }),
    ).toBe(
      "I need medical help at my current location. The person with me is not waking up. An unknown substance may be involved. Please tell me what to do while help is coming.",
    );
  });
});
