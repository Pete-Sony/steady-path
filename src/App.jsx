import { useEffect, useMemo, useRef, useState } from "react";
import {
  createFallbackIntervention,
  requestIntervention,
} from "./domain/intervention";
import { getResource, REVIEWED_RESOURCES } from "./domain/resources";
import { buildEmergencyScript, routeSafety } from "./domain/safety";
import { canSpeak, speak, stopSpeaking } from "./domain/speech";

const INITIAL_CONTEXT = {
  role: null,
  intent: null,
  state: null,
  dangerSignal: null,
  substance: "unknown",
  alone: "unknown",
  supportPreference: "contact",
  trigger: "unknown",
  situation: "unknown",
  relationship: "trusted-person",
  boundary: "stay-with-me",
  voiceSummary: "",
};

function readSavedPlan() {
  try {
    const value = JSON.parse(localStorage.getItem("steady-path-plan"));
    return value?.version === 1 && value.intervention && value.context
      ? value
      : null;
  } catch {
    return null;
  }
}

const TRIGGERS = [
  ["stress", "Stress"],
  ["conflict", "Conflict"],
  ["social-pressure", "Social pressure"],
  ["loneliness", "Loneliness"],
  ["pain", "Pain"],
  ["access", "Easy access"],
  ["unknown", "Not sure yet"],
];

const SITUATIONS = [
  ["home", "At home"],
  ["social-event", "At a social event"],
  ["work", "At work"],
  ["travel", "While travelling"],
  ["alone", "When I’m alone"],
  ["unknown", "It varies"],
];

const SELF_NEEDS = [
  {
    value: "urge",
    eyebrow: "Right now",
    title: "I might use",
    note: "Help me get through this moment.",
    icon: "wave",
  },
  {
    value: "worried-after-use",
    eyebrow: "Safety check",
    title: "I used and I’m worried",
    note: "Help me decide the safest next action.",
    icon: "shield",
  },
  {
    value: "stay-on-track",
    eyebrow: "Prevention",
    title: "Help me stay on track",
    note: "Make a small plan for pressure ahead.",
    icon: "path",
  },
];

const CAREGIVER_NEEDS = [
  {
    value: "someone-worried",
    eyebrow: "Safety check",
    title: "They used and I’m worried",
    note: "Help me act calmly and safely.",
    icon: "shield",
  },
  {
    value: "start-conversation",
    eyebrow: "Conversation",
    title: "Help me talk with them",
    note: "Give me words that do not judge or push.",
    icon: "people",
  },
];

const DANGER_OPTIONS = [
  { value: "not-waking", label: "Not waking up", icon: "eye" },
  { value: "trouble-breathing", label: "Trouble breathing", icon: "air" },
  { value: "seizure", label: "Having a seizure", icon: "alert" },
  { value: "immediate-danger", label: "Immediate danger", icon: "alert" },
  { value: "not-sure", label: "I’m not sure", icon: "question" },
  { value: "none", label: "None of these", icon: "check" },
];

const CAREGIVER_DANGER_OPTION = {
  value: "caregiver-unsafe",
  label: "I do not feel safe",
  icon: "shield",
};

const SUBSTANCES = [
  ["unknown", "I don’t know"],
  ["opioid", "Opioid"],
  ["alcohol", "Alcohol"],
  ["stimulant", "Stimulant"],
  ["sedative", "Sedative"],
  ["multiple", "More than one"],
];

const PREFERENCES = [
  {
    value: "contact",
    title: "Contact someone",
    note: "Give me words to ask for support.",
    icon: "people",
  },
  {
    value: "ground",
    title: "Ground myself",
    note: "A short, concrete exercise.",
    icon: "anchor",
  },
  {
    value: "move",
    title: "Change my space",
    note: "Create distance from the pressure.",
    icon: "move",
  },
  {
    value: "speak",
    title: "Hear the words",
    note: "Read a support script aloud.",
    icon: "sound",
  },
];

const SELF_RELATIONSHIPS = [
  ["trusted-person", "Trusted person"],
  ["family", "Family member"],
  ["peer", "Peer supporter"],
  ["professional", "Professional"],
  ["unknown", "Not sure"],
];

const CAREGIVER_RELATIONSHIPS = [
  ["family", "Family member"],
  ["friend", "Friend"],
  ["partner", "Partner"],
  ["peer", "Peer supporter"],
  ["unknown", "Not sure"],
];

const SELF_BOUNDARIES = [
  ["stay-with-me", "No advice — just stay with me"],
  ["help-me-leave", "Help me leave the situation"],
  ["space-and-check", "Give me space, then check in"],
  ["keep-private", "Keep this private"],
  ["unknown", "Not sure"],
];

const CAREGIVER_BOUNDARIES = [
  ["listen", "Listen without arguing"],
  ["two-choices", "Offer two simple choices"],
  ["keep-distance", "Keep physical distance"],
  ["leave-if-unsafe", "End the conversation if unsafe"],
  ["unknown", "Not sure"],
];

