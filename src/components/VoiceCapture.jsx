import { useEffect, useRef, useState } from "react";
import { scanTranscriptForDanger } from "../domain/safety";
import { getIdentityToken } from "../services/firebase";

const MAX_RECORDING_MS = 15_000;

async function blobToBase64(blob) {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return window.btoa(binary);
}

export function VoiceCapture({ value, onChange, onDangerDetected }) {
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState(value || "");
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timeoutRef = useRef(null);

  useEffect(
    () => () => {
      window.clearTimeout(timeoutRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  async function transcribe(blob) {
    setState("transcribing");
    try {
      const token = await getIdentityToken();
      const response = await fetch("/api/transcribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          audio: await blobToBase64(blob),
          mimeType: blob.type || "audio/webm",
        }),
      });
      if (!response.ok) {
        throw new Error("transcription-failed");
      }
      const payload = await response.json();
      setDraft(payload.transcript);
      setState("review");
      const signals = scanTranscriptForDanger(payload.transcript);
      if (signals.length > 0) {
        onDangerDetected(signals);
      }
    } catch {
      setError(
        "We could not transcribe that clip. Your tap choices are still saved.",
      );
      setState("idle");
    }
  }

  async function startRecording() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError(
        "This browser cannot record audio here. You can complete every step with the choices above.",
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new window.MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.addEventListener("dataavailable", (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      });
      recorder.addEventListener("stop", () => {
        const blob = new window.Blob(chunksRef.current, {
          type: recorder.mimeType,
        });
        stream.getTracks().forEach((track) => track.stop());
        transcribe(blob);
      });
      recorder.start();
      setState("recording");
      timeoutRef.current = window.setTimeout(stopRecording, MAX_RECORDING_MS);
    } catch {
      setError(
        "Microphone access was not available. You can keep going without voice.",
      );
    }
  }

  function stopRecording() {
    window.clearTimeout(timeoutRef.current);
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }
  }

  function useDraft() {
    const clean = draft.trim().slice(0, 240);
    onChange(clean);
    const signals = scanTranscriptForDanger(clean);
    if (signals.length > 0) {
      onDangerDetected(signals);
    }
    setState("used");
  }

  function clear() {
    setDraft("");
    onChange("");
    setState("idle");
  }

  return (
    <section className="voice-card" aria-labelledby="voice-heading">
      <div className="voice-copy">
        <span className="voice-symbol" aria-hidden="true">
          ))) 
        </span>
        <div>
          <h2 id="voice-heading">Add a short voice note</h2>
          <p>
            Optional. Up to 15 seconds. Gemini transcribes the clip; raw audio
            is not saved.
          </p>
        </div>
      </div>

      {state === "review" ? (
        <div className="transcript-review">
          <p className="eyebrow">Review before using</p>
          <blockquote>{draft}</blockquote>
          <div className="button-row">
            <button className="button button-dark" onClick={useDraft} type="button">
              Use these words
            </button>
            <button className="button button-quiet" onClick={clear} type="button">
              Clear
            </button>
          </div>
        </div>
      ) : (
        <div className="button-row">
          {state === "recording" ? (
            <button
              className="button button-record recording"
              onClick={stopRecording}
              type="button"
            >
              Stop recording
            </button>
          ) : (
            <button
              className="button button-record"
              disabled={state === "transcribing"}
              onClick={startRecording}
              type="button"
            >
              {state === "transcribing"
                ? "Transcribing…"
                : state === "used"
                  ? "Record again"
                  : "Hold a thought"}
            </button>
          )}
          {value ? <span className="used-badge">Voice note reviewed</span> : null}
        </div>
      )}
      {error ? <p className="inline-error" role="status">{error}</p> : null}
    </section>
  );
}
