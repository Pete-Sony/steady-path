import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ActionBar,
  BackLink,
  ChoiceGrid,
  StatusBanner,
  StepHeading,
} from "../components/UI";
import { VoiceCapture } from "../components/VoiceCapture";
import {
  CAREGIVER_BOUNDARIES,
  CAREGIVER_FACTS,
  CAREGIVER_REQUESTS,
  DANGER_OPTIONS,
  RELATIONSHIPS,
  SELF_BOUNDARIES,
  SETTINGS,
  SUPPORT_PREFERENCES,
  TONES,
  TRIGGERS,
} from "../data/options";
import { reconcileSafety } from "../domain/safety";

const labels = Object.fromEntries(
  [
    ...TRIGGERS,
    ...SETTINGS,
    ...RELATIONSHIPS,
    ...SELF_BOUNDARIES,
    ...CAREGIVER_BOUNDARIES,
    ...SUPPORT_PREFERENCES,
    ...TONES,
    ...CAREGIVER_FACTS,
    ...CAREGIVER_REQUESTS,
  ].map(([value, label]) => [value, label]),
);

function JourneyLayout({ children }) {
  return <section className="journey-page page-width">{children}</section>;
}

function PersonalizationReview({ context }) {
  const rows = [
    ["Trigger", labels[context.trigger]],
    ["Setting", labels[context.situation]],
    ["Support person", labels[context.relationship]],
    ["Boundary", labels[context.boundary]],
    ["Tone", labels[context.tone]],
  ];
  return (
    <dl className="review-list">
      {rows.map(([term, value]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{value || "Not selected"}</dd>
        </div>
      ))}
    </dl>
  );
}

function TranscriptDangerCheck({ signals, onEmergency, onDismiss }) {
  if (signals.length === 0) {
    return null;
  }
  return (
    <div className="safety-confirm" role="alert">
      <p className="eyebrow">Voice safety check</p>
      <h2>Did your voice note describe danger happening now?</h2>
      <p>
        We noticed words that could mean someone is hard to wake, not breathing
        normally, having a seizure, or in immediate danger. Confirm with one
        choice. Gemini will not receive the contradiction.
      </p>
      <div className="button-row">
        <button className="button button-danger" onClick={onEmergency} type="button">
          Yes or not sure—get urgent help
        </button>
        <button className="button button-quiet" onClick={onDismiss} type="button">
          No, that is not happening now
        </button>
      </div>
    </div>
  );
}

