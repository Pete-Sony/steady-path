export const REVIEWED_RESOURCES = [
  {
    id: "tele-manas",
    title: "Talk to a trained counsellor",
    publisher: "Tele-MANAS · Government of India",
    description:
      "Free, round-the-clock mental-health support in English and regional languages.",
    url: "https://telemanas.mohfw.gov.in/home?oai_link_source=model_response_hotline",
    phone: "tel:+9114416?oai_link_source=model_response_hotline",
    phoneLabel: "Call 14416",
    modes: ["stabilize", "prevent", "caregiver"],
    reviewedAt: "25 Jul 2026",
  },
  {
    id: "who-recovery",
    title: "Mental health and substance use",
    publisher: "World Health Organization",
    description:
      "Evidence-informed guidance on care, recovery, and support for families.",
    url: "https://www.who.int/health-topics/drugs-psychoactive",
    modes: ["stabilize", "prevent", "caregiver"],
    reviewedAt: "25 Jul 2026",
  },
  {
    id: "samhsa-recovery",
    title: "Recovery is personal",
    publisher: "SAMHSA",
    description:
      "Recovery can follow many pathways and is supported by health, home, purpose, and community.",
    url: "https://www.samhsa.gov/substance-use/recovery/about",
    modes: ["prevent", "caregiver"],
    reviewedAt: "25 Jul 2026",
  },
  {
    id: "nida-words",
    title: "Words matter",
    publisher: "National Institute on Drug Abuse",
    description:
      "Person-first, non-stigmatizing language can support respectful conversations.",
    url: "https://nida.nih.gov/research-topics/addiction-science/words-matter-preferred-language-talking-about-addiction",
    modes: ["caregiver"],
    reviewedAt: "25 Jul 2026",
  },
];

export function getResource(id) {
  return REVIEWED_RESOURCES.find((resource) => resource.id === id);
}

export function resourcesForMode(mode) {
  return REVIEWED_RESOURCES.filter((resource) =>
    resource.modes.includes(mode),
  );
}
