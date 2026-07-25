export const TRIGGERS = [
  ["social-pressure", "Social pressure", "A party, gathering, or someone offering"],
  ["stress", "Stress", "Pressure is building faster than usual"],
  ["conflict", "Conflict", "A hard conversation or tense relationship"],
  ["loneliness", "Loneliness", "Being alone feels harder today"],
  ["pain", "Pain", "Physical or emotional pain is present"],
  ["access", "Easy access", "A substance is nearby or easy to reach"],
];

export const SETTINGS = [
  ["social-event", "At a social event"],
  ["home", "At home"],
  ["work", "At work"],
  ["travel", "While travelling"],
  ["alone", "When I’m alone"],
  ["unknown", "It varies"],
];

export const RELATIONSHIPS = [
  ["trusted-person", "Trusted person"],
  ["family", "Family member"],
  ["friend", "Friend"],
  ["partner", "Partner"],
  ["peer", "Peer supporter"],
  ["professional", "Professional"],
];

export const SELF_BOUNDARIES = [
  ["stay-with-me", "No advice—just stay with me"],
  ["help-me-leave", "Help me leave the situation"],
  ["space-and-check", "Give me space, then check in"],
  ["keep-private", "Keep this private"],
];

export const CAREGIVER_BOUNDARIES = [
  ["listen", "Listen without arguing"],
  ["two-choices", "Offer two simple choices"],
  ["keep-distance", "Keep physical distance"],
  ["leave-if-unsafe", "End the conversation if unsafe"],
];

export const SUPPORT_PREFERENCES = [
  ["contact", "Contact someone", "Give me words to ask for support"],
  ["ground", "Ground myself", "Use one short concrete exercise"],
  ["move", "Change my space", "Create distance from pressure"],
  ["speak", "Hear the words", "Read my support script aloud"],
];

export const DANGER_OPTIONS = [
  ["not-waking", "Hard to wake or not responding"],
  ["trouble-breathing", "Not breathing normally"],
  ["seizure", "Seizure or collapse"],
  ["immediate-danger", "Immediate physical or self-harm danger"],
  ["not-sure", "I’m not sure"],
  ["none", "None of these"],
];

export const CAREGIVER_FACTS = [
  ["asking-for-help", "They are asking for help"],
  ["wants-space", "They want space"],
  ["agitated-responsive", "They are agitated but responsive"],
  ["possible-use", "They may have used a substance"],
];

export const CAREGIVER_REQUESTS = [
  ["listen", "Listen", "Stay present without trying to fix everything"],
  ["offer-help", "Offer help", "Give one low-pressure choice"],
  ["set-boundary", "Set a boundary", "Be caring and clear about your limit"],
  ["find-care", "Find care", "Open a reviewed human-support option"],
];

export const TONES = [
  ["warm", "Warm"],
  ["direct", "Direct"],
  ["minimal", "Minimal"],
];

export const EMPTY_CONTEXT = {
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
