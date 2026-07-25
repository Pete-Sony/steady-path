import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { LoadingCard, StatusBanner, StepHeading } from "../components/UI";
import { getIdentityToken } from "../services/firebase";

const CHOICES = [
  ["make-warmer", "Make the line warmer"],
  ["make-direct", "Make the line more direct"],
  ["make-shorter", "Make it shorter"],
  ["practice-again", "Practise it again"],
  ["next-step", "Choose the next step"],
  ["explain-source", "Explain the reviewed source"],
];

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return window.btoa(binary);
}

function base64ToInt16(base64) {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Int16Array(bytes.buffer);
}

async function playPcm(base64, audioContextRef) {
  const samples = base64ToInt16(base64);
  const context =
    audioContextRef.current ||
    new window.AudioContext({ sampleRate: 24_000 });
  audioContextRef.current = context;
  const buffer = context.createBuffer(1, samples.length, 24_000);
  const channel = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) {
    channel[index] = samples[index] / 32768;
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.start();
}

function LiveVoicePanel({ context, onClose }) {
  const [status, setStatus] = useState("connecting");
  const [transcript, setTranscript] = useState("");
  const [turns, setTurns] = useState(0);
  const sessionRef = useRef(null);
  const streamRef = useRef(null);
  const inputContextRef = useRef(null);
  const outputContextRef = useRef(null);
  const processorRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function connect() {
      try {
        const identityToken = await getIdentityToken();
        const response = await fetch("/api/live-token", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(identityToken
              ? { Authorization: `Bearer ${identityToken}` }
              : {}),
          },
          body: JSON.stringify({ capability: "rehearse-line" }),
        });
        if (!response.ok) {
          throw new Error("live-token-failed");
        }
        const { token, model } = await response.json();
        const { GoogleGenAI, Modality } = await import("@google/genai");
        const ai = new GoogleGenAI({
          apiKey: token,
          httpOptions: { apiVersion: "v1alpha" },
        });
        const session = await ai.live.connect({
          model,
          callbacks: {
            onopen: () => {
              if (active) {
                setStatus("ready");
              }
            },
            onmessage: (message) => {
              const parts = message.serverContent?.modelTurn?.parts || [];
              for (const part of parts) {
                if (part.inlineData?.data) {
                  playPcm(part.inlineData.data, outputContextRef);
                }
              }
              const inputText =
                message.serverContent?.inputTranscription?.text;
              const outputText =
                message.serverContent?.outputTranscription?.text;
              if (inputText || outputText) {
                setTranscript((current) =>
                  `${current} ${inputText || outputText}`.trim().slice(-800),
                );
              }
              if (message.serverContent?.turnComplete) {
                setTurns((current) => current + 1);
                setStatus("ready");
              }
            },
            onerror: () => setStatus("error"),
            onclose: () => {
              if (active) {
                setStatus("closed");
              }
            },
          },
          config: {
            responseModalities: [Modality.AUDIO],
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction: {
              parts: [
                {
                  text:
                    "You are Steady Path's bounded calm-time rehearsal companion. Help the adult rehearse one short support or exit line. Be warm, concise, non-stigmatizing, and user-controlled. Never assess safety, provide medical advice, claim an action occurred, or continue beyond the current rehearsal. If danger is mentioned, say to stop and use the app's fixed safety check.",
                },
              ],
            },
          },
        });
        sessionRef.current = session;
      } catch {
        setStatus("error");
      }
    }

    connect();
    const cutoff = window.setTimeout(() => {
      setStatus("closed");
      sessionRef.current?.close();
    }, 8 * 60 * 1000);

    return () => {
      active = false;
      window.clearTimeout(cutoff);
      sessionRef.current?.close();
      streamRef.current?.getTracks().forEach((track) => track.stop());
      processorRef.current?.disconnect();
      inputContextRef.current?.close();
      outputContextRef.current?.close();
    };
  }, []);

  async function startTalking() {
    if (turns >= 6 || !sessionRef.current) {
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const audioContext = new window.AudioContext({ sampleRate: 16_000 });
      inputContextRef.current = audioContext;
      const source = audioContext.createMediaStreamSource(stream);
      const processor = audioContext.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;
      processor.onaudioprocess = (event) => {
        const floats = event.inputBuffer.getChannelData(0);
        const pcm = new Int16Array(floats.length);
        for (let index = 0; index < floats.length; index += 1) {
          const sample = Math.max(-1, Math.min(1, floats[index]));
          pcm[index] = sample < 0 ? sample * 32768 : sample * 32767;
        }
        sessionRef.current?.sendRealtimeInput({
          audio: {
            data: arrayBufferToBase64(pcm.buffer),
            mimeType: "audio/pcm;rate=16000",
          },
        });
      };
      source.connect(processor);
      processor.connect(audioContext.destination);
      setStatus("recording");
    } catch {
      setStatus("error");
    }
  }

  function stopTalking() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    processorRef.current?.disconnect();
    inputContextRef.current?.close();
    sessionRef.current?.sendRealtimeInput({ audioStreamEnd: true });
    setStatus("thinking");
  }

  return (
    <section className="live-panel" aria-labelledby="live-title">
      <div className="live-header">
        <div>
          <p className="eyebrow">Gemini Live · Push to talk</p>
          <h2 id="live-title">Practise one line out loud.</h2>
        </div>
        <button className="button button-quiet" onClick={onClose} type="button">
          Close voice
        </button>
      </div>
      <div className="live-visual" aria-hidden="true">
        <span className={status === "recording" ? "active" : ""}>▂▄▆█▆▄▂</span>
      </div>
      <p className="live-status" role="status">
        {status === "connecting" && "Connecting a private short-lived session…"}
        {status === "ready" && "Ready. Press once to speak."}
        {status === "recording" && "Listening. Press stop when finished."}
        {status === "thinking" && "Steady companion is responding…"}
        {status === "error" && "Live voice is unavailable. The guided tap path still works."}
        {status === "closed" && "This bounded voice session has ended."}
      </p>
      {status === "recording" ? (
        <button className="button button-record recording" onClick={stopTalking} type="button">
          Stop and respond
        </button>
      ) : (
        <button
          className="button button-primary"
          disabled={status !== "ready" || turns >= 6}
          onClick={startTalking}
          type="button"
        >
          Push to talk
        </button>
      )}
      {transcript ? (
        <details>
          <summary>Review this session’s temporary transcript</summary>
          <p>{transcript}</p>
        </details>
      ) : null}
      <p className="privacy-note">
        {turns} of 6 turns used. Raw audio and transcript are not saved.
        Context: {context.trigger.replaceAll("-", " ")}.
      </p>
    </section>
  );
}

