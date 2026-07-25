import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getResource } from "../domain/resources";
import { canSpeak, speak, stopSpeaking } from "../domain/speech";
import { StatusBanner, StepHeading } from "../components/UI";

function downloadPlan(plan) {
  const exportRecord = {
    exportedAt: new Date().toISOString(),
    title: plan.title,
    actions: plan.nowSteps,
    supportLine: plan.sayThis,
    explanation: plan.explanation,
    resources: plan.resourceIds.map((id) => getResource(id)?.url).filter(Boolean),
    note:
      "Steady Path is a preparation and communication tool, not emergency or medical care.",
  };
  const blob = new window.Blob([JSON.stringify(exportRecord, null, 2)], {
    type: "application/json",
  });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `steady-path-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  window.URL.revokeObjectURL(url);
}

function Rehearsal({ intervention }) {
  const [choice, setChoice] = useState(null);
  return (
    <section className="rehearsal-card" aria-labelledby="rehearsal-title">
      <p className="eyebrow">Practice once before pressure</p>
      <h2 id="rehearsal-title">{intervention.rehearsal.cue}</h2>
      <p>{intervention.rehearsal.prompt}</p>
      <div className="rehearsal-options">
        <button
          aria-pressed={choice === "safer"}
          className="choice-card"
          onClick={() => setChoice("safer")}
          type="button"
        >
          <span className="choice-icon accent-2">A</span>
          <span>
            <strong>{intervention.rehearsal.saferChoice}</strong>
            <small>Use the plan you prepared</small>
          </span>
        </button>
        <button
          aria-pressed={choice === "pressure"}
          className="choice-card"
          onClick={() => setChoice("pressure")}
          type="button"
        >
          <span className="choice-icon accent-4">B</span>
          <span>
            <strong>{intervention.rehearsal.pressureChoice}</strong>
            <small>Notice what the pressure asks you to do</small>
          </span>
        </button>
      </div>
      {choice ? (
        <StatusBanner tone={choice === "safer" ? "success" : "warning"}>
          <strong>
            {choice === "safer"
              ? "You activated the prepared choice."
              : "Pause here and return to your first safe action."}
          </strong>
          <p>{intervention.rehearsal.nextPrompt}</p>
        </StatusBanner>
      ) : null}
    </section>
  );
}

export function ResultScreen({
  intervention,
  context,
  onSave,
  saveState,
  activation = false,
}) {
  const navigate = useNavigate();
  const [speaking, setSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => () => stopSpeaking(), []);

  if (!intervention) {
    return (
      <section className="empty-state page-width">
        <p className="eyebrow">No active plan</p>
        <h1>Create a plan before opening this route.</h1>
        <Link className="button button-primary" to="/plan/trigger">
          Make a steady plan
        </Link>
      </section>
    );
  }

  const resources = intervention.resourceIds
    .map(getResource)
    .filter(Boolean);

  async function copyLine() {
    try {
      await navigator.clipboard.writeText(intervention.sayThis);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  function toggleSpeech() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    speak(
      `${intervention.title}. ${intervention.nowSteps.join(" ")} Say this: ${intervention.sayThis}`,
    );
    setSpeaking(true);
  }

  return (
    <section className="result-page page-width">
      <StepHeading
        copy={
          activation
            ? "The safety check is complete. Use only the next three steps."
            : "Generated from your structured choices and reviewed source material."
        }
        eyebrow={activation ? "Plan activated" : "Your personalized plan"}
        title={intervention.title}
      />

      <div className="result-grid">
        <article className="plan-card">
          <div className="plan-card-header">
            <span className="plan-badge">
              {intervention.source === "reviewed-fallback"
                ? "Reviewed fallback"
                : "Gemini personalized"}
            </span>
            <span>Three steps</span>
          </div>
          <ol className="steps-list">
            {intervention.nowSteps.map((step, index) => (
              <li key={step}>
                <span>{index + 1}</span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
          <div className="script-block">
            <p className="eyebrow">Say this</p>
            <blockquote>“{intervention.sayThis}”</blockquote>
            <div className="button-row">
              <button className="button button-dark" onClick={copyLine} type="button">
                {copied ? "Copied" : "Copy line"}
              </button>
              {canSpeak() ? (
                <button className="button button-quiet" onClick={toggleSpeech} type="button">
                  {speaking ? "Stop audio" : "Read it aloud"}
                </button>
              ) : null}
            </div>
          </div>
        </article>

        <aside className="why-card">
          <p className="eyebrow">Why this plan is yours</p>
          <h2>Gemini changed the wording from your choices.</h2>
          <ul className="personalization-list">
            {intervention.personalization.map(({ field, effect }) => (
              <li key={field}>
                <span>{field}</span>
                <p>{effect}</p>
              </li>
            ))}
          </ul>
          <p className="explanation">{intervention.explanation}</p>
        </aside>
      </div>

      <Rehearsal intervention={intervention} />

      <section className="source-section">
        <div>
          <p className="eyebrow">Reviewed for this route</p>
          <h2>Evidence stays visible.</h2>
        </div>
        <div className="source-grid">
          {resources.map((resource) => (
            <a
              className="source-card"
              href={resource.url}
              key={resource.id}
              rel="noreferrer"
              target="_blank"
            >
              <span>{resource.publisher}</span>
              <strong>{resource.title}</strong>
              <p>{resource.description}</p>
              <small>
                Reviewed {resource.reviewedAt} · Opens official source ↗
              </small>
            </a>
          ))}
        </div>
      </section>

      <div className="result-actions">
        {!activation ? (
          <button
            className="button button-primary"
            disabled={saveState === "saving"}
            onClick={onSave}
            type="button"
          >
            {saveState === "saved"
              ? "Saved to my plans"
              : saveState === "saving"
                ? "Saving…"
                : "Save this plan"}
          </button>
        ) : null}
        <button
          className="button button-dark"
          onClick={() => downloadPlan(intervention)}
          type="button"
        >
          Export plan
        </button>
        <button
          className="button button-quiet"
          onClick={() => navigate("/companion/refine-plan")}
          type="button"
        >
          Refine with companion
        </button>
      </div>
      {saveState === "error" ? (
        <p className="inline-error" role="alert">
          The cloud save did not complete. Your plan remains visible; try again.
        </p>
      ) : null}
      <p className="limits-note">
        No call or message has been sent. Review every word before sharing it.
        If danger is present, use the emergency route instead.
      </p>
      <span className="sr-only">Plan role: {context.role}</span>
    </section>
  );
}
