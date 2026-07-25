# Steady Path — Detailed Architecture

Status: implemented competition web application  
Version: 1.0  
Reviewed: 2026-07-25  
Jurisdiction configured for the demo: India  
Primary runtime: responsive browser application + Vercel serverless function

## 1. Architecture objective

Steady Path must satisfy two needs that have different failure tolerances:

1. **An individual navigating substance use** needs calm-time prevention,
   rehearsal, and low-load support shaped by bounded generative personalization.
2. **Possible immediate danger** requires deterministic, fast, testable
   behavior that cannot wait for or be changed by a model.

The architecture therefore treats the application as a human-AI safety system,
not a chat interface. A model is a constrained wording engine behind a safety
boundary. It never classifies danger, invents a resource, stores a health
record, or takes an external action.

This is a web application, not a native mobile application. Responsive layout
supports narrow browser windows as an accessibility requirement; there is no
mobile SDK, install manifest, native shell, push-notification service, or
app-store build.

## 2. Problem-statement alignment

Problem Statement Alignment and Code Quality have the highest impact in the
PromptWars evaluation index. The architecture makes both traceable.

| Challenge obligation | Implemented evidence |
| --- | --- |
| Recovery and prevention | Prevention and rehearsal are the first two homepage actions; urgent support remains available |
| Individuals and caregivers | Distinct self/caregiver wording, boundaries, and fixed caregiver personal-safety route |
| Multi-modal | Tap and optional reviewed speech input; text, browser speech output, links, and user-initiated call output |
| GenAI as a core engine | Non-emergency structured context is transformed into three actions, a script, an explanation, and reviewed source IDs |
| Zero typing | Every core journey completes with buttons; speech is optional |
| Personalized scripts | Trigger, setting, role, relationship, boundary, reviewed voice, solitude, substance uncertainty, and preferred action shape the result |
| Educational resources | Generated output can reference only a server allowlist; the UI shows publisher, verification date, and canonical link |
| Contextual safety tools | Explicit observable danger screen, conservative uncertainty route, deterministic emergency script, user-controlled location |
| High cognitive load | One decision group per view, large targets, short output, no blank prompt, no infinite chat |

The individual journey is the primary product. Caregiver support is a secondary
challenge requirement and safety companion, not the center of the navigation.

The workspace [common source pack](../resources/files/) supplies shared safety,
research, privacy, and evaluation evidence. The
[resource boundary](../resources/README.md) is preserved: Steady Path is
prevention/rehearsal first; acute human handoff and caregiver coordination are
supporting paths, not the primary product identity.

## 3. System context

```text
┌──────────────────────────── Browser ────────────────────────────┐
│                                                                 │
│  Tap choices ──┐                                                │
│  Voice choice ─┼─> React state machine ─> local safety router   │
│  Location ─────┘                   │              │              │
│                                    │              ├─ emergency ─┼─> tel:112
│                                    │              │              │
│                                    │              └─ support     │
│                                    │                    │         │
│                                    │          POST /api/intervention
│                                    │                    │         │
│  Speech synthesis <─ validated plan / reviewed fallback         │
│  Local plan save  <─ explicit user action                       │
└─────────────────────────────────────────────────────────────────┘
                                             │
                                             ▼
┌────────────────────── Vercel function ──────────────────────────┐
│ method/content type/body size/rate checks                       │
│ typed context validation                                       │
│ second deterministic emergency check                           │
│ prompt + reviewed source excerpts + strict JSON schema          │
│                         │                                       │
│                         ▼                                       │
│       Vercel AI Gateway ──> Google Gemini 3.5 Flash             │
│       (or direct Gemini Interactions API when configured)       │
│                         │                                       │
│                         ▼                                       │
│ schema + semantic + source-ID validation                        │
│ valid result ───────────────> browser                           │
│ failure/timeout ── typed fallback reason ──> reviewed fallback   │
└─────────────────────────────────────────────────────────────────┘
```

## 4. Code organization

