import { useEffect, useRef, useState } from "react";
import {
  Mic,
  Square,
  Play,
  Pause,
  Trash2,
  Send,
  LoaderCircle,
} from "lucide-react";

function getSupportedMimeType() {
  const types = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];

  return types.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

export default function VoiceRecorder({
  onSend,
  disabled = false,
  variant = "compact",
}) {
  const [recording, setRecording] = useState(false);
  const [preview, setPreview] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const audioRef = useRef(null);
  const blobRef = useRef(null);
  const urlRef = useRef(null);
  const timerRef = useRef(null);
  const startTimeRef = useRef(null);

  function stopTracks() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  function clearRecording() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }

    blobRef.current = null;
    chunksRef.current = [];

    setRecording(false);
    setPreview(false);
    setPlaying(false);
    setDuration(0);
    setError("");
  }

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }

      stopTracks();

      if (timerRef.current) {
        clearInterval(timerRef.current);
      }

      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
      }
    };
  }, []);

  async function startRecording() {
    try {
      setError("");

      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        throw new Error("Voice notes aren't supported in this browser.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = getSupportedMimeType();

      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined,
      );

      mediaRecorderRef.current = recorder;
      startTimeRef.current = Date.now();

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });

        stopTracks();

        if (!blob.size) {
          setError("No audio was recorded. Please try again.");
          setRecording(false);
          return;
        }

        blobRef.current = blob;

        const url = URL.createObjectURL(blob);
        urlRef.current = url;

        setPreview(true);
        setRecording(false);
      };

      recorder.start();
      setRecording(true);
      setDuration(0);

      timerRef.current = setInterval(() => {
        const seconds = Math.floor(
          (Date.now() - startTimeRef.current) / 1000,
        );

        if (seconds >= 120) {
          stopRecording();
          return;
        }

        setDuration(seconds);
      }, 500);
    } catch (err) {
      stopTracks();

      if (err?.name === "NotAllowedError") {
        setError(
          "Microphone access is blocked. Allow it in your browser settings to record.",
        );
      } else if (err?.name === "NotFoundError") {
        setError("No microphone was found on this device.");
      } else {
        setError(err.message || "Unable to access your microphone.");
      }
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current?.state === "recording") {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      mediaRecorderRef.current.stop();
    }
  }

  function discardRecording() {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.ondataavailable = null;
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }

    stopTracks();
    clearRecording();
  }

  async function togglePlayback() {
    const audio = audioRef.current;

    if (!audio) return;

    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }

    try {
      await audio.play();
      setPlaying(true);
    } catch {
      setError("Unable to play this recording.");
    }
  }

  async function sendRecording() {
    if (!blobRef.current || sending || disabled) return;

    try {
      setSending(true);
      setError("");

      const durationMs = Math.max(1000, Date.now() - startTimeRef.current);

      await onSend(blobRef.current, durationMs);

      clearRecording();
    } catch (err) {
      setError(err.message || "Unable to send voice note.");
    } finally {
      setSending(false);
    }
  }

  const errorText = error ? (
    <p role="alert" className="text-xs text-red-300">
      {error}
    </p>
  ) : null;

  // Full-width states that replace the text composer while active.
  if (variant === "bar" && (recording || preview)) {
    return (
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {recording && (
          <div className="flex h-12 items-center gap-3 rounded-2xl border border-red-500/25 bg-red-500/[0.07] pl-4 pr-1.5">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-60" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
            </span>

            <span className="text-sm font-medium tabular-nums text-text-primary">
              Recording · {formatDuration(duration)}
            </span>

            <button
              type="button"
              onClick={stopRecording}
              className="ml-auto flex h-9 w-9 items-center justify-center rounded-xl bg-red-500 text-white transition-colors hover:bg-red-600"
              aria-label="Stop recording"
            >
              <Square size={14} fill="currentColor" />
            </button>
          </div>
        )}

        {preview && (
          <div className="flex h-12 items-center gap-2.5 rounded-2xl border border-border bg-background/80 pl-1.5 pr-1.5">
            <button
              type="button"
              onClick={togglePlayback}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary-hover"
              aria-label={playing ? "Pause recording" : "Play recording"}
            >
              {playing ? (
                <Pause size={14} fill="currentColor" />
              ) : (
                <Play size={14} fill="currentColor" className="ml-0.5" />
              )}
            </button>

            <span className="text-sm font-medium tabular-nums text-text-primary">
              {formatDuration(duration)}
            </span>

            <audio
              ref={audioRef}
              src={urlRef.current || ""}
              onEnded={() => setPlaying(false)}
              className="hidden"
            />

            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                onClick={discardRecording}
                disabled={sending}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-text-secondary transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40"
                aria-label="Discard recording"
              >
                <Trash2 size={16} />
              </button>

              <button
                type="button"
                onClick={sendRecording}
                disabled={sending || disabled}
                className="flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-white shadow-md shadow-violet-900/30 transition-colors hover:bg-primary-hover disabled:opacity-50"
              >
                {sending ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : (
                  <>
                    Send
                    <Send size={13} />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {errorText}
      </div>
    );
  }

  // Compact default: floating preview above the mic, as before.
  return (
    <div className="flex flex-col items-end gap-2">
      {preview && variant !== "bar" && (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-background px-3 py-2 shadow-lg">
          <button
            type="button"
            onClick={togglePlayback}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white"
            aria-label={playing ? "Pause recording" : "Play recording"}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>

          <span className="text-sm font-medium tabular-nums text-text-primary">
            {formatDuration(duration)}
          </span>

          <audio
            ref={audioRef}
            src={urlRef.current || ""}
            onEnded={() => setPlaying(false)}
            className="hidden"
          />

          <button
            type="button"
            onClick={discardRecording}
            disabled={sending}
            className="rounded-lg p-2 text-red-400 hover:bg-red-500/10 disabled:opacity-40"
            aria-label="Discard recording"
          >
            <Trash2 size={17} />
          </button>

          <button
            type="button"
            onClick={sendRecording}
            disabled={sending || disabled}
            className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {sending ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              "Send"
            )}
          </button>
        </div>
      )}

      {recording && variant !== "bar" && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />

          <span className="text-sm font-medium tabular-nums text-text-primary">
            Recording · {formatDuration(duration)}
          </span>

          <button
            type="button"
            onClick={stopRecording}
            className="rounded-lg bg-red-500 p-2 text-white"
            aria-label="Stop recording"
          >
            <Square size={15} fill="currentColor" />
          </button>
        </div>
      )}

      {!recording && !preview && (
        <button
          type="button"
          onClick={startRecording}
          disabled={disabled}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border text-text-secondary transition-colors hover:border-primary/60 hover:bg-primary/10 hover:text-primary disabled:opacity-40"
          aria-label="Record voice note"
          title="Record voice note"
        >
          <Mic size={19} />
        </button>
      )}

      {variant !== "bar" && errorText}
    </div>
  );
}