export function CompanionScreen({ context, intervention }) {
  const { capability = "refine-plan" } = useParams();
  const [turn, setTurn] = useState(0);
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [liveOpen, setLiveOpen] = useState(false);

  async function choose(userChoice) {
    if (turn >= 6) {
      return;
    }
    setLoading(true);
    try {
      const token = await getIdentityToken();
      const apiResponse = await fetch("/api/companion-turn", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          capability,
          context,
          plan: intervention || undefined,
          turn: turn + 1,
          userChoice,
        }),
      });
      const payload = await apiResponse.json();
      setResponse(payload.reply);
      setTurn((value) => value + 1);
    } catch {
      setResponse(
        "Use the shortest line that preserves your boundary, then practise it once slowly.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="companion-page page-width">
      <StepHeading
        copy="Choose a bounded capability. There is no blank text box and no autonomous action."
        eyebrow="Steady companion"
        title="Refine one calm-time choice."
      />
      <div className="companion-layout">
        <article className="companion-card">
          <div className="companion-avatar">S</div>
          <div>
            <p className="eyebrow">Guided—not open-ended</p>
            <h2>What should change?</h2>
            <p>
              The companion can adjust wording and rehearse a line. Safety,
              sources, saving, and external actions remain controlled by the
              application.
            </p>
          </div>
          <div className="companion-choices">
            {CHOICES.map(([value, label]) => (
              <button
                className="filter-pill"
                disabled={loading || turn >= 6}
                key={value}
                onClick={() => choose(value)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
          {loading ? <LoadingCard label="Refining one bounded choice" /> : null}
          {response ? (
            <blockquote className="companion-response">{response}</blockquote>
          ) : null}
          <p className="privacy-note">{turn} of 6 guided turns used.</p>
        </article>
        <aside className="voice-launch-card">
          <span className="sound-wave" aria-hidden="true">▂▄▆█▆▄▂</span>
          <p className="eyebrow">Audio model</p>
          <h2>Practise by voice.</h2>
          <p>
            Gemini Live uses a short-lived session token and push-to-talk
            audio. It is available only in this calm-time route.
          </p>
          <button className="button button-primary" onClick={() => setLiveOpen(true)} type="button">
            Start voice rehearsal
          </button>
        </aside>
      </div>
      {liveOpen ? (
        <LiveVoicePanel context={context} onClose={() => setLiveOpen(false)} />
      ) : null}
      <StatusBanner tone="warning">
        <strong>If danger is mentioned, stop the companion.</strong>
        <p>
          Use the fixed <Link to="/help-now/safety">safety check</Link> or{" "}
          <Link to="/emergency">emergency route</Link>. The model does not
          decide whether a situation is safe.
        </p>
      </StatusBanner>
    </section>
  );
}