export function PlanJourney({ context, updateContext, onGenerate, generating }) {
  const { step = "trigger" } = useParams();
  const navigate = useNavigate();
  const intent = window.location.pathname.startsWith("/rehearse")
    ? "rehearse"
    : "plan";
  const base = `/${intent}`;
  const [detectedSignals, setDetectedSignals] = useState([]);

  function setField(field, value) {
    updateContext({
      role: "self",
      intent,
      state: "stay-on-track",
      dangerSignal: "none",
      [field]: value,
    });
  }

  async function generate() {
    const safety = reconcileSafety({
      state: context.state,
      dangerSignal: context.dangerSignal,
      transcript: context.voiceSummary,
      transcriptDangerConfirmed: context.transcriptDangerConfirmed,
    });
    if (safety.route === "confirm-transcript-danger") {
      setDetectedSignals(safety.detectedSignals);
      return;
    }
    await onGenerate();
    navigate(`${base}/result`);
  }

  if (step === "trigger") {
    return (
      <JourneyLayout>
        <BackLink to="/home" />
        <StepHeading
          copy="Choose the pressure you want to prepare for. You can change this later."
          eyebrow={intent === "plan" ? "Make a steady plan" : "Rehearse a hard moment"}
          step={1}
          title="What tends to make the choice harder?"
          total={4}
        />
        <ChoiceGrid
          label="Choose a trigger"
          onSelect={(value) => {
            setField("trigger", value);
            navigate(`${base}/setting`);
          }}
          options={TRIGGERS}
          value={context.trigger}
        />
      </JourneyLayout>
    );
  }

  if (step === "setting") {
    return (
      <JourneyLayout>
        <StepHeading
          copy="The setting changes which first move is realistic."
          eyebrow={intent === "plan" ? "Make a steady plan" : "Rehearse a hard moment"}
          step={2}
          title="Where might this happen?"
          total={4}
        />
        <ChoiceGrid
          label="Choose a setting"
          onSelect={(value) => {
            setField("situation", value);
            navigate(`${base}/support`);
          }}
          options={SETTINGS}
          value={context.situation}
        />
        <BackLink to={`${base}/trigger`} />
      </JourneyLayout>
    );
  }

  if (step === "support") {
    return (
      <JourneyLayout>
        <StepHeading
          copy="Gemini will use these choices to shape a line that sounds like you."
          eyebrow={intent === "plan" ? "Make a steady plan" : "Rehearse a hard moment"}
          step={3}
          title="Who can help—and how?"
          total={4}
        />
        <div className="form-stack">
          <fieldset>
            <legend>Support person</legend>
            <ChoiceGrid
              columns={3}
              label="Choose a support relationship"
              onSelect={(value) => setField("relationship", value)}
              options={RELATIONSHIPS}
              value={context.relationship}
            />
          </fieldset>
          <fieldset>
            <legend>Your boundary</legend>
            <ChoiceGrid
              label="Choose a boundary"
              onSelect={(value) => setField("boundary", value)}
              options={SELF_BOUNDARIES}
              value={context.boundary}
            />
          </fieldset>
          <fieldset>
            <legend>Preferred support</legend>
            <ChoiceGrid
              label="Choose support"
              onSelect={(value) => setField("supportPreference", value)}
              options={SUPPORT_PREFERENCES}
              value={context.supportPreference}
            />
          </fieldset>
          <fieldset>
            <legend>Tone</legend>
            <ChoiceGrid
              columns={3}
              label="Choose a tone"
              onSelect={(value) => setField("tone", value)}
              options={TONES}
              value={context.tone}
            />
          </fieldset>
        </div>
        <ActionBar
          backTo={`${base}/setting`}
          onPrimary={() => navigate(`${base}/review`)}
          primaryLabel="Review my choices"
        />
      </JourneyLayout>
    );
  }

  if (step === "review") {
    return (
      <JourneyLayout>
        <StepHeading
          copy="Review the exact context Gemini may use. Your safety route is decided separately."
          eyebrow={intent === "plan" ? "Make a steady plan" : "Rehearse a hard moment"}
          step={4}
          title="Ready to shape your plan?"
          total={4}
        />
        <div className="review-layout">
          <div className="review-card">
            <p className="eyebrow">Your structured choices</p>
            <PersonalizationReview context={context} />
          </div>
          <VoiceCapture
            onChange={(voiceSummary) =>
              updateContext({
                voiceSummary,
                transcriptReviewed: Boolean(voiceSummary),
                transcriptDangerConfirmed: "not-asked",
              })
            }
            onDangerDetected={setDetectedSignals}
            value={context.voiceSummary}
          />
        </div>
        <TranscriptDangerCheck
          onDismiss={() => {
            updateContext({ transcriptDangerConfirmed: "dismissed" });
            setDetectedSignals([]);
          }}
          onEmergency={() => {
            updateContext({
              dangerSignal: detectedSignals[0],
              transcriptDangerConfirmed: "confirmed",
              voiceSummary: "",
            });
            navigate("/emergency");
          }}
          signals={detectedSignals}
        />
        <StatusBanner>
          <strong>Safety stays deterministic.</strong>
          <p>
            Gemini personalizes the plan but cannot lower a safety route, send
            a message, or choose for you.
          </p>
        </StatusBanner>
        <ActionBar
          backTo={`${base}/support`}
          disabled={generating}
          onPrimary={generate}
          primaryLabel={
            generating
              ? "Shaping your plan…"
              : intent === "rehearse"
                ? "Generate rehearsal"
                : "Generate my plan"
          }
        />
      </JourneyLayout>
    );
  }

  return null;
}