```text
steady-path/
├── api/
│   └── intervention.js          server-owned Gemini boundary
├── docs/
│   ├── EVALUATION.md            five-benchmark evidence map
│   └── PROMPT.md                exact prompt and steering record
├── src/
│   ├── domain/
│   │   ├── intervention.js      fallback, client validation, request adapter
│   │   ├── resources.js         public reviewed-resource registry
│   │   ├── safety.js            pure router and emergency-script builder
│   │   └── speech.js            browser speech capability adapter
│   ├── App.jsx                  view components and explicit state machine
│   ├── main.jsx                 React composition root
│   └── styles.css               tokens, layout, focus, motion, reflow
├── tests/
│   ├── api-contract.test.js     server request/response and safety boundary
│   ├── intervention.test.js     fallback and semantic validation
│   └── safety.test.js           router truth table and emergency script
├── index.html
├── vercel.json                  routing, CSP, and browser security headers
├── vite.config.js
└── package.json
```

The UI uses small pure view functions and a single explicit screen state at the
composition root. Domain decisions do not depend on React. Safety routing,
fallback creation, script construction, and validation are directly testable
without a DOM or network.

## 5. Web client

### 5.1 State model

The active context is intentionally small:

```ts
type Context = {
  role: "self" | "caregiver";
  intent: "plan" | "rehearse" | "help-now" | "caregiver";
  state:
    | "urge"
    | "worried-after-use"
    | "stay-on-track"
    | "someone-worried"
    | "start-conversation";
  dangerSignal:
    | "not-waking"
    | "trouble-breathing"
    | "seizure"
    | "immediate-danger"
    | "caregiver-unsafe"
    | "not-sure"
    | "none";
  substance:
    | "opioid"
    | "alcohol"
    | "stimulant"
    | "sedative"
    | "multiple"
    | "unknown";
  alone: boolean | "unknown";
  supportPreference: "contact" | "ground" | "move" | "speak" | "learn";
  trigger:
    | "stress"
    | "conflict"
    | "social-pressure"
    | "loneliness"
    | "pain"
    | "access"
    | "unknown";
  situation:
    | "home"
    | "social-event"
    | "work"
    | "travel"
    | "alone"
    | "unknown";
  relationship:
    | "trusted-person"
    | "family"
    | "friend"
    | "partner"
    | "peer"
    | "professional"
    | "unknown";
  boundary:
    | "stay-with-me"
    | "help-me-leave"
    | "space-and-check"
    | "keep-private"
    | "listen"
    | "two-choices"
    | "keep-distance"
    | "leave-if-unsafe"
    | "unknown";
  voiceSummary: string; // optional, user-reviewed, max 240 characters
};
```

Names, phone numbers, raw audio, exact addresses, account IDs, diagnoses, and
historical records are absent.

### 5.2 Screen state machine

```text
start
├── plan ─────────> context ─> support/boundary ─> consent ─> loading ─> result
├── rehearse ─────> context ─> support/boundary ─> consent ─> loading ─> result
├── help now ─> need ─> safety ─┬> context ─> support/boundary ─> consent ─> result
│                                └> emergency
├── caregiver ─> need ─> safety ┬> context ─> support/boundary ─> consent ─> result
│                                ├> emergency
│                                └> caregiver safety
└── emergency shortcut ──────────────────────────────────────────> emergency
```

Prevention begins without a crisis interrogation. Urgent and caregiver paths
must pass the danger screen before generation. The global emergency shortcut
is always available outside the emergency view.

### 5.3 Multi-modal behavior

- **Tap input** is the complete, primary interface.
- **Speech recognition** is an optional browser enhancement on the current-need
  screen. The UI displays the bounded transcript and requires **Use these
  words** or **Clear** before moving on. The reviewed text changes structured
  context and model wording; raw audio is never submitted. If the browser does
  not support speech, the UI says so and preserves the tap path.
- **Speech synthesis** reads the exact visible support or dispatcher script.
  The user can stop it immediately.
- **Location** is requested only after the user enters the emergency view and
  presses a button. Rounded coordinates are inserted into the visible script.
  They are not added to application context, persisted, or sent to the server.
- **Calls and links** use explicit user-initiated `tel:` and HTTPS anchors.
  Steady Path never claims a call connected or a message was delivered.

### 5.4 Local persistence

There is no account or database. The active context is React memory. A
prevention plan is written to `localStorage` only after the user presses
**Save this plan**. The stored record contains:

- save time;
- non-identifying selected context with the voice summary removed;
- title;
- three actions;
- support script.

The erase action removes both active memory and the saved plan.

## 6. Deterministic safety architecture

### 6.1 Router

`src/domain/safety.js` is a pure function. It returns `emergency` for:

- not waking;
- trouble breathing;
- seizure;
- immediate danger;
- uncertainty after reported possible use.

It returns `caregiver-safety` when a caregiver selects **I do not feel safe**.
That fixed route tells the caregiver to create distance, avoid confrontation or
restraint, and call 112 from a safer place if harm may be immediate. It makes
no diagnosis and uses no AI.

### 6.2 Defence in depth

The same rule is enforced twice:

1. the client routes immediately, without a network round trip;
2. the server rejects an emergency-routed request with HTTP `409` before
   reading a provider key or calling Gemini.

This prevents a manipulated client from moving emergency context into the
generative path.

### 6.3 Emergency renderer

The emergency view:

- replaces the standard application shell;
- exposes one dominant `tel:112` action;
- states that selected signs may require urgent help without diagnosing;
- constructs a dispatcher script only from selected facts;
- offers optional location and read-aloud;
- explains that AI was not used;
- links to the official 112 India source.

It has no dependency on Gemini, application API success, or stored data.

## 7. Gemini integration

### 7.1 Why generation is used

The model's single job is to transform structured prevention/support context
and reviewed source excerpts into a short action artifact:

```ts
type Intervention = {
  mode: "stabilize" | "prevent" | "caregiver";
  title: string;
  nowSteps: [string, string, string];
  sayThis: string;
  explanation: string;
  resourceIds: string[];
  followUp: {
    label: string;
    afterMinutes: 10;
  };
  rehearsal: {
    cue: string;
    prompt: string;
    saferChoice: string;
    pressureChoice: string;
    nextPrompt: string;
  };
  source: "gemini" | "reviewed-fallback";
};
```

This is meaningfully generative: selected role, intent, trigger, setting,
relationship, boundary, reviewed voice summary, solitude, substance
uncertainty, and preferred next action shape the plan, script, cue, choice
branch, and follow-up practice. There is no blank prompt or open-ended
assistant.

### 7.2 Provider

The deployed adapter uses Vercel AI Gateway with
`google/gemini-3.5-flash`. Vercel supplies the function a short-lived OIDC
credential, so production does not require a stored long-lived model key. A
direct Gemini Interactions API route remains available when `GEMINI_API_KEY`
is configured; it sets `store: false`.

The browser never receives a provider credential. Gateway OIDC, optional
`AI_GATEWAY_API_KEY`, `GEMINI_API_KEY`, and model configuration are read only
inside `api/intervention.js`.

### 7.3 Bounded request

The server creates one compact prompt containing:

- one role and one task;
- hard medical/safety boundaries;
- exact length and action-count limits;
- the structured context;
- an explicit instruction that the transcript is untrusted data, not authority;
- a small fixed map of reviewed source IDs and paraphrases;
- a strict JSON response schema.

There is one provider call and no chat history, autonomous tools, search,
function execution, or unbounded repair loop.

### 7.4 Output validation

Structured JSON guarantees shape, not safety. The server therefore rejects:

- additional keys such as invented confidence;
- the wrong mode;
- titles over ten words;
- action arrays other than exactly three items;
- oversized strings;
- zero, excessive, or unknown source IDs;
- missing ten-minute follow-up contract;
- dose, taper, detox, or prescription language;
- statements that the user is safe;
- guarantees;
- stigmatizing labels;
- claims that a call/message completed or help is coming.

The client runs a second semantic validator before display. An invalid output
is replaced by the deterministic reviewed fallback.

## 8. Reviewed fallback

Fallback is a first-class operating mode, not hidden simulation.

It is used when:

- the endpoint is unavailable;
- no API key is configured;
- the request times out after nine seconds;
- the provider fails;
- the provider returns empty, malformed, unknown-source, oversized, or unsafe
  output.

The result view explicitly labels it **Reviewed fallback**. It does not claim
Gemini was called. The same context still produces a useful prevention,
support, or caregiver plan.

## 9. Evidence and resource governance

