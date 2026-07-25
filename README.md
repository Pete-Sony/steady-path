# SteadyPath

**Status:** PromptWars implementation-ready decision brief; no application has
been built in this repository.

**Approach:** prevention through AI-generated rehearsal and prepared action
plans.

## Challenge

> Design and build a multi-modal, GenAI-powered recovery and prevention
> platform that supports individuals navigating substance use disorders and
> their caregivers. The solution must utilize generative AI as a core engine to
> provide zero-typing interventions, personalized emergency scripts, backed by
> educational resources, and contextual safety tools that empower users,
> families when cognitive load is highest.

## Product thesis

SteadyPath builds the high-load interface before the high-load moment. In a
calm session, an individual uses taps or voice to describe a likely situation.
Gemini converts it into a short rehearsal, an exit line, a trusted-person role,
a source-backed explanation, and a one-tap plan. When the situation occurs,
the person activates the prepared plan without typing.

This is not a relapse predictor or generic recovery journal. It is a
multimodal rehearsal engine whose output becomes a practical acute-support
interface.

## Users, pain, and outcome

### Primary user

An adult navigating substance use who can identify a recurring setting,
pressure, trigger, or difficult transition and wants to prepare while cognitive
load is manageable.

### Caregiver

A trusted adult who wants to rehearse a helpful response, understand their
role, and avoid shame, coercion, or panic.

### Costly pain

Safety plans are often long documents that disappear when attention narrows.
Generic reminders do not contain authentic language, and a person should not
need to reconstruct a plan while a craving or stressful situation is already
happening.

### Required outcome

The person leaves a calm-time session with:

1. one rehearsed high-risk situation;
2. a one-tap action plan;
3. words for leaving or asking for help;
4. a caregiver role and boundary;
5. a verified educational explanation; and
6. an always-available emergency route.

## Why GenAI is core

Gemini transforms an unstructured description of an upcoming situation into a
small branching rehearsal:

- recognize the user-stated cue without inferring diagnosis or risk;
- simulate two or three safe decision points;
- generate an exit sentence in the user’s selected tone;
- create an implementation intention: **If X happens, I will Y and ask Z**;
- generate a matching caregiver response and boundary;
- compress approved educational material into one relevant explanation; and
- convert the rehearsal into a compact activation card.

Static forms can store choices, but they cannot produce realistic, varied,
tone-aware rehearsal dialogue from a short voice description. The model is not
allowed to predict relapse, score a person, or create medical guidance.

## Complete journey

### Prevention and rehearsal journey

1. The individual chooses a situation such as social pressure, conflict, pain,
   loneliness, celebration, access, or another self-described context.
2. Large controls capture the goal: leave, contact support, create distance,
   stay connected, or prepare for professional help.
3. The user may add a short voice description.
4. A deterministic safety check removes any current emergency from the
   rehearsal path.
5. Gemini produces a two-minute spoken and visual rehearsal with no more than
   three decisions.
6. The user practices an exit line and chooses a caregiver/support response.
7. SteadyPath shows one source-backed micro-resource.
8. The resulting plan is reviewed and optionally stored on the device with a
   shared-device warning and one-tap erase.

### High-load activation journey

1. The user taps the prepared plan from the first screen.
2. SteadyPath asks only whether the prepared situation still fits and whether
   any observable danger sign is present.
3. If no emergency is reported, the interface shows the rehearsed action,
   reads the exit line, and prepares the caregiver request.
4. Optional voice can update the current setting; Gemini adapts wording while
   preserving the approved action and sources.
5. The user acts, contacts support, or opens the relevant human-help resource.

### Caregiver journey

The caregiver rehearses how to listen, offer a low-friction choice, maintain a
safe boundary, and respond if the situation changes. No shared account or
background monitoring is required. The individual decides what plan details
are shown or shared.

### Emergency journey

Observable danger immediately replaces the rehearsal with **Call 112 now** and
a fixed safe script. Prepared facts may fill known fields. Gemini may translate
or simplify confirmed wording after the action renders, but cannot change the
route or invent missing details.

## Problem-statement traceability