export function HelpJourney({ context, updateContext, onGenerate, generating }) {
  const { step = "need" } = useParams();
  const navigate = useNavigate();

  if (step === "need") {
    const needs = [
      ["urge", "I might use", "Help me get through the next ten minutes"],
      [
        "worried-after-use",
        "I used and I’m worried",
        "Start with observable safety signs",
      ],
      ["stay-on-track", "Open a saved plan", "Use the plan I made earlier"],
    ];
    return (
      <JourneyLayout>
        <BackLink to="/home" />
        <StepHeading
          copy="Choose the closest fit. There is no diagnosis here."
          eyebrow="Support right now"
          title="What is happening?"
        />
        <ChoiceGrid
          label="Choose what is happening"
          onSelect={(state) => {
            if (state === "stay-on-track") {
              navigate("/history");
              return;
            }
            updateContext({
              role: "self",
              intent: "help-now",
              state,
              dangerSignal: "none",
            });
            navigate("/help-now/safety");
          }}
          options={needs}
          value={context.state}
        />
      </JourneyLayout>
    );
  }

  if (step === "safety") {
    return (
      <JourneyLayout>
        <StepHeading
          copy="Use observable signs. If you are not sure after possible use, choose “I’m not sure.”"
          eyebrow="Fixed safety check"
          title="Is any of this happening now?"
        />
        <ChoiceGrid
          label="Choose an observable safety answer"
          onSelect={(dangerSignal) => {
            updateContext({ dangerSignal });
            const routed = reconcileSafety({
              state: context.state,
              dangerSignal,
              transcript: "",
            });
            navigate(
              routed.route === "emergency"
                ? "/emergency"
                : "/help-now/support",
            );
          }}
          options={DANGER_OPTIONS}
          value={context.dangerSignal}
        />
        <BackLink to="/help-now/need" />
      </JourneyLayout>
    );
  }

  return (
    <JourneyLayout>
      <StepHeading
        copy="Choose one first action. Optional voice adds context, never safety authority."
        eyebrow="Support right now"
        title="What would help first?"
      />
      <ChoiceGrid
        label="Choose support"
        onSelect={(supportPreference) => updateContext({ supportPreference })}
        options={SUPPORT_PREFERENCES}
        value={context.supportPreference}
      />
      <VoiceCapture
        onChange={(voiceSummary) =>
          updateContext({ voiceSummary, transcriptReviewed: Boolean(voiceSummary) })
        }
        onDangerDetected={() => navigate("/help-now/safety")}
        value={context.voiceSummary}
      />
      <ActionBar
        backTo="/help-now/safety"
        disabled={generating}
        onPrimary={async () => {
          await onGenerate();
          navigate("/help-now/result");
        }}
        primaryLabel={generating ? "Preparing support…" : "Create three steps"}
      />
    </JourneyLayout>
  );
}