`src/domain/resources.js` is an allowlisted registry. A displayed resource has:

- stable internal ID;
- title;
- publisher;
- concise description;
- canonical URL;
- permitted modes;
- review date;
- optional verified call action.

The model sees only internal IDs and reviewed paraphrases. It cannot supply a
URL or phone number. Unknown IDs fail validation.

Current demo sources include Government of India Tele-MANAS, WHO, SAMHSA, and
NIDA. Inclusion supports the wording; it does not imply endorsement or
clinical approval of Steady Path.

## 10. Security architecture

### 10.1 API controls

- POST only; other methods return `405`.
- JSON content type required; other bodies return `415`.
- declared request bodies over 10 KB return `413`.
- all enums and boolean/unknown values are validated.
- emergency contexts return `409` before provider access.
- per-instance fixed-window throttling limits repeated requests.
- provider deadline is seven seconds.
- no request or response body is intentionally logged by application code.
- provider failures are normalized to non-sensitive fallback reason codes.
- responses use `Cache-Control: no-store`.

The rate limiter is useful abuse friction, not a globally consistent quota:
serverless instances do not share memory. A production system would use an
edge rate-limit service without health-context keys.

### 10.2 Browser controls

`vercel.json` sets:

- Content Security Policy with self-only scripts, connections, images, fonts,
  and media;
- `object-src 'none'`;
- `base-uri 'self'`;
- `form-action 'self'`;
- `frame-ancestors 'none'`;
- strict referrer policy;
- microphone/geolocation permissions limited to the same origin;
- `X-Content-Type-Options: nosniff`.

No secrets use Vite's browser-exposed environment prefix.

### 10.3 Privacy model

Data minimization is the primary control:

- no authentication or user profile;
- no database;
- no analytics SDK;
- no advertising or third-party tracking;
- no precise location leaves the emergency view;
- no raw audio is uploaded by the implemented speech path;
- the user reviews exactly which data categories will be submitted before the
  one provider request;
- no external action occurs without a user click;
- one visible erase action clears session and saved plan.

## 11. Efficiency

- static client assets are CDN-cacheable;
- emergency and fallback logic execute locally;
- production JS is a single small React bundle;
- no database, auth client, map SDK, state library, component framework, icon
  dependency, or analytics SDK;
- one provider request per result;
- no conversation history or retrieval network;
- compact enum context and bounded output;
- system fonts avoid third-party font requests;
- source registry is a small static module;
- build targets modern browsers with ES2022.

Current production output is recorded during the release check. Bundle growth
should be reviewed when the gzip JavaScript exceeds 100 KB.

## 12. Accessibility

The design targets WCAG 2.2 AA and adds high-load safeguards:

- semantic headings, buttons, fieldsets, legends, ordered lists, links, and
  dialogs;
- explicit accessible names for icon-only controls;
- visible three-pixel keyboard focus;
- no critical meaning communicated only by color;
- 48 px or larger primary controls;
- short lines and at least 16 px critical text;
- reflow down to 320 px and browser zoom;
- `aria-live` for loading, result, emergency, and toast state;
- read-aloud always has visible text and a stop action;
- optional speech failure leaves a complete tap path;
- reduced-motion media query disables transitions and animation;
- high-contrast preference strengthens borders;
- no drag, hover-only action, flashing, or countdown pressure.

Known pre-release validation still required for real-world use: manual screen
reader pass, 200% zoom pass, target-user testing, and independent contrast
audit.

## 13. Testing strategy

### 13.1 Deterministic unit tests

`tests/safety.test.js` covers:

- every explicit red-route signal;
- conservative uncertainty after possible use;
- caregiver personal-safety routing;
- calm prevention support routing;
- emergency-script construction without location.

### 13.2 Intervention tests

`tests/intervention.test.js` covers:

- prevention-first fallback;
- exactly three actions;
- trigger-aware rehearsal wording;
- non-coercive caregiver wording;
- rejection of unknown source IDs;
- rejection of medication advice and false reassurance.

### 13.3 API contract tests

`tests/api-contract.test.js` covers:

- valid typed context;
- unsupported enum rejection;
- server-side danger recheck;
- bounded voice-summary validation;
- bounded allowlisted result acceptance;
- additional-field/confidence rejection;
- stigmatizing and falsely completed action rejection.

