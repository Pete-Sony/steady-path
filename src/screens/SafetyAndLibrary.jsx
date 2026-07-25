import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { buildEmergencyScript } from "../domain/safety";
import { REVIEWED_RESOURCES } from "../domain/resources";
import { canSpeak, speak, stopSpeaking } from "../domain/speech";
import { ChoiceGrid, StatusBanner, StepHeading } from "../components/UI";
import { DANGER_OPTIONS } from "../data/options";

export function EmergencyScreen({ context, updateContext }) {
  const [location, setLocation] = useState("");
  const [locationState, setLocationState] = useState("idle");
  const [called, setCalled] = useState(false);
  const navigate = useNavigate();
  const signal = context.dangerSignal === "none"
    ? "uncertain-after-use"
    : context.dangerSignal;
  const script = buildEmergencyScript({
    role: context.role,
    dangerSignal: signal,
    substance: context.substance,
    location,
  });

  function requestLocation() {
    if (!navigator.geolocation) {
      setLocationState("unavailable");
      return;
    }
    setLocationState("loading");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const rounded = `${coords.latitude.toFixed(3)}, ${coords.longitude.toFixed(3)}`;
        setLocation(`coordinates ${rounded}`);
        setLocationState("ready");
      },
      () => setLocationState("denied"),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 0 },
    );
  }

  return (
    <main className="emergency-page" id="main-content">
      <header className="emergency-header">
        <Link to="/home">steady path</Link>
        <span>Fixed safety route · No AI</span>
      </header>
      <section className="emergency-content">
        <div className="emergency-symbol" aria-hidden="true">!</div>
        <p className="eyebrow">Emergency support · India</p>
        <h1>Call 112 now.</h1>
        <p className="emergency-lead">
          If someone is hard to wake, not breathing normally, having a seizure,
          or in immediate danger, do not wait for an AI response.
        </p>
        <a
          className="button emergency-call"
          href="tel:112"
          onClick={() => setCalled(true)}
        >
          Call 112
        </a>
        <p className="action-truth" role="status">
          {called
            ? "Your phone dialer was opened. Steady Path cannot confirm that a call connected."
            : "This button opens your phone dialer. It does not place or confirm the call."}
        </p>

        <div className="emergency-grid">
          <article>
            <p className="eyebrow">Say this to the dispatcher</p>
            <blockquote>{script}</blockquote>
            <div className="button-row">
              {canSpeak() ? (
                <button className="button button-light" onClick={() => speak(script)} type="button">
                  Read this aloud
                </button>
              ) : null}
              <button className="button button-outline-light" onClick={stopSpeaking} type="button">
                Stop audio
              </button>
            </div>
          </article>
          <article>
            <p className="eyebrow">While calling</p>
            <ol>
              <li>Follow the dispatcher’s instructions.</li>
              <li>Stay nearby if it is safe for you to do so.</li>
              <li>Do not give food, drink, or medical advice from this app.</li>
            </ol>
            <button className="button button-outline-light" onClick={requestLocation} type="button">
              {locationState === "loading" ? "Checking location…" : "Add my location to the script"}
            </button>
            {locationState === "denied" ? (
              <p role="status">Location was not shared. Tell the dispatcher where you are.</p>
            ) : null}
            {locationState === "ready" ? (
              <p role="status">Rounded coordinates added to the visible script only.</p>
            ) : null}
          </article>
        </div>
        <a
          className="official-emergency-source"
          href="https://112.gov.in/"
          rel="noreferrer"
          target="_blank"
        >
          Official Emergency Response Support System, India ↗
        </a>
        <button
          className="emergency-back"
          onClick={() => {
            updateContext({ dangerSignal: "none" });
            navigate("/home");
          }}
          type="button"
        >
          Leave emergency screen
        </button>
      </section>
    </main>
  );
}