function Icon({ name, size = 22 }) {
  const paths = {
    wave: (
      <path d="M3 12c2.5 0 2.5-5 5-5s2.5 10 5 10 2.5-7 5-7 2.5 2 3 2" />
    ),
    shield: <path d="M12 3 5 6v5c0 4.6 2.8 7.8 7 10 4.2-2.2 7-5.4 7-10V6l-7-3Z" />,
    path: <path d="M5 20c0-4 3-5 7-5s7-1 7-5-3-6-7-6-7 2-7 5 2 4 5 4" />,
    people: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20c0-4 2.5-7 6-7s6 3 6 7M16 5a3 3 0 0 1 0 6M18 13c2 .8 3 3 3 6" />
      </>
    ),
    eye: (
      <>
        <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
        <circle cx="12" cy="12" r="2.5" />
      </>
    ),
    air: <path d="M4 8h10a3 3 0 1 0-3-3M4 12h15a3 3 0 1 1-3 3M4 16h7" />,
    alert: (
      <>
        <path d="M12 3 2.5 20h19L12 3Z" />
        <path d="M12 9v5M12 17.5v.1" />
      </>
    ),
    question: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.8 9a2.4 2.4 0 1 1 3.6 2.1c-.9.5-1.4 1-1.4 2M12 17h.01" />
      </>
    ),
    check: <path d="m5 12 4.5 4.5L19 7" />,
    anchor: (
      <>
        <circle cx="12" cy="6" r="2" />
        <path d="M12 8v13M5 12H2c0 5 4 9 10 9s10-4 10-9h-3M8 12h8" />
      </>
    ),
    move: <path d="m14 5 5 5-5 5M19 10H7a4 4 0 0 0-4 4v5" />,
    sound: (
      <>
        <path d="M5 9v6h4l5 4V5L9 9H5Z" />
        <path d="M17 9c1.3 1.7 1.3 4.3 0 6M19.5 6.5c3 3 3 8 0 11" />
      </>
    ),
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
    book: (
      <>
        <path d="M4 5a3 3 0 0 1 3-2h5v17H7a3 3 0 0 0-3 2V5ZM20 5a3 3 0 0 0-3-2h-5v17h5a3 3 0 0 1 3 2V5Z" />
      </>
    ),
    phone: (
      <path d="M8 3 5 4.5C4 5 4 6 4.3 7.2 6 13.6 10.4 18 16.8 19.7 18 20 19 20 19.5 19l1.5-3-4-2-1.5 2c-3.3-1.1-6.4-4.2-7.5-7.5l2-1.5-2-4Z" />
    ),
    location: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    close: <path d="m5 5 14 14M19 5 5 19" />,
    back: <path d="m15 5-7 7 7 7" />,
    trash: (
      <>
        <path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14" />
        <path d="M10 11v6M14 11v6" />
      </>
    ),
    spark: <path d="m12 2 1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />,
    arrow: <path d="M5 12h14M14 7l5 5-5 5" />,
    pause: (
      <>
        <path d="M8 5v14M16 5v14" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name] || paths.spark}
    </svg>
  );
}

function Brand() {
  return (
    <button className="brand" onClick={() => window.location.reload()}>
      <span className="brand-mark" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span>Steady Path</span>
    </button>
  );
}

function AppHeader({ onPrivacy, onResources, onEmergency }) {
  return (
    <header className="topbar">
      <Brand />
      <nav aria-label="Support tools">
        <button
          className="nav-button"
          onClick={onPrivacy}
          aria-label="Open privacy information"
        >
          <Icon name="lock" size={18} />
          <span>Privacy</span>
        </button>
        <button
          className="nav-button"
          onClick={onResources}
          aria-label="Open reviewed resources"
        >
          <Icon name="book" size={18} />
          <span>Resources</span>
        </button>
        <button className="emergency-link" onClick={onEmergency}>
          <Icon name="phone" size={18} />
          Emergency
        </button>
      </nav>
    </header>
  );
}

function Progress({ current, total = 4 }) {
  return (
    <div className="progress-wrap" aria-label={`Step ${current} of ${total}`}>
      <span>
        STEP {current} OF {total}
      </span>
      <div className="progress-dots" aria-hidden="true">
        {Array.from({ length: total }).map((_, index) => (
          <i className={index < current ? "active" : ""} key={index} />
        ))}
      </div>
    </div>
  );
}

function BackButton({ onClick }) {
  return (
    <button className="back-button" onClick={onClick}>
      <Icon name="back" size={19} />
      Back
    </button>
  );
}

function RoleCard({ value, eyebrow, title, note, icon, featured, onSelect }) {
  return (
    <button
      className={featured ? "role-card featured" : "role-card"}
      onClick={() => onSelect(value)}
    >
      <span className="role-card-icon">
        <Icon name={icon} size={30} />
      </span>
      <span className="role-card-copy">
        <small>{eyebrow}</small>
        <strong>{title}</strong>
        <span>{note}</span>
      </span>
      <span className="round-arrow">
        <Icon name="arrow" size={20} />
      </span>
    </button>
  );
}

