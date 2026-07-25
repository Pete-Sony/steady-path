import { Link } from "react-router-dom";
import { StatusBanner, StepHeading } from "../components/UI";

export function HistoryScreen({ plans, loading, onDelete }) {
  return (
    <section className="library-page page-width">
      <StepHeading
        copy="Your cloud-saved plans can be reopened, exported, or erased."
        eyebrow="My plans"
        title="Ready before pressure arrives."
      />
      {loading ? <p role="status">Loading your plans…</p> : null}
      {!loading && plans.length === 0 ? (
        <div className="empty-state inset">
          <div className="empty-orb" aria-hidden="true">↗</div>
          <h2>No saved plans yet.</h2>
          <p>Make one calm-time plan, then reopen it in a single action.</p>
          <Link className="button button-primary" to="/plan/trigger">
            Make a steady plan
          </Link>
        </div>
      ) : (
        <div className="plan-library-grid">
          {plans.map((plan) => (
            <article className="library-card" key={plan.id}>
              <div>
                <span className="plan-badge">Cloud saved</span>
                <h2>{plan.title}</h2>
                <p>
                  {plan.intervention.nowSteps[0]}
                </p>
                <small>
                  Updated {new Date(plan.updatedAt).toLocaleDateString()}
                </small>
              </div>
              <div className="button-row">
                <Link className="button button-primary" to={`/activate/${plan.id}`}>
                  Activate plan
                </Link>
                <button
                  className="button button-quiet"
                  onClick={() => onDelete(plan.id)}
                  type="button"
                >
                  Erase
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      <StatusBanner>
        <strong>Your account is not a monitoring feed.</strong>
        <p>
          Caregivers cannot see plans unless you explicitly export and share
          one outside Steady Path.
        </p>
      </StatusBanner>
    </section>
  );
}
