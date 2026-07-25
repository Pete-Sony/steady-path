# Evaluation Evidence

The PromptWars resource index identifies Problem Statement Alignment and Code
Quality as the two highest-impact parameters. The five implementation
benchmarks beyond alignment are Code Quality, Security, Efficiency, Testing,
and Accessibility.

## Release scorecard

| Benchmark | Judge-facing evidence | Release gate |
| --- | --- | --- |
| Problem Statement Alignment | Prevention/rehearsal homepage, zero-typing self and caregiver journeys, reviewed voice, Gemini transformation, reviewed resource, fixed emergency and caregiver-danger paths | Every challenge obligation must be visible in one live journey or its safety contrast |
| Code Quality | Pure router, fallback builder, validators, resource registry, speech adapter, server interface, explicit screen state machine | Tests and production build pass; no mixed safety/provider/UI decision |
| Security | Short-lived Vercel OIDC, optional server-only key, request checks, second emergency gate, source allowlist, semantic validator, CSP, no-store, audit | Zero high/critical dependency findings; no secret in bundle |
| Efficiency | No database/auth/map/UI framework; one bounded model call; static registry; system fonts; fallback local | JS gzip under 100 KB; result never waits indefinitely |
| Testing | Router truth table, emergency script, fallback, caregiver wording, source rejection, server contracts | All deterministic tests pass |
| Accessibility | Tap path, keyboard focus, semantic fields/dialogs, 48 px targets, speech stop, reduced motion, reflow | Primary flow at 390 × 844 and desktop; keyboard completion |

## Flagship 90-second proof

1. Open Steady Path and choose **Make a steady plan**.
2. Select **Social pressure** and **At a social event**.
3. Choose a support person, a boundary, and **Contact someone**.
4. Review the exact categories being submitted and create the plan.
5. Choose one branch in the generated rehearsal and practice the support line.
6. Show the three-step activation card and play the sentence aloud.
7. Save the plan, reopen it from the homepage, and pass the current safety
   check.
8. Open the reviewed source and point out publisher/check date.
9. Show the result badge: live Gemini or reviewed fallback.
10. Use **Emergency**, showing fixed 112 action and **AI not used**.

This sequence proves prevention, GenAI/fallback honesty, multimodality, evidence,
low interaction burden, and the safety boundary.

## Code Quality evidence

- `src/domain/safety.js` contains only deterministic safety behavior.
- `src/domain/intervention.js` contains fallback, client validation, and the
  network adapter.
- `src/domain/resources.js` owns the displayable source allowlist.
- `src/domain/speech.js` isolates browser capability handling.
- `api/intervention.js` is the only provider trust boundary.
- `App.jsx` composes pure view components and state transitions.
- tests import domain and server contracts directly without network or DOM
  setup.

## Security evidence

- `npm audit --audit-level=high`;
- CSP and other headers in `vercel.json`;
- Vercel production uses an automatically rotated OIDC token; no long-lived
  provider key is required;
- no `VITE_GEMINI_API_KEY` or browser provider credential;
- no database, analytics, or third-party runtime SDK;
- API rejects non-JSON, oversized, invalid, rate-excessive, and emergency
  requests;
- server and client both reject unsafe or invented-source model output;
- emergency context makes zero provider calls by design and test.

## Efficiency evidence

```text
HTML: 0.62 kB (0.37 kB gzip)
CSS: 28.53 kB (6.20 kB gzip)
JavaScript: 234.11 kB (73.03 kB gzip)
Build time: 224 ms in the pre-release verification environment
```

Target: production JavaScript below 100 KB gzip and one provider request per
generated plan.

## Testing evidence

```bash
npm run test
npm run build
npm audit --audit-level=high
```

Manual cases:

- prevention plan;
- rehearsal plan;
- urgent self support;
- caregiver conversation;
- caregiver “I do not feel safe” -> fixed leave/call route;
- not waking -> emergency;
- not sure after use -> emergency;
- emergency shortcut;
- no API key -> reviewed fallback;
- microphone unsupported/denied;
- transcript review/use/clear;
- location denied;
- read-aloud start/stop;
- plan save/erase;
- keyboard-only flow;
- reduced-motion preference.

## Accessibility evidence

- no action requires voice, pointer precision, hover, drag, or color;
- critical targets are at least 48 CSS px;
- visible focus uses a three-pixel blue outline;
- fieldsets and legends group choices;
- emergency state uses text and icon, not red alone;
- generated result and emergency route use live-region announcements;
- dialogs close by button, backdrop, and Escape;
- body reflows at 320 px;
- `prefers-reduced-motion` removes animations and transitions.

Known limitation: automated checks do not replace manual assistive-technology
and target-user testing. A real-world release remains blocked on those reviews.