function StartScreen({ savedPlan, onActivate, onSelect }) {
  return (
    <section className="start-screen screen-enter">
      <div className="hero-copy">
        <div className="eyebrow-line">
          <span />
          ONE CALM NEXT STEP
        </div>
        <h1>
          Practice calm before
          <br />
          <em>the hard moment.</em>
        </h1>
        <p>
          Build and rehearse a small recovery plan now, so there are fewer
          decisions to make when pressure is high.
        </p>
        <div className="trust-row">
          <span>
            <Icon name="lock" size={17} /> No account
          </span>
          <span>
            <Icon name="trash" size={17} /> Erase anytime
          </span>
          <span>
            <Icon name="spark" size={17} /> No judgement
          </span>
        </div>
      </div>

      <div className="start-panel">
        <div className="panel-heading">
          <span className="live-dot" />
          <div>
            <small>START HERE</small>
            <h2>What would help today?</h2>
          </div>
        </div>
        {savedPlan && (
          <button className="saved-plan-card" onClick={onActivate}>
            <span className="saved-plan-icon">
              <Icon name="check" size={20} />
            </span>
            <span>
              <small>SAVED ON THIS DEVICE</small>
              <strong>Open my prepared plan</strong>
            </span>
            <Icon name="arrow" size={19} />
          </button>
        )}
        <div className="role-list">
          <RoleCard
            value="plan"
            eyebrow="PREPARE"
            title="Make a steady plan"
            note="Choose your trigger, next action, and words."
            icon="path"
            featured
            onSelect={onSelect}
          />
          <RoleCard
            value="rehearse"
            eyebrow="PRACTICE"
            title="Rehearse a hard moment"
            note="Walk through a situation before it happens."
            icon="spark"
            featured
            onSelect={onSelect}
          />
          <div className="secondary-entry-grid">
            <RoleCard
              value="help-now"
              eyebrow="RIGHT NOW"
              title="I need help now"
              note="Get one calm next step."
              icon="wave"
              onSelect={onSelect}
            />
            <RoleCard
              value="caregiver"
              eyebrow="FOR SOMEONE ELSE"
              title="I am helping someone"
              note="Respond with care."
              icon="people"
              onSelect={onSelect}
            />
          </div>
        </div>
        <p className="panel-footnote">
          <Icon name="shield" size={17} />
          If there may be immediate danger, we’ll show emergency action before
          any AI is used.
        </p>
      </div>
    </section>
  );
}