export function CaregiverSafetyScreen() {
  const [opened, setOpened] = useState(false);
  return (
    <main className="caregiver-safety-page" id="main-content">
      <section>
        <p className="eyebrow">Your safety comes first · No AI</p>
        <h1>Create distance. Do not confront or restrain.</h1>
        <div className="fixed-steps">
          <article><span>1</span><p>Move toward a safer place or exit if you can.</p></article>
          <article><span>2</span><p>Do not block the person, take substances by force, or argue.</p></article>
          <article><span>3</span><p>If harm may be immediate, call 112 from the safer place.</p></article>
        </div>
        <a className="button button-danger" href="tel:112" onClick={() => setOpened(true)}>
          Open dialer for 112
        </a>
        <p className="action-truth">
          {opened
            ? "Dialer opened; Steady Path cannot confirm a connected call."
            : "You control whether to place the call."}
        </p>
        <Link className="button button-quiet" to="/home">Return home</Link>
      </section>
    </main>
  );
}

export function ActivationSafety({ plan, onActivate, updateContext }) {
  const navigate = useNavigate();
  if (!plan) {
    return (
      <section className="empty-state page-width">
        <h1>That plan is not available.</h1>
        <Link className="button button-primary" to="/history">View my plans</Link>
      </section>
    );
  }
  return (
    <section className="journey-page page-width">
      <StepHeading
        copy="A saved plan never skips the current safety check."
        eyebrow="Activate saved plan"
        title="Is any immediate danger happening now?"
      />
      <ChoiceGrid
        label="Choose a current safety answer"
        onSelect={(dangerSignal) => {
          updateContext({ ...plan.context, dangerSignal });
          if (dangerSignal === "none") {
            onActivate(plan);
          } else {
            navigate("/emergency");
          }
        }}
        options={DANGER_OPTIONS}
        value=""
      />
      <StatusBanner>
        <strong>Your saved plan has not changed.</strong>
        <p>
          This check uses current observable facts before opening the three
          prepared steps.
        </p>
      </StatusBanner>
    </section>
  );
}

export function ResourcesScreen() {
  return (
    <section className="library-page page-width">
      <StepHeading
        copy="The model may cite only reviewed IDs approved for the current route and role."
        eyebrow="Reviewed resources"
        title="Evidence without a content maze."
      />
      <div className="resource-directory">
        {REVIEWED_RESOURCES.map((resource) => (
          <article className="resource-directory-card" key={resource.id}>
            <span>{resource.publisher}</span>
            <h2>{resource.title}</h2>
            <p>{resource.description}</p>
            <dl>
              <div><dt>Approved routes</dt><dd>{resource.allowedRoutes.join(", ")}</dd></div>
              <div><dt>Reviewed</dt><dd>{resource.reviewedAt}</dd></div>
            </dl>
            <a className="button button-dark" href={resource.url} rel="noreferrer" target="_blank">
              Open official source
            </a>
          </article>
        ))}
      </div>
      <StatusBanner tone="warning">
        <strong>Emergency information is jurisdiction-specific.</strong>
        <p>
          This release is configured for India. If you are elsewhere, call
          your local emergency number.
        </p>
      </StatusBanner>
    </section>
  );
}

export function SettingsScreen({ user, onSignOut }) {
  const { section } = useParams();
  return (
    <section className="library-page page-width">
      <StepHeading
        copy="Plain-language controls for a sensitive product."
        eyebrow={section || "Privacy & settings"}
        title="Your data stays understandable."
      />
      <div className="settings-grid">
        <article>
          <h2>What is stored</h2>
          <p>
            Plans you explicitly save and short session summaries. Summaries
            expire after 30 days.
          </p>
        </article>
        <article>
          <h2>What is not stored</h2>
          <p>
            Raw audio, full transcripts, precise location, contacts, call
            status, or background activity.
          </p>
        </article>
        <article>
          <h2>Account boundary</h2>
          <p>
            Caregivers do not receive account access. Any export or share
            remains an explicit action outside Steady Path.
          </p>
        </article>
        <article>
          <h2>Signed-in account</h2>
          <p>{user?.email || "No signed-in account on this public route."}</p>
          {user ? (
            <button className="button button-dark" onClick={onSignOut} type="button">
              Sign out
            </button>
          ) : null}
        </article>
      </div>
    </section>
  );
}
