import { Link } from "react-router-dom";
import { Brand, StatusBanner } from "../components/UI";
import { cloudConfigured } from "../services/firebase";

export function SignInScreen({ onSignIn, error }) {
  return (
    <main className="signin-page" id="main-content">
      <div className="signin-brand">
        <Brand />
      </div>
      <section className="signin-card">
        <div className="sun-illustration" aria-hidden="true">
          <span className="sun-face">•‿•</span>
          <span className="sun-ray ray-1" />
          <span className="sun-ray ray-2" />
          <span className="sun-ray ray-3" />
        </div>
        <p className="eyebrow">Your plan. Ready when pressure arrives.</p>
        <h1>Make the next choice easier.</h1>
        <p className="lead">
          Build, rehearse, and reopen a private support plan with zero typing.
          You stay in control of every action.
        </p>
        {!cloudConfigured ? (
          <StatusBanner>
            <strong>Private cloud pilot.</strong>
            <p>
              Continue without creating a profile. A private browser key
              protects your cloud-saved plans.
            </p>
          </StatusBanner>
        ) : null}
        <button
          className="button button-primary signin-button"
          onClick={onSignIn}
          type="button"
        >
          <span className="google-mark" aria-hidden="true">
            {cloudConfigured ? "G" : "S"}
          </span>
          {cloudConfigured ? "Continue with Google" : "Continue to private pilot"}
        </button>
        {error ? <p className="inline-error" role="alert">{error}</p> : null}
        <div className="public-links">
          <Link to="/emergency">Emergency help</Link>
          <Link to="/resources">View reviewed resources</Link>
        </div>
        <p className="privacy-note">
          Plans are stored in your account. Raw audio and full transcripts are
          never saved.
        </p>
      </section>
    </main>
  );
}

function FeatureArt() {
  return (
    <div className="feature-art" aria-hidden="true">
      <div className="mini-plan">
        <span className="mini-label">YOUR STEADY PLAN</span>
        <strong>If pressure starts…</strong>
        <span className="mini-step"><i>1</i> Move toward the exit</span>
        <span className="mini-step"><i>2</i> Call someone I trust</span>
        <span className="mini-step"><i>3</i> Use my practiced line</span>
      </div>
      <span className="art-orb art-orb-one" />
      <span className="art-orb art-orb-two" />
    </div>
  );
}

export function HomeScreen({ user, plans = [] }) {
  return (
    <>
      <section className="hero page-width">
        <div className="hero-copy">
          <p className="eyebrow">Prevention that stays with you</p>
          <h1>
            Rehearse the choice
            <br />
            <span>before the pressure.</span>
          </h1>
          <p className="lead">
            A zero-typing plan shaped by your trigger, setting, relationship,
            boundary, and tone—ready to reopen when you need it.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/plan/trigger">
              Make a steady plan <span aria-hidden="true">→</span>
            </Link>
            <Link className="button button-dark" to="/rehearse/trigger">
              Rehearse a hard moment
            </Link>
          </div>
          <p className="trust-line">
            <span aria-hidden="true">●</span> Zero typing required · Cloud
            saved · Erasable anytime
          </p>
        </div>
        <FeatureArt />
      </section>

      {plans.length > 0 ? (
        <section className="saved-band page-width" aria-labelledby="saved-title">
          <div>
            <p className="eyebrow">Your prevention proof</p>
            <h2 id="saved-title">A plan is most useful when it reopens fast.</h2>
          </div>
          <div className="saved-mini-grid">
            {plans.slice(0, 2).map((plan) => (
              <Link className="saved-mini-card" key={plan.id} to={`/activate/${plan.id}`}>
                <span>Saved plan</span>
                <strong>{plan.title}</strong>
                <small>Repeat the safety check and activate three steps</small>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="journey-band">
        <div className="page-width">
          <div className="section-heading">
            <p className="eyebrow">Choose what fits now</p>
            <h2>One clear path. No blank prompt.</h2>
          </div>
          <div className="journey-grid">
            <Link className="journey-card yellow" to="/plan/trigger">
              <span className="journey-number">01</span>
              <h3>Plan ahead</h3>
              <p>Turn a predictable trigger into three concrete actions.</p>
              <span className="journey-link">Start a plan →</span>
            </Link>
            <Link className="journey-card violet" to="/rehearse/trigger">
              <span className="journey-number">02</span>
              <h3>Practice the words</h3>
              <p>Hear and rehearse a line that respects your boundary.</p>
              <span className="journey-link">Start rehearsing →</span>
            </Link>
            <Link className="journey-card white" to="/caregiver/facts">
              <span className="journey-number">03</span>
              <h3>Support someone</h3>
              <p>Use observable facts, validation, and one shared action.</p>
              <span className="journey-link">Caregiver path →</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="companion-feature page-width">
        <div className="chat-preview">
          <div className="chat-bubble">
            <span className="avatar">S</span>
            <div>
              <strong>Steady companion</strong>
              <p>Want the line warmer, shorter, or more direct?</p>
            </div>
          </div>
          <span className="sound-wave" aria-hidden="true">▂▄▆█▆▄▂</span>
        </div>
        <div>
          <p className="eyebrow">Guided by Gemini</p>
          <h2>Talk it through without starting from a blank chat.</h2>
          <p>
            A bounded voice companion helps refine calm-time plans and rehearse
            support lines. Safety decisions always stay outside the model.
          </p>
          <Link className="button button-dark" to="/companion/refine-plan">
            Open guided companion
          </Link>
        </div>
      </section>

      <section className="urgent-strip page-width">
        <div>
          <p className="eyebrow">When this is not a planning moment</p>
          <h2>Get a fixed safety route immediately.</h2>
        </div>
        <div className="urgent-actions">
          <Link className="button button-dark" to="/help-now/need">
            I need help now
          </Link>
          <Link className="button button-quiet" to="/emergency">
            Emergency help
          </Link>
        </div>
      </section>

      <p className="welcome-note page-width">
        Signed in as {user?.displayName || "Steady Path member"}.
      </p>
    </>
  );
}
