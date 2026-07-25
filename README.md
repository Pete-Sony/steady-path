# Steady Path

Steady Path is a prevention-and-rehearsal-first web application for adults
navigating substance-use recovery and the people who support them. It turns a
small set of tap choices into a short plan, words the user can rehearse or hear,
and one reviewed source.

This is a browser-based web application. It is **not** a native mobile app and
does not include app-store packaging, an install manifest, or platform-specific
mobile code.

## Why this product

The challenge asks for a multi-modal, GenAI-powered recovery and prevention
platform for individuals and caregivers, with zero-typing interventions,
personalized scripts, reviewed educational resources, and contextual safety
tools when cognitive load is high.

Steady Path's distinctive answer is to prepare before pressure:

1. **Make a steady plan** — identify a likely trigger and setting.
2. **Rehearse a hard moment** — practice an implementation intention and
   support script.
3. **Use it under pressure** — hear the script, follow three bounded actions,
   and use a ten-minute pause.
4. **Escalate predictably** — observable danger signs bypass AI and open a
   fixed 112 route.

Urgent self-support and caregiver journeys remain available, but the flagship
experience is prevention and rehearsal rather than a renamed crisis app.

## Implemented

- prevention and rehearsal as the primary entry paths;
- interactive two-choice rehearsal with a practiced support line;
- tap-only self and caregiver flows;
- optional browser speech recognition with an honest unsupported state;
- deterministic danger routing before generation;
- full-screen India 112 emergency route with a user-initiated call;
- optional geolocation used only inside the visible call script;
- browser read-aloud with an immediate stop control;
- server-only Gemini 3.5 Flash integration through a bounded JSON contract;
- server and client semantic validation;
- allowlisted, reviewed resources;
- deterministic reviewed fallback when Gemini is unavailable;
- device-only prevention-plan save and one-action erase;
- saved-plan activation that repeats the current danger check before opening;
- keyboard focus, semantic controls, reflow, and reduced-motion handling;
- Content Security Policy and other production security headers;
- focused safety, fallback, input, and output-contract tests.

## Local setup

Requirements:

- Node.js 24 or a current supported Node.js release;
- npm;
- optional Gemini API key for live generation.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Vite serves the web interface at `http://localhost:4173`. The plain Vite
development server does not execute the Vercel API function. Without that
function or without a key, the client intentionally displays the reviewed
fallback. Use `vercel dev` when testing the local serverless endpoint.

## Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | No | Enables live server-side personalization |
| `GEMINI_MODEL` | No | Defaults to the pinned stable `gemini-3.5-flash` |

No provider key is exposed through a `VITE_` variable or browser bundle.

## Verification

```bash
npm run check
npm audit --audit-level=high
```

`npm run check` runs deterministic unit/contract tests and a production build.

## Architecture

The complete system design, contracts, failure behavior, security model,
deployment topology, and benchmark mapping are in
[Architecture.md](./Architecture.md).

The benchmark evidence checklist is in
[docs/EVALUATION.md](./docs/EVALUATION.md), and the exact bounded model prompt
is preserved in [docs/PROMPT.md](./docs/PROMPT.md).

## Safety and release boundary

Steady Path is a research-informed competition prototype. It does not diagnose,
prescribe, provide detox or dosage guidance, contact anyone automatically, or
replace emergency or professional care. A real-world pilot would require
qualified clinical, legal, privacy, accessibility, and lived-experience review.
