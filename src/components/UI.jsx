import { Link, NavLink } from "react-router-dom";

export function Brand() {
  return (
    <Link className="brand" to="/home" aria-label="Steady Path home">
      <span className="brand-mark" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span>steady path</span>
    </Link>
  );
}

export function AppShell({ children, user, onSignOut }) {
  return (
    <div className="app-shell">
      <div className="announcement">
        A calm plan for the moment before pressure becomes a decision.
      </div>
      <header className="site-header">
        <Brand />
        <nav aria-label="Primary navigation">
          <NavLink to="/home">Home</NavLink>
          <NavLink to="/history">My plans</NavLink>
          <NavLink to="/resources">Resources</NavLink>
        </nav>
        <div className="header-actions">
          <Link className="help-link" to="/emergency">
            Emergency help
          </Link>
          {user ? (
            <button className="text-button" onClick={onSignOut} type="button">
              Sign out
            </button>
          ) : null}
        </div>
      </header>
      <main id="main-content">{children}</main>
      <footer className="site-footer">
        <Brand />
        <p>
          Steady Path supports preparation and communication. It does not
          replace emergency services or professional care.
        </p>
        <div>
          <Link to="/resources">Reviewed sources</Link>
          <Link to="/settings">Privacy &amp; settings</Link>
          <Link to="/emergency">Emergency help</Link>
        </div>
      </footer>
    </div>
  );
}

export function StepHeading({ eyebrow, title, copy, step, total }) {
  return (
    <header className="step-heading">
      <div className="step-meta">
        <span className="eyebrow">{eyebrow}</span>
        {step ? (
          <span>
            Step {step} of {total}
          </span>
        ) : null}
      </div>
      {step ? (
        <div
          className="progress-track"
          role="progressbar"
          aria-label={`${eyebrow} progress`}
          aria-valuemin="1"
          aria-valuemax={total}
          aria-valuenow={step}
        >
          <span style={{ width: `${(step / total) * 100}%` }} />
        </div>
      ) : null}
      <h1>{title}</h1>
      {copy ? <p className="lead">{copy}</p> : null}
    </header>
  );
}

export function ChoiceGrid({
  options,
  value,
  onSelect,
  label,
  columns = 2,
}) {
  return (
    <div
      className={`choice-grid columns-${columns}`}
      role="group"
      aria-label={label}
    >
      {options.map(([id, title, description], index) => (
        <button
          aria-pressed={value === id}
          className={`choice-card ${value === id ? "selected" : ""}`}
          key={id}
          onClick={() => onSelect(id)}
          type="button"
        >
          <span className={`choice-icon accent-${(index % 5) + 1}`}>
            {title.charAt(0)}
          </span>
          <span>
            <strong>{title}</strong>
            {description ? <small>{description}</small> : null}
          </span>
          <span className="choice-check" aria-hidden="true">
            {value === id ? "✓" : "›"}
          </span>
        </button>
      ))}
    </div>
  );
}

export function BackLink({ to }) {
  return (
    <Link className="back-link" to={to}>
      <span aria-hidden="true">←</span> Back
    </Link>
  );
}

export function ActionBar({
  backTo,
  primaryLabel,
  onPrimary,
  disabled = false,
}) {
  return (
    <div className="action-bar">
      {backTo ? <BackLink to={backTo} /> : <span />}
      <button
        className="button button-primary"
        disabled={disabled}
        onClick={onPrimary}
        type="button"
      >
        {primaryLabel}
        <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}

export function StatusBanner({ tone = "neutral", children, role = "status" }) {
  return (
    <div className={`status-banner ${tone}`} role={role}>
      <span aria-hidden="true">{tone === "warning" ? "!" : "●"}</span>
      <div>{children}</div>
    </div>
  );
}

export function LoadingCard({ label = "Building your steady plan" }) {
  return (
    <div className="loading-card" role="status">
      <div className="loading-orbit" aria-hidden="true">
        <span />
      </div>
      <p className="eyebrow">Gemini is shaping the wording</p>
      <h2>{label}</h2>
      <p>Using your choices, boundaries, and reviewed sources.</p>
    </div>
  );
}
