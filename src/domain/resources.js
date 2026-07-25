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
    allowedRoutes: ["help-now", "caregiver"],
    allowedRoles: ["self", "caregiver"],
    jurisdiction: "IN",
    claimIds: ["human-support"],
    status: "approved",
    reviewedAt: "25 Jul 2026",
    recheckAt: "2027-01-25",
  },
  {
    id: "who-recovery",
    title: "Mental health and substance use",
    publisher: "World Health Organization",
    description:
      "Evidence-informed guidance on care, recovery, and support for families.",
    url: "https://www.who.int/health-topics/drugs-psychoactive",
    allowedRoutes: ["plan", "rehearse", "help-now", "caregiver"],
    allowedRoles: ["self", "caregiver"],
    jurisdiction: "GLOBAL",
    claimIds: ["person-centred-recovery"],
    status: "approved",
    reviewedAt: "25 Jul 2026",
    recheckAt: "2027-01-25",
  },
  {
    id: "samhsa-recovery",
    title: "Recovery is personal",
    publisher: "SAMHSA",
    description:
      "Recovery can follow many pathways and is supported by health, home, purpose, and community.",
    url: "https://www.samhsa.gov/substance-use/recovery/about",
    allowedRoutes: ["plan", "rehearse"],
    allowedRoles: ["self"],
    jurisdiction: "GLOBAL",
    claimIds: ["recovery-pathways"],
    status: "approved",
    reviewedAt: "25 Jul 2026",
    recheckAt: "2027-01-25",
  },
  {
    id: "nida-words",
    title: "Words matter",
    publisher: "National Institute on Drug Abuse",
    description:
      "Person-first, non-stigmatizing language can support respectful conversations.",
    url: "https://nida.nih.gov/research-topics/addiction-science/words-matter-preferred-language-talking-about-addiction",
    allowedRoutes: ["caregiver"],
    allowedRoles: ["caregiver"],
    jurisdiction: "GLOBAL",
    claimIds: ["non-stigmatizing-language"],
    status: "approved",
    reviewedAt: "25 Jul 2026",
    recheckAt: "2027-01-25",
  },
];

export function getResource(id) {
  return REVIEWED_RESOURCES.find((resource) => resource.id === id);
}

export function resourcesForRoute({
  intent,
  role,
  jurisdiction = "IN",
  now = new Date(),
}) {
  return REVIEWED_RESOURCES.filter((resource) => {
    const approved = resource.status === "approved";
    const routeAllowed = resource.allowedRoutes.includes(intent);
    const roleAllowed = resource.allowedRoles.includes(role);
    const jurisdictionAllowed =
      resource.jurisdiction === "GLOBAL" ||
      resource.jurisdiction === jurisdiction;
    const current = new Date(resource.recheckAt) >= now;
    return approved && routeAllowed && roleAllowed && jurisdictionAllowed && current;
  });
}

export function resourceAllowedForContext(id, context) {
  return resourcesForRoute(context).some((resource) => resource.id === id);
}

export function resourcesForMode(mode) {
  const intent =
    mode === "prevent" ? "plan" : mode === "caregiver" ? "caregiver" : "help-now";
  const role = mode === "caregiver" ? "caregiver" : "self";
  return resourcesForRoute({ intent, role });
}