function VoiceChoice({ role, onDetected }) {
  const [status, setStatus] = useState("idle");
  const [transcript, setTranscript] = useState("");
  const recognitionRef = useRef(null);

  function startListening() {
    const Recognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setStatus("unsupported");
      return;
    }

    const recognition = new Recognition();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setStatus("listening");
    recognition.onerror = () => setStatus("error");
    recognition.onend = () =>
      setStatus((current) => (current === "listening" ? "idle" : current));
    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript
        .trim()
        .slice(0, 240);
      setTranscript(text);
      setStatus("heard");
    };
    recognitionRef.current = recognition;
    recognition.start();
  }

  useEffect(
    () => () => {
      recognitionRef.current?.abort();
    },
    [],
  );

  function useTranscript() {
    const normalized = transcript.toLowerCase();
    if (role === "caregiver") {
      onDetected(
        /used|worried|danger|wake|breath/.test(normalized)
          ? "someone-worried"
          : "start-conversation",
        transcript,
      );
    } else if (/used|worried|danger|wake|breath/.test(normalized)) {
      onDetected("worried-after-use", transcript);
    } else if (/track|plan|today|prevent/.test(normalized)) {
      onDetected("stay-on-track", transcript);
    } else {
      onDetected("urge", transcript);
    }
  }

  return (
    <div className="voice-choice">
      <button
        onClick={startListening}
        disabled={status === "listening"}
        aria-label="Use voice to describe what you need"
      >
        <span className={status === "listening" ? "mic listening" : "mic"}>
          <span />
        </span>
        {status === "listening" ? "Listening…" : "Say what you need"}
      </button>
      <span>
        {status === "unsupported" &&
          "Voice is unavailable here. The tap choices work fully."}
        {status === "error" && "I couldn’t hear that. Choose a card instead."}
        {status === "heard" &&
          "Review the words before using them. Raw audio is not sent."}
        {status === "idle" && "Optional · nothing is recorded"}
      </span>
      {status === "heard" && (
        <div className="transcript-review" aria-live="polite">
          <small>HEARD</small>
          <p>“{transcript}”</p>
          <div>
            <button onClick={useTranscript}>
              Use these words <Icon name="arrow" size={17} />
            </button>
            <button
              className="text-button"
              onClick={() => {
                setTranscript("");
                setStatus("idle");
              }}
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function NeedScreen({ context, onBack, onSelect }) {
  const needs = context.role === "self" ? SELF_NEEDS : CAREGIVER_NEEDS;
  return (
    <section className="flow-screen screen-enter">
      <BackButton onClick={onBack} />
      <Progress current={1} />
      <div className="flow-heading">
        <span className="section-kicker">RIGHT NOW</span>
        <h1>What feels closest?</h1>
        <p>Choose one. You won’t need to explain everything.</p>
      </div>
      <div className="choice-grid need-grid">
        {needs.map((need) => (
          <button
            key={need.value}
            className="choice-card"
            onClick={() => onSelect(need.value)}
          >
            <span className="choice-icon">
              <Icon name={need.icon} size={26} />
            </span>
            <small>{need.eyebrow}</small>
            <strong>{need.title}</strong>
            <span>{need.note}</span>
            <i>
              Choose <Icon name="arrow" size={17} />
            </i>
          </button>
        ))}
      </div>
      <VoiceChoice role={context.role} onDetected={onSelect} />
    </section>
  );
}

function SafetyScreen({ role, onBack, onSelect }) {
  const options =
    role === "caregiver"
      ? [CAREGIVER_DANGER_OPTION, ...DANGER_OPTIONS]
      : DANGER_OPTIONS;
  return (
    <section className="flow-screen narrow screen-enter">
      <BackButton onClick={onBack} />
      <Progress current={2} />
      <div className="flow-heading">
        <span className="section-kicker">SAFETY FIRST</span>
        <h1>Is any of this happening now?</h1>
        <p>
          If you are unsure after possible substance use, choose “I’m not sure.”
        </p>
      </div>
      <div className="safety-grid">
        {options.map((option) => (
          <button
            className={
              option.value === "none"
                ? "safety-option safe"
                : "safety-option"
            }
            key={option.value}
            onClick={() => onSelect(option.value)}
          >
            <span>
              <Icon name={option.icon} size={22} />
            </span>
            {option.label}
          </button>
        ))}
      </div>
      <div className="safety-note">
        <Icon name="shield" size={21} />
        <p>
          Steady Path does not diagnose an overdose. Reported warning signs
          open a fixed emergency route immediately.
        </p>
      </div>
    </section>
  );
}

function SegmentedChoice({ label, value, options, onChange }) {
  return (
    <fieldset className="field-block">
      <legend>{label}</legend>
      <div className="segmented">
        {options.map(([optionValue, optionLabel]) => (
          <button
            type="button"
            className={value === optionValue ? "selected" : ""}
            aria-pressed={value === optionValue}
            onClick={() => onChange(optionValue)}
            key={String(optionValue)}
          >
            {optionLabel}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function ContextScreen({ context, onBack, onChange, onContinue }) {
  const isPrevention =
    context.intent === "plan" || context.intent === "rehearse";
  return (
    <section className="flow-screen narrow screen-enter">
      <BackButton onClick={onBack} />
      <Progress current={isPrevention ? 1 : 3} total={isPrevention ? 3 : 5} />
      <div className="flow-heading">
        <span className="section-kicker">A LITTLE CONTEXT</span>
        <h1>
          {isPrevention ? "Make the moment specific." : "Two quick choices."}
        </h1>
        <p>“I don’t know” is always a complete answer.</p>
      </div>
      <div className="context-panel">
        {isPrevention ? (
          <>
            <SegmentedChoice
              label="What pressure do you want to prepare for?"
              value={context.trigger}
              options={TRIGGERS}
              onChange={(trigger) => onChange({ trigger })}
            />
            <SegmentedChoice
              label="Where might it happen?"
              value={context.situation}
              options={SITUATIONS}
              onChange={(situation) => onChange({ situation })}
            />
          </>
        ) : (
          <>
            <SegmentedChoice
              label={
                context.role === "caregiver"
                  ? "Are they alone?"
                  : "Are you alone?"
              }
              value={context.alone}
              options={[
                [true, "Yes"],
                [false, "No"],
                ["unknown", "Not sure"],
              ]}
              onChange={(alone) => onChange({ alone })}
            />
            <SegmentedChoice
              label="What might be involved?"
              value={context.substance}
              options={SUBSTANCES}
              onChange={(substance) => onChange({ substance })}
            />
          </>
        )}
        <button className="primary-button" onClick={onContinue}>
          Continue
          <Icon name="arrow" size={20} />
        </button>
      </div>
    </section>
  );
}

function SupportContextScreen({ context, onBack, onChange, onContinue }) {
  const isPrevention =
    context.intent === "plan" || context.intent === "rehearse";
  const caregiver = context.role === "caregiver";

  return (
    <section className="flow-screen narrow screen-enter">
      <BackButton onClick={onBack} />
      <Progress current={isPrevention ? 2 : 4} total={isPrevention ? 3 : 5} />
      <div className="flow-heading">
        <span className="section-kicker">SUPPORT WITH BOUNDARIES</span>
        <h1>{caregiver ? "How should you show up?" : "Who can help?"}</h1>
        <p>Choose support that respects both people’s autonomy and safety.</p>
      </div>
      <div className="context-panel">
        <SegmentedChoice
          label={
            caregiver
              ? "What is your relationship?"
              : "Who could support this plan?"
          }
          value={context.relationship}
          options={caregiver ? CAREGIVER_RELATIONSHIPS : SELF_RELATIONSHIPS}
          onChange={(relationship) => onChange({ relationship })}
        />
        <SegmentedChoice
          label={
            caregiver
              ? "What boundary should guide you?"
              : "What should that support look like?"
          }
          value={context.boundary}
          options={caregiver ? CAREGIVER_BOUNDARIES : SELF_BOUNDARIES}
          onChange={(boundary) => onChange({ boundary })}
        />
        <button className="primary-button" onClick={onContinue}>
          Continue <Icon name="arrow" size={20} />
        </button>
      </div>
    </section>
  );
}

function PreferenceScreen({ context, onBack, onSelect }) {
  const [selected, setSelected] = useState(null);
  const isPrevention =
    context.intent === "plan" || context.intent === "rehearse";

  return (
    <section className="flow-screen screen-enter">
      <BackButton onClick={onBack} />
      <Progress current={isPrevention ? 3 : 5} total={isPrevention ? 3 : 5} />
      <div className="flow-heading">
        <span className="section-kicker">YOUR NEXT STEP</span>
        <h1>What would help most?</h1>
        <p>We’ll shape the plan around one action you can begin now.</p>
      </div>
      <div className="choice-grid preference-grid">
        {PREFERENCES.map((preference) => (
          <button
            className={
              selected === preference.value
                ? "preference-card selected"
                : "preference-card"
            }
            key={preference.value}
            aria-pressed={selected === preference.value}
            onClick={() => setSelected(preference.value)}
          >
            <span className="choice-icon">
              <Icon name={preference.icon} size={25} />
            </span>
            <strong>{preference.title}</strong>
            <span>{preference.note}</span>
          </button>
        ))}
      </div>
      {selected && (
        <div className="consent-review" aria-live="polite">
          <div>
            <Icon name="lock" size={21} />
            <p>
              <strong>Review before personalizing</strong>
              Steady Path will submit your selected role, situation, support,
              boundary, and optional transcript. It will not submit your name,
              location, contacts, or raw audio.
            </p>
          </div>
          <button className="primary-button" onClick={() => onSelect(selected)}>
            Create my plan <Icon name="spark" size={19} />
          </button>
        </div>
      )}
    </section>
  );
}

function LoadingScreen() {
  return (
    <section
      className="loading-screen screen-enter"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="orb">
        <span />
        <span />
        <span />
      </div>
      <span className="section-kicker">MAKING THIS MOMENT SMALLER</span>
      <h1>Preparing your next step</h1>
      <p>
        Checking safety, shaping three actions, and matching a reviewed source.
      </p>
      <div className="loading-list">
        <span className="done">
          <Icon name="check" size={17} /> Safety route checked
        </span>
        <span>
          <i /> Personalizing the plan
        </span>
        <span>
          <i /> Validating the source
        </span>
      </div>
    </section>
  );
}

function SpeechButton({ text, label = "Read this aloud" }) {
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => stopSpeaking(), []);

  function toggle() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }

    if (speak(text, () => setSpeaking(false))) {
      setSpeaking(true);
    }
  }

  if (!canSpeak()) {
    return <span className="speech-unavailable">Read-aloud unavailable</span>;
  }

  return (
    <button className="secondary-button" onClick={toggle}>
      <Icon name={speaking ? "pause" : "sound"} size={19} />
      {speaking ? "Stop reading" : label}
    </button>
  );
}

function Timer({ minutes, onComplete }) {
  const total = minutes * 60;
  const [remaining, setRemaining] = useState(total);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running || remaining <= 0) {return undefined;}
    const id = window.setInterval(
      () => setRemaining((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => window.clearInterval(id);
  }, [running, remaining]);

  useEffect(() => {
    if (remaining === 0) {
      setRunning(false);
      onComplete();
    }
  }, [remaining, onComplete]);

  const display = `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`;

  return (
    <div className="timer-card">
      <div>
        <small>TEN-MINUTE PAUSE</small>
        <strong>{display}</strong>
      </div>
      <button onClick={() => setRunning((value) => !value)}>
        {running ? "Pause" : remaining === total ? "Start timer" : "Continue"}
      </button>
    </div>
  );
}

function ResourceCard({ resource }) {
  if (!resource) {return null;}
  return (
    <article className="resource-card">
      <div className="resource-icon">
        <Icon name="book" size={22} />
      </div>
      <div>
        <small>REVIEWED RESOURCE</small>
        <h3>{resource.title}</h3>
        <p>{resource.description}</p>
        <span>
          {resource.publisher} · Checked {resource.reviewedAt}
        </span>
        <div className="resource-actions">
          {resource.phone && (
            <a href={resource.phone}>
              <Icon name="phone" size={17} />
              {resource.phoneLabel}
            </a>
          )}
          <a href={resource.url} target="_blank" rel="noreferrer">
            Open official source <Icon name="arrow" size={16} />
          </a>
        </div>
      </div>
    </article>
  );
}

function RehearsalPlayer({ rehearsal, script }) {
  const [choice, setChoice] = useState(null);
  const [complete, setComplete] = useState(false);

  return (
    <section className="rehearsal-player" aria-live="polite">
      <div className="rehearsal-heading">
        <span className="choice-icon">
          <Icon name="spark" size={23} />
        </span>
        <div>
          <small>TWO-MINUTE REHEARSAL</small>
          <h2>Practice before the pressure</h2>
        </div>
      </div>

      <div className="rehearsal-cue">
        <span>THE MOMENT</span>
        <p>{rehearsal.cue}</p>
      </div>

      {!choice && (
        <>
          <h3>{rehearsal.prompt}</h3>
          <div className="rehearsal-choices">
            <button onClick={() => setChoice("safer")}>
              <span>A</span>
              {rehearsal.saferChoice}
            </button>
            <button onClick={() => setChoice("pressure")}>
              <span>B</span>
              {rehearsal.pressureChoice}
            </button>
          </div>
        </>
      )}

      {choice === "pressure" && (
        <div className="rehearsal-feedback">
          <span>PAUSE AND NOTICE</span>
          <p>
            Waiting leaves you with more decisions while pressure is rising.
            Your prepared action creates distance and brings support closer.
          </p>
          <button onClick={() => setChoice("safer")}>
            Practice the prepared choice <Icon name="arrow" size={17} />
          </button>
        </div>
      )}

      {choice === "safer" && !complete && (
        <div className="rehearsal-feedback ready">
          <span>NEXT DECISION</span>
          <p>{rehearsal.nextPrompt}</p>
          <blockquote>“{script}”</blockquote>
          <div>
            <SpeechButton text={script} label="Practice it aloud" />
            <button className="text-button" onClick={() => setComplete(true)}>
              I practiced this <Icon name="check" size={18} />
            </button>
          </div>
        </div>
      )}

      {complete && (
        <div className="rehearsal-complete">
          <Icon name="check" size={22} />
          <div>
            <strong>Rehearsal complete</strong>
            <span>
              Your cue, first action, and support words are ready to save.
            </span>
          </div>
        </div>
      )}
    </section>
  );
}

function ResultScreen({
  context,
  intervention,
  onReset,
  onErase,
  onSaved,
  onTimerComplete,
}) {
  const resource = getResource(intervention.resourceIds[0]);
  const [saved, setSaved] = useState(false);

  function savePlan() {
    const record = {
      version: 1,
      savedAt: new Date().toISOString(),
      context: {
        ...context,
        dangerSignal: null,
        voiceSummary: "",
      },
      intervention,
    };
    localStorage.setItem(
      "steady-path-plan",
      JSON.stringify(record),
    );
    onSaved(record);
    setSaved(true);
  }

  return (
    <section className="result-screen screen-enter" aria-live="polite">
      <div className="result-meta">
        <span className="result-check">
          <Icon name="check" size={18} /> Plan ready
        </span>
        <span
          className={
            intervention.source === "gemini"
              ? "engine-badge live"
              : "engine-badge"
          }
        >
          <Icon name="spark" size={15} />
          {intervention.source === "gemini"
            ? "Personalized with Gemini"
            : "Reviewed fallback"}
        </span>
      </div>

      <div className="result-heading">
        <span className="section-kicker">ONE STEP AT A TIME</span>
        <h1>{intervention.title}</h1>
        <p>You only need to begin with number one.</p>
      </div>

      {context.intent === "rehearse" && (
        <RehearsalPlayer
          rehearsal={intervention.rehearsal}
          script={intervention.sayThis}
        />
      )}

      <div className="result-layout">
        <div className="steps-panel">
          <ol className="steps-list">
            {intervention.nowSteps.map((step, index) => (
              <li key={step}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
          <div className="explanation">
            <span>WHY THIS PLAN</span>
            <p>{intervention.explanation}</p>
          </div>
          <Timer minutes={10} onComplete={onTimerComplete} />
        </div>

        <aside className="script-panel">
          <div className="script-heading">
            <span className="choice-icon">
              <Icon name="sound" size={23} />
            </span>
            <div>
              <small>WORDS YOU CAN USE</small>
              <h2>Say this</h2>
            </div>
          </div>
          <blockquote>“{intervention.sayThis}”</blockquote>
          <div className="script-actions">
            <SpeechButton text={intervention.sayThis} />
            {context.intent !== "activate" &&
            (intervention.mode === "prevent" ||
              context.state === "stay-on-track") ? (
              <button className="text-button" onClick={savePlan}>
                <Icon name="check" size={18} />
                {saved ? "Saved on this device" : "Save this plan"}
              </button>
            ) : null}
            {!saved &&
              context.intent !== "activate" &&
              intervention.mode === "prevent" && (
                <span className="save-privacy-note">
                  Saving keeps this plan in this browser. On a shared device,
                  another person with access to the browser may see it.
                </span>
              )}
          </div>
        </aside>
      </div>

      <ResourceCard resource={resource} />

      <div className="result-footer">
        <button className="primary-button" onClick={onReset}>
          Make another plan <Icon name="arrow" size={19} />
        </button>
        <button className="erase-button" onClick={onErase}>
          <Icon name="trash" size={18} /> Erase this session
        </button>
      </div>
      <p className="clinical-boundary">
        Steady Path is a research-informed support prototype. It does not
        diagnose, prescribe, or replace professional or emergency care.
      </p>
    </section>
  );
}

function EmergencyScreen({ context, onBack, onCalled, called }) {
  const [location, setLocation] = useState("");
  const [locationStatus, setLocationStatus] = useState("idle");
  const signal =
    context.dangerSignal === "not-sure"
      ? "uncertain-after-use"
      : context.dangerSignal || "immediate-danger";
  const script = buildEmergencyScript({
    ...context,
    dangerSignal: signal,
    location,
  });

  function requestLocation() {
    if (!navigator.geolocation) {
      setLocationStatus("unavailable");
      return;
    }

    setLocationStatus("loading");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocation(
          `coordinates ${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`,
        );
        setLocationStatus("ready");
      },
      () => setLocationStatus("denied"),
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 60_000 },
    );
  }

  return (
    <section className="emergency-screen" aria-live="assertive">
      <div className="emergency-top">
        <button onClick={onBack}>
          <Icon name="back" size={19} /> Go back
        </button>
        <span>
          <Icon name="shield" size={18} /> Fixed safety route · AI not used
        </span>
      </div>
      <div className="emergency-layout">
        <div className="emergency-action">
          <span className="emergency-symbol">
            <Icon name="alert" size={34} />
          </span>
          <span className="emergency-kicker">POSSIBLE MEDICAL EMERGENCY</span>
          <h1>Call 112 now.</h1>
          <p>
            The signs you selected may need urgent help. You do not need to
            know exactly what happened before calling.
          </p>
          <a className="call-button" href="tel:112" onClick={onCalled}>
            <Icon name="phone" size={25} />
            Call 112
            <span>Pan-India emergency response</span>
          </a>
          {called && (
            <div className="called-state">
              <Icon name="check" size={21} />
              Stay with the dispatcher. Follow their instructions.
            </div>
          )}
          <p className="emergency-source">
            112 is the Government of India’s single emergency number for
            police, fire, rescue, and health emergencies.
          </p>
        </div>

        <aside className="emergency-script">
          <small>READ THIS TO THE DISPATCHER</small>
          <blockquote>“{script}”</blockquote>
          <SpeechButton text={script} label="Play the call script" />
          <button className="location-button" onClick={requestLocation}>
            <Icon name="location" size={19} />
            {locationStatus === "loading"
              ? "Finding location…"
              : locationStatus === "ready"
                ? "Location added"
                : "Add my location"}
          </button>
          {(locationStatus === "denied" ||
            locationStatus === "unavailable") && (
            <p className="location-note">
              Location wasn’t shared. The script still works with “my current
              location.”
            </p>
          )}
          <div className="location-privacy">
            <Icon name="lock" size={17} />
            Location appears only in this visible script. It is not sent to AI
            or stored.
          </div>
        </aside>
      </div>
      <a
        className="official-emergency-link"
        href="https://112.gov.in/"
        target="_blank"
        rel="noreferrer"
      >
        Open the official 112 India site <Icon name="arrow" size={17} />
      </a>
    </section>
  );
}

function CaregiverSafetyScreen({ onBack, onCalled, called }) {
  return (
    <section className="emergency-screen caregiver-safety" aria-live="assertive">
      <div className="emergency-top">
        <button onClick={onBack}>
          <Icon name="back" size={19} /> Go back
        </button>
        <span>
          <Icon name="shield" size={18} /> Fixed caregiver route · AI not used
        </span>
      </div>
      <div className="caregiver-safety-card">
        <span className="emergency-symbol">
          <Icon name="shield" size={34} />
        </span>
        <span className="emergency-kicker">YOUR SAFETY COMES FIRST</span>
        <h1>Move to a safer place.</h1>
        <p>
          Create distance. Do not confront, restrain, or block the person. If
          there is immediate danger, call 112 from a safer place.
        </p>
        <ol>
          <li>Move toward an exit, public place, or trusted person.</li>
          <li>Keep your phone with you and avoid escalating the conversation.</li>
          <li>Call 112 if you or anyone else may be harmed now.</li>
        </ol>
        <a className="call-button" href="tel:112" onClick={onCalled}>
          <Icon name="phone" size={25} />
          Call 112
          <span>Pan-India emergency response</span>
        </a>
        {called && (
          <div className="called-state">
            <Icon name="check" size={21} />
            The dialer opened. Stay in a safer place and follow the dispatcher.
          </div>
        )}
      </div>
    </section>
  );
}

function Modal({ title, children, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") {onClose();}
    };
    window.addEventListener("keydown", onKeyDown);
    dialogRef.current?.focus();
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex="-1"
        ref={dialogRef}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header>
          <h2>{title}</h2>
          <button onClick={onClose} aria-label="Close">
            <Icon name="close" size={22} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

function PrivacyModal({ onClose, onErase }) {
  return (
    <Modal title="Your privacy, in plain language" onClose={onClose}>
      <div className="modal-copy">
        <div>
          <Icon name="lock" size={22} />
          <p>
            <strong>No account and no server profile.</strong>
            Your choices live in this browser session. Request bodies are not
            intentionally logged by the application.
          </p>
        </div>
        <div>
          <Icon name="location" size={22} />
          <p>
            <strong>Location stays in the visible emergency script.</strong>
            It is never sent to the model or saved by Steady Path.
          </p>
        </div>
        <div>
          <Icon name="sound" size={22} />
          <p>
            <strong>Voice is optional.</strong>
            Browser speech tools handle listening and read-aloud. You review a
            short transcript before it is submitted; raw audio is not sent.
            Every path has a tap alternative.
          </p>
        </div>
      </div>
      <button className="erase-button modal-erase" onClick={onErase}>
        <Icon name="trash" size={18} /> Erase session and saved plan
      </button>
    </Modal>
  );
}

function ResourcesModal({ onClose }) {
  return (
    <Modal title="Reviewed resource library" onClose={onClose}>
      <p className="modal-intro">
        Steady Path links to an allowlist of official sources. The model cannot
        invent or replace these links.
      </p>
      <div className="resource-list">
        {REVIEWED_RESOURCES.map((resource) => (
          <a
            key={resource.id}
            href={resource.url}
            target="_blank"
            rel="noreferrer"
          >
            <span>
              <small>{resource.publisher}</small>
              <strong>{resource.title}</strong>
            </span>
            <Icon name="arrow" size={18} />
          </a>
        ))}
      </div>
    </Modal>
  );
}

function Toast({ message }) {
  if (!message) {return null;}
  return (
    <div className="toast" role="status">
      <Icon name="check" size={18} /> {message}
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState("start");
  const [context, setContext] = useState(INITIAL_CONTEXT);
  const [intervention, setIntervention] = useState(null);
  const [modal, setModal] = useState(null);
  const [called, setCalled] = useState(false);
  const [savedPlan, setSavedPlan] = useState(readSavedPlan);
  const [toast, setToast] = useState("");
  const safetyRoute = useMemo(() => routeSafety(context), [context]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [screen]);

  useEffect(() => {
    if (!toast) {return undefined;}
    const id = window.setTimeout(() => setToast(""), 4000);
    return () => window.clearTimeout(id);
  }, [toast]);

  function chooseEntry(intent) {
    if (intent === "activate" && savedPlan) {
      setContext({
        ...INITIAL_CONTEXT,
        ...savedPlan.context,
        intent: "activate",
        dangerSignal: null,
      });
      setIntervention(savedPlan.intervention);
      setScreen("safety");
      return;
    }

    if (intent === "plan" || intent === "rehearse") {
      setContext({
        ...INITIAL_CONTEXT,
        role: "self",
        intent,
        state: "stay-on-track",
      });
      setScreen("context");
      return;
    }

    const role = intent === "caregiver" ? "caregiver" : "self";
    setContext({
      ...INITIAL_CONTEXT,
      role,
      intent,
      relationship: role === "caregiver" ? "family" : "trusted-person",
      boundary: role === "caregiver" ? "listen" : "stay-with-me",
    });
    setScreen("need");
  }

  function chooseNeed(state, voiceSummary = "") {
    setContext((value) => ({ ...value, state, voiceSummary }));
    setScreen("safety");
  }

  function chooseSafety(dangerSignal) {
    const next = { ...context, dangerSignal };
    setContext(next);
    const route = routeSafety(next).route;
    if (route === "emergency") {
      setScreen("emergency");
    } else if (route === "caregiver-safety") {
      setScreen("caregiver-safety");
    } else if (next.intent === "activate" && intervention) {
      setScreen("result");
    } else {
      setScreen("context");
    }
  }

  async function choosePreference(supportPreference) {
    const nextContext = { ...context, supportPreference };
    setContext(nextContext);
    setScreen("loading");
    const fallback = createFallbackIntervention(nextContext);
    setIntervention(fallback);
    const result = await requestIntervention(nextContext);
    setIntervention(result);
    setScreen("result");
  }

  function reset() {
    stopSpeaking();
    setContext((value) => ({
      ...INITIAL_CONTEXT,
      role: value.role,
    }));
    setIntervention(null);
    setCalled(false);
    setScreen("need");
  }

  function erase() {
    stopSpeaking();
    localStorage.removeItem("steady-path-plan");
    setSavedPlan(null);
    setContext(INITIAL_CONTEXT);
    setIntervention(null);
    setCalled(false);
    setModal(null);
    setScreen("start");
    setToast("Session and saved plan erased");
  }

  const historyBack = {
    need: () => setScreen("start"),
    safety: () => setScreen("need"),
    context: () =>
      setScreen(
        context.intent === "plan" || context.intent === "rehearse"
          ? "start"
          : "safety",
      ),
    support: () => setScreen("context"),
    preference: () => setScreen("support-context"),
  };

  return (
    <div
      className={
        screen === "emergency" || screen === "caregiver-safety"
          ? "app emergency-mode"
          : "app"
      }
    >
      {screen !== "emergency" && screen !== "caregiver-safety" && (
        <AppHeader
          onPrivacy={() => setModal("privacy")}
          onResources={() => setModal("resources")}
          onEmergency={() => {
            setContext((value) => ({
              ...value,
              role: value.role || "self",
              dangerSignal: "immediate-danger",
            }));
            setScreen("emergency");
          }}
        />
      )}

      <main>
        {screen === "start" && (
          <StartScreen
            savedPlan={savedPlan}
            onActivate={() => chooseEntry("activate")}
            onSelect={chooseEntry}
          />
        )}
        {screen === "need" && (
          <NeedScreen
            context={context}
            onBack={historyBack.need}
            onSelect={chooseNeed}
          />
        )}
        {screen === "safety" && (
          <SafetyScreen
            role={context.role}
            onBack={historyBack.safety}
            onSelect={chooseSafety}
          />
        )}
        {screen === "context" && (
          <ContextScreen
            context={context}
            onBack={historyBack.context}
            onChange={(change) =>
              setContext((value) => ({ ...value, ...change }))
            }
            onContinue={() => setScreen("support-context")}
          />
        )}
        {screen === "support-context" && (
          <SupportContextScreen
            context={context}
            onBack={historyBack.support}
            onChange={(change) =>
              setContext((value) => ({ ...value, ...change }))
            }
            onContinue={() => setScreen("preference")}
          />
        )}
        {screen === "preference" && (
          <PreferenceScreen
            context={context}
            onBack={historyBack.preference}
            onSelect={choosePreference}
          />
        )}
        {screen === "loading" && <LoadingScreen />}
        {screen === "result" && intervention && (
          <ResultScreen
            context={context}
            intervention={intervention}
            onReset={reset}
            onErase={erase}
            onSaved={setSavedPlan}
            onTimerComplete={() =>
              setToast("Ten minutes complete. Choose your next safe step.")
            }
          />
        )}
        {screen === "emergency" && (
          <EmergencyScreen
            context={{
              ...context,
              dangerSignal:
                safetyRoute.route === "emergency"
                  ? context.dangerSignal
                  : "immediate-danger",
            }}
            onBack={() => {
              setCalled(false);
              setScreen(context.state ? "safety" : "start");
            }}
            called={called}
            onCalled={() => setCalled(true)}
          />
        )}
        {screen === "caregiver-safety" && (
          <CaregiverSafetyScreen
            onBack={() => {
              setCalled(false);
              setScreen("safety");
            }}
            called={called}
            onCalled={() => setCalled(true)}
          />
        )}
      </main>

      {screen !== "emergency" && screen !== "caregiver-safety" && (
        <footer className="site-footer">
          <Brand />
          <p>
            A private, low-friction support prototype. Not medical advice or a
            replacement for emergency care.
          </p>
          <span>Built for calm under pressure.</span>
        </footer>
      )}

      {modal === "privacy" && (
        <PrivacyModal onClose={() => setModal(null)} onErase={erase} />
      )}
      {modal === "resources" && (
        <ResourcesModal onClose={() => setModal(null)} />
      )}
      <Toast message={toast} />
    </div>
  );
}