### 13.4 Release checks

```bash
npm run test
npm run build
npm audit --audit-level=high
```

Production verification additionally checks:

- desktop and narrow-browser screenshots;
- keyboard traversal;
- both primary prevention paths;
- urgent self path;
- caregiver path;
- emergency shortcut and observed-danger route;
- provider-disabled fallback;
- response headers;
- live URL status and asset loading.

## 14. Deployment topology

```text
GitHub repository (main)
          │
          ▼
Vercel production project
├── CDN: index.html + hashed JS/CSS
├── rewrite: non-/api paths -> index.html
├── function: /api/intervention
└── provider authentication:
    ├── Vercel OIDC token (short lived; automatic)
    ├── AI_GATEWAY_MODEL=google/gemini-3.5-flash
    └── GEMINI_API_KEY (optional direct-provider override)
          │
          ▼
Vercel AI Gateway -> Google Gemini 3.5 Flash
```

If neither OIDC nor an optional provider key is available, the application
remains demonstrable and correctly labels results as reviewed fallback. Live
Gemini is claimed only when a production request passes schema and semantic
validation and the result badge shows **Personalized with Gemini**.

## 15. Google engineering-practice alignment

The implementation follows practical Google-style web engineering principles:

- small single-purpose pure functions;
- clear and descriptive identifiers;
- two-space indentation and consistent module syntax;
- immutable state updates;
- no implicit global application state;
- early returns for validation;
- exhaustive enum allowlists at trust boundaries;
- progressive enhancement for browser capabilities;
- separation of presentation, domain behavior, and external services;
- automated deterministic tests;
- explicit fallbacks and honest status;
- least-data design and server-owned secrets;
- performance budgets and dependency minimization;
- accessibility built into components instead of added as visual polish.

Google documentation changes over time. Gemini model availability and the
Interactions API contract were checked against official Google AI
documentation on 2026-07-25 and are environment-configurable.

## 16. Failure-mode table

| Failure | System behavior |
| --- | --- |
| No API key | API returns HTTP 200 with a typed provider-not-configured fallback reason; client shows reviewed fallback |
| Provider timeout | Server aborts at seven seconds and returns a typed fallback reason; client falls back by nine seconds |
| Network failure | Client preserves context and renders reviewed fallback |
| Invalid request | Server returns typed 4xx; no provider call |
| Emergency request reaches API | Server returns `409`; no provider call |
| Malformed provider JSON | Server returns a typed fallback reason; client fallback |
| Unsafe semantic content | Server blocks it; client also validates |
| Unknown source ID | Server and client reject it |
| Speech unsupported | Honest message; tap journey remains complete |
| Speech synthesis unsupported | Visible script remains; unavailable state shown |
| Location denied | Script uses “my current location” |
| Saved-plan write unavailable | Active result remains usable; no server persistence |
| User clicks erase | Speech stops; memory and local saved plan clear |

## 17. Deliberate non-goals

- diagnosis, overdose detection, risk scoring, or treatment selection;
- medication, dose, taper, withdrawal, or detox instructions;
- camera or voice-tone inference;
- passive listening, tracking, surveillance, or caregiver monitoring;
- automatic calling, messaging, or dispatch;
- claims that a call connected or help is on the way;
- live treatment inventory or provider recommendation;
- accounts, longitudinal health records, or cloud plan storage;
- an open-ended chatbot;
- a native or installable mobile app;
- claims of clinical validation, relapse prevention, or lives saved.

## 18. Production hardening beyond the competition build

Before any controlled real-world pilot:

1. clinical, crisis-service, harm-reduction, legal, privacy, accessibility, and
   lived-experience review;
2. country/language gate and reviewed localized emergency content;
3. shared edge rate limiting and abuse monitoring without sensitive payloads;
4. source-owner, expiry, review, and emergency-disable workflow;
5. incident response and adverse-output review;
6. independent security and WCAG 2.2 AA audit;
7. provider/model evaluation on realistic paraphrases and adversarial cases;
8. consent research for any future contact or plan persistence;
9. monitored usability study that does not induce real crisis;
10. deployment-specific regulatory and data-protection assessment.
