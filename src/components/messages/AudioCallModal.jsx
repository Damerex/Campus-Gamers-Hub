import { forwardRef, useEffect, useRef, useState } from "react";
import { Phone, PhoneOff, Mic, MicOff, Gamepad2, Volume2 } from "lucide-react";

function getName(profile) {
  return profile?.display_name || profile?.username || "Campus Gamer";
}

export default function AudioCallModal({
  call,
  incomingCall,
  callStatus,
  muted,
  profile,
  incomingProfile,
  error,
  onAccept,
  onDecline,
  onHangUp,
  onToggleMute,
}) {
  const audioContextRef = useRef(null);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const acceptRef = useRef(null);
  const muteRef = useRef(null);

  const visible = incomingCall || call;
  const isIncoming = Boolean(incomingCall);
  const currentProfile = isIncoming ? incomingProfile : profile;

  // Incoming ringtone and outgoing ringback tone.
  useEffect(() => {
    const shouldPlayIncoming = Boolean(incomingCall);
    const shouldPlayOutgoing =
      Boolean(call) && !incomingCall && callStatus === "calling";

    if (!shouldPlayIncoming && !shouldPlayOutgoing) {
      setSoundEnabled(false);
      return undefined;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return undefined;

    let context;
    let oscillators = [];
    let interval;

    try {
      context = new AudioContextClass();
      audioContextRef.current = context;

      const gain = context.createGain();
      gain.gain.value = 0;
      gain.connect(context.destination);

      const frequencies = shouldPlayIncoming ? [440, 480] : [440];

      frequencies.forEach((frequency) => {
        const oscillator = context.createOscillator();
        oscillator.frequency.value = frequency;
        oscillator.type = "sine";
        oscillator.connect(gain);
        oscillator.start();
        oscillators.push(oscillator);
      });

      const ring = () => {
        if (context.state !== "running") return;

        const now = context.currentTime;

        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.12, now + 0.08);
        gain.gain.setValueAtTime(0.12, now + 0.65);
        gain.gain.linearRampToValueAtTime(0, now + 0.85);
      };

      const startRinging = async () => {
        try {
          await context.resume();

          if (context.state === "running") {
            setSoundEnabled(true);
            ring();
            interval = window.setInterval(ring, 1600);
          }
        } catch (err) {
          console.warn("Unable to start call tone:", err);
          setSoundEnabled(false);
        }
      };

      startRinging();
    } catch (err) {
      console.warn("Call tone is unavailable:", err);
    }

    return () => {
      if (interval) window.clearInterval(interval);

      oscillators.forEach((oscillator) => {
        try {
          oscillator.stop();
          oscillator.disconnect();
        } catch {
          // Oscillator may already be stopped.
        }
      });

      if (context && context.state !== "closed") {
        context.close().catch(() => {});
      }

      audioContextRef.current = null;
      setSoundEnabled(false);
    };
  }, [incomingCall?.id, call?.id, callStatus]);

  // Move focus to the primary action when the modal appears.
  useEffect(() => {
    if (!visible) return;

    const target = isIncoming ? acceptRef.current : muteRef.current;
    target?.focus();
  }, [visible, isIncoming, call?.id, incomingCall?.id]);

  // Escape declines an incoming call. It deliberately does nothing during
  // an active call, so a stray keypress cannot end a conversation.
  useEffect(() => {
    if (!visible || !isIncoming) return undefined;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onDecline();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [visible, isIncoming, onDecline]);

  async function enableRingtone() {
    try {
      await audioContextRef.current?.resume();

      if (audioContextRef.current?.state === "running") {
        setSoundEnabled(true);
      }
    } catch (err) {
      console.error("Unable to enable call tone:", err);
    }
  }

  if (!visible) return null;

  const statusText =
    {
      calling: "Calling…",
      connecting: "Connecting…",
      connected: "Connected",
      reconnecting: "Reconnecting…",
      failed: "Connection failed",
    }[callStatus] || "Audio call";

  const statusTone =
    callStatus === "connected"
      ? "text-emerald-300"
      : callStatus === "failed"
        ? "text-red-300"
        : "text-text-secondary";

  const titleId = "audio-call-title";
  const statusId = "audio-call-status";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#03040b]/80 p-4 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={statusId}
        className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-white/[0.09] bg-surface px-7 pb-8 pt-9 text-center shadow-2xl shadow-black/60"
      >
        {/* Ambient glow */}
        <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-violet-600/20 blur-[70px]" />

        <div className="relative">
          <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
            {!isIncoming && callStatus !== "connected" && (
              <span className="absolute inset-0 animate-ping rounded-full border border-violet-400/30" />
            )}
            {isIncoming && (
              <span className="absolute inset-0 animate-ping rounded-full border border-emerald-400/30" />
            )}

            <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-gradient-to-br from-violet-500/25 to-blue-500/20 ring-4 ring-violet-500/10">
              {currentProfile?.avatar_url ? (
                <img
                  src={currentProfile.avatar_url}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <Gamepad2
                  size={36}
                  className="text-violet-300"
                  aria-hidden="true"
                />
              )}
            </div>
          </div>

          <h2
            id={titleId}
            className="mt-5 text-lg font-bold tracking-tight text-text-primary"
          >
            {getName(currentProfile)}
          </h2>

          <p
            id={statusId}
            role="status"
            aria-live="polite"
            className={`mt-1.5 text-sm ${statusTone}`}
          >
            {isIncoming ? "Incoming audio call" : statusText}
          </p>

          {!soundEnabled && (isIncoming || callStatus === "calling") && (
            <button
              type="button"
              onClick={enableRingtone}
              className="mx-auto mt-4 flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs text-text-secondary transition-colors hover:bg-white/[0.08] hover:text-text-primary"
            >
              <Volume2 size={14} aria-hidden="true" />
              Enable call sound
            </button>
          )}

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-red-500/20 bg-red-500/5 px-3 py-2 text-xs text-red-300"
            >
              {error}
            </p>
          )}

          {isIncoming ? (
            <div className="mt-9 flex items-start justify-center gap-12">
              <CallAction
                label="Decline call"
                onClick={onDecline}
                tone="decline"
                caption="Decline"
              >
                <PhoneOff size={22} aria-hidden="true" />
              </CallAction>

              <CallAction
                ref={acceptRef}
                label="Accept call"
                onClick={onAccept}
                tone="accept"
                caption="Accept"
              >
                <Phone size={22} aria-hidden="true" />
              </CallAction>
            </div>
          ) : (
            <div className="mt-9 flex items-start justify-center gap-10">
              <CallAction
                ref={muteRef}
                label={muted ? "Unmute microphone" : "Mute microphone"}
                onClick={onToggleMute}
                tone={muted ? "active" : "neutral"}
                caption={muted ? "Unmute" : "Mute"}
                small
              >
                {muted ? (
                  <MicOff size={19} aria-hidden="true" />
                ) : (
                  <Mic size={19} aria-hidden="true" />
                )}
              </CallAction>

              <CallAction
                label="End call"
                onClick={onHangUp}
                tone="decline"
                caption="End"
              >
                <PhoneOff size={22} aria-hidden="true" />
              </CallAction>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const toneStyles = {
  accept:
    "bg-emerald-500 text-white shadow-emerald-900/40 hover:bg-emerald-400 focus-visible:ring-emerald-300",
  decline:
    "bg-red-500 text-white shadow-red-900/40 hover:bg-red-400 focus-visible:ring-red-300",
  neutral:
    "bg-white/[0.08] text-text-primary border border-white/10 hover:bg-white/[0.14] focus-visible:ring-violet-300",
  active:
    "bg-violet-500 text-white shadow-violet-900/40 hover:bg-violet-400 focus-visible:ring-violet-200",
};

// Labelled call control with a visible caption, so the action is not
// conveyed by colour or icon alone.
const CallAction = forwardRef(function CallAction(
  { label, onClick, tone, caption, children, small = false },
  ref,
) {
  const size = small ? "h-12 w-12" : "h-14 w-14";

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        aria-label={label}
        className={`flex ${size} items-center justify-center rounded-full shadow-lg transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${toneStyles[tone]}`}
      >
        {children}
      </button>
      <span className="text-[11px] font-medium text-text-secondary">
        {caption}
      </span>
    </div>
  );
});