| Requirement | Judge-visible proof |
| --- | --- |
| Multi-modal | Tap/voice rehearsal input; visual branches, spoken role-play, and read-aloud activation |
| GenAI-powered | Gemini transforms a personal situation into a branching rehearsal and reusable action artifact |
| Recovery and prevention | Calm-time preparation becomes a one-tap acute intervention |
| Individuals and caregivers | Individual plan plus optional caregiver role, response, and safety boundary |
| Zero typing | Rehearsal and activation both complete with choices and optional voice |
| Personalized emergency scripts | Prepared confirmed facts plus current observations populate a fixed safe script; Gemini may adapt language only |
| Educational resources | Each rehearsal and activation cites an allowlisted, route-compatible source |
| Contextual safety tools | Current-state safety gate, plan activation, worsening escape action, and fixed emergency route |
| Highest cognitive load | The user recalls nothing: one tap reopens practiced language and the next action |

## Minimum interfaces and data flow

Proposed stack: Next.js and TypeScript, server-owned Gemini Flash, a static
reviewed resource registry, browser speech input/output, and explicit
device-only plan storage. No account or server database is required for the
competition MVP.

```text
calm-time taps + optional transcript
    -> current safety check
    -> POST /api/rehearsal
        -> Gemini structured scenario generation
        -> source and safety validation
        -> reviewed rehearsal + activation card
        -> explicit device-only save

one-tap activation + current observable signs
    -> emergency: fixed 112 action
    -> non-emergency: prepared action + bounded wording update
```

Minimum rehearsal input:

- situation, goal, tone, preferred support role, language, selected educational
  topic, and optional bounded transcript.

Minimum output:

- two or three rehearsal decisions, exit script, immediate action, caregiver
  role, implementation intention, source IDs, activation card, provider status,
  and fallback status.

## Safety and resilience

- Rehearsal never replaces a current safety check.
- The model cannot predict recurrence, diagnose, score risk, or recommend
  medication, dosage, tapering, detox, or substance use.
- Emergency actions and service details come only from application policy and
  a versioned registry.
- Saved plans are optional, device-only, easy to erase, and protected by clear
  shared-device warnings.
- A reviewed deterministic rehearsal and activation card support the demo when
  the model is unavailable.
- No caregiver receives data or notification without a visible user-controlled
  handoff.

## Three-hour build blocks

| Time | Deliverable |
| --- | --- |
| 0:00–0:30 | Contracts, safety gate, source records, sample situation, and deployed shell |
| 0:30–1:05 | Tap/voice situation composer and server-owned rehearsal generation |
| 1:05–1:35 | Rehearsal player, exit script, caregiver role, and source card |
| 1:35–2:00 | One-tap activation, current safety check, and fixed emergency route |
| 2:00–2:25 | Device save/erase, read-aloud, fallback, and focused tests |
| 2:25–3:00 | Mobile/accessibility verification, deployment, evidence, and pitch rehearsal |

## Concept score

| User value | Visible AI | 3-hour feasibility | Demo reliability | Originality | Alignment | Total |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 5 | 4 | 5 | 5 | 4 | **27/30** |

## Top risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Prevention seems disconnected from urgent use | Demo the same plan being activated in a high-load moment |
| Rehearsal implies prediction | Use only user-stated situations; prohibit probability and scoring |
| Plan is too long to use | Maximum three decisions and a single activation card |
| Shared-device storage exposes sensitive context | Optional minimal storage, warning, edit, and one-tap erase |
| Model changes policy-owned actions | Validate actions and sources against application allowlists |

## Non-goals

- recurrence prediction, sobriety scoring, streaks, or shame-based engagement;
- treatment plans, medication, dosage, taper, detox, or clinical advice;
- passive monitoring, background location, or caregiver surveillance;
- open-ended journaling, long chat history, or automatic messaging;
- claims that rehearsal prevents return to use or improves clinical outcomes.

## Safety notice

SteadyPath is a research and competition concept, not a medical device,
clinical service, or substitute for emergency services or qualified care. The
India reference configuration uses the official 112 emergency route; all
health and service content requires qualified review before real-world use.