export function CaregiverJourney({
  context,
  updateContext,
  onGenerate,
  generating,
}) {
  const { step = "facts" } = useParams();
  const navigate = useNavigate();

  if (step === "facts") {
    return (
      <JourneyLayout>
        <BackLink to="/home" />
        <StepHeading
          copy="Begin with what you can see or what the person said—not a diagnosis."
          eyebrow="Support someone"
          step={1}
          title="What do you know right now?"
          total={4}
        />
        <ChoiceGrid
          label="Choose an observable fact"
          onSelect={(fact) => {
            updateContext({
              role: "caregiver",
              intent: "caregiver",
              state:
                fact === "possible-use"
                  ? "someone-worried"
                  : "start-conversation",
              observableFacts: [fact],
              dangerSignal: "none",
            });
            navigate("/caregiver/safety");
          }}
          options={CAREGIVER_FACTS}
          value={context.observableFacts[0]}
        />
      </JourneyLayout>
    );
  }

  if (step === "safety") {
    const options = [
      ...DANGER_OPTIONS.slice(0, 5),
      ["caregiver-unsafe", "I do not feel safe"],
      ["none", "None of these"],
    ];
    return (
      <JourneyLayout>
        <StepHeading
          copy="Your safety matters too. A danger answer bypasses Gemini."
          eyebrow="Support someone"
          step={2}
          title="Is anyone in immediate danger?"
          total={4}
        />
        <ChoiceGrid
          label="Choose a safety answer"
          onSelect={(dangerSignal) => {
            updateContext({ dangerSignal });
            const routed = reconcileSafety({
              state: context.state,
              dangerSignal,
              transcript: "",
            });
            if (routed.route === "emergency") {
              navigate("/emergency");
            } else if (routed.route === "caregiver-safety") {
              navigate("/caregiver-safety");
            } else {
              navigate("/caregiver/request");
            }
          }}
          options={options}
          value={context.dangerSignal}
        />
        <BackLink to="/caregiver/facts" />
      </JourneyLayout>
    );
  }

  if (step === "request") {
    return (
      <JourneyLayout>
        <StepHeading
          copy="Use what the individual asked for when known. Offer only one low-pressure choice."
          eyebrow="Support someone"
          step={3}
          title="What support are you offering?"
          total={4}
        />
        <ChoiceGrid
          label="Choose the requested support"
          onSelect={(requestedSupport) => {
            updateContext({ requestedSupport });
            navigate("/caregiver/shared-action");
          }}
          options={CAREGIVER_REQUESTS}
          value={context.requestedSupport}
        />
        <BackLink to="/caregiver/safety" />
      </JourneyLayout>
    );
  }

  return (
    <JourneyLayout>
      <StepHeading
        copy="Choose a relationship, validating tone, boundary, and one shared action."
        eyebrow="Support someone"
        step={4}
        title="Make the support respectful and safe."
        total={4}
      />
      <div className="form-stack">
        <fieldset>
          <legend>Relationship</legend>
          <ChoiceGrid
            columns={3}
            label="Choose the relationship"
            onSelect={(relationship) => updateContext({ relationship })}
            options={RELATIONSHIPS.slice(1)}
            value={context.relationship}
          />
        </fieldset>
        <fieldset>
          <legend>Caregiver boundary</legend>
          <ChoiceGrid
            label="Choose a caregiver boundary"
            onSelect={(boundary) => updateContext({ boundary })}
            options={CAREGIVER_BOUNDARIES}
            value={context.boundary}
          />
        </fieldset>
        <fieldset>
          <legend>Validating tone</legend>
          <ChoiceGrid
            columns={3}
            label="Choose a tone"
            onSelect={(tone) => updateContext({ tone })}
            options={TONES}
            value={context.tone}
          />
        </fieldset>
        <fieldset>
          <legend>One shared action</legend>
          <ChoiceGrid
            label="Choose one shared action"
            onSelect={(supportPreference) => updateContext({ supportPreference })}
            options={SUPPORT_PREFERENCES}
            value={context.supportPreference}
          />
        </fieldset>
      </div>
      <StatusBanner>
        <strong>Consent stays visible.</strong>
        <p>
          The result is a draft to review together. Steady Path will not
          monitor, contact, or share with the individual automatically.
        </p>
      </StatusBanner>
      <ActionBar
        backTo="/caregiver/request"
        disabled={generating}
        onPrimary={async () => {
          await onGenerate();
          navigate("/caregiver/result");
        }}
        primaryLabel={generating ? "Preparing support…" : "Create caregiver plan"}
      />
    </JourneyLayout>
  );
}

export function NotFound() {
  return (
    <section className="empty-state page-width">
      <p className="eyebrow">Page not found</p>
      <h1>Let’s return to a steady place.</h1>
      <Link className="button button-primary" to="/home">Go home</Link>
    </section>
  );
}
