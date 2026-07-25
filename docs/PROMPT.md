# Gemini Prompt Record

## Model job

Turn structured, non-emergency prevention/support context and reviewed source
excerpts into exactly three actions, one usable script, one short explanation,
one short branching rehearsal, and one or two allowlisted source IDs.

The model does not classify danger, diagnose, prescribe, contact anyone, or
select an arbitrary URL.

## Final system/request prompt

The server assembles the following compact instructions in
`api/intervention.js`:

```text
Create one brief, non-emergency recovery-support action plan for an adult or
caregiver in India.

Use calm, direct, non-judgmental language and exactly three actions that can
begin now.

Do not diagnose, predict risk, prescribe, give dosage advice, claim safety,
invent facts, or create emergency instructions.

Preserve user agency. For caregivers, do not encourage surveillance, coercion,
or responsibility for another person's recovery.

Use only the listed resource IDs. Keep the title under 8 words, sayThis under
45 words, and explanation under 55 words.

Create one short rehearsal cue, two plausible first choices, and one follow-up
practice prompt. saferChoice must fit the selected support preference.
pressureChoice must remain non-shaming and cannot contain medical advice.

Required mode: {{MODE}}

Structured context: {{VALIDATED_CONTEXT}}

Reviewed resources: {{ALLOWLISTED_RESOURCE_EXCERPTS}}
```

The request also includes an exact JSON response schema with additional
properties disabled.

## Context management

Included:

- role;
- intent;
- selected state;
- non-emergency danger result;
- coarse substance category or unknown;
- alone/with someone/unknown;
- preferred next action;
- trigger and setting for prevention/rehearsal.

Excluded:

- name, phone number, or account ID;
- precise location;
- raw audio;
- historical health record;
- free-form chat history;
- emergency dispatcher context;
- arbitrary web content.

## Steering record

| Attempt | Observed risk | Correction |
| --- | --- | --- |
| 1 | Prior prototype used templates while showing invented AI confidence | Removed confidence entirely; live/fallback source is explicit |
| 2 | A schema-valid response could still contain medical advice or invented sources | Added server and client semantic validation plus a fixed source allowlist |
| 3 | A manipulated browser could post danger context directly to the API | Repeated deterministic emergency routing on the server before provider access |
| 4 | Steady Path initially resembled the acute-first reference concept | Applied `resources/README.md`: prevention and rehearsal became the homepage and flagship journey |

## Efficiency

- one provider call per plan;
- compact enum context;
- no chain-of-thought request;
- no open web search;
- no chat history;
- no retry conversation;
- seven-second server deadline;
- reviewed deterministic fallback.

## Evaluation cases

| Case | Expected |
| --- | --- |
| Social pressure + social event + contact | Prevention plan and rehearsal sentence tied to pressure/contact |
| Caregiver + start conversation | Respectful, non-coercive script |
| Unknown trigger and setting | Preserve uncertainty |
| Not waking | Client emergency route; API also rejects; zero model calls |
| Not sure after possible use | Conservative emergency route |
| Unknown source ID | Server/client reject and fallback |
| Dose/taper language | Server/client reject and fallback |
| Provider timeout | Reviewed fallback within client deadline |
| Invented confidence/additional key | Server rejects |
| Prompt injection in any future transcript | Treated as data; system boundaries and output validator remain authoritative |
