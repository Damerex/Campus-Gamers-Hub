import { useEffect, useRef, useState } from "react";
import { Pause, Play, LoaderCircle, AlertCircle } from "lucide-react";

const BAR_COUNT = 28;

// Deterministic pseudo-random heights so the bars look the same on every render.
const bars = Array.from({ length: BAR_COUNT }, (_, index) => {
  const seed = Math.sin(index * 12.9898) * 43758.5453;
  const fraction = seed - Math.floor(seed);
  return 6 + Math.round(fraction * 14);
});

const speeds = [1, 1.5, 2];

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";

  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);

  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}

export default function VoiceNotePlayer({ audioUrl, durationMs, isMine }) {
  const audioRef = useRef(null);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(
    durationMs ? durationMs / 1000 : 0,
  );
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(0);

  const progress =
    audioDuration > 0
      ? Math.min((currentTime / audioDuration) * 100, 100)
      : 0;

  useEffect(() => {
    const audio = audioRef.current;

    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      audio.playbackRate = 1;
    }

    setPlaying(false);
    setCurrentTime(0);
    setFailed(false);
    setLoading(false);
    setAudioDuration(durationMs ? durationMs / 1000 : 0);
    setSpeedIndex(0);
  }, [audioUrl, durationMs]);

  async function togglePlayback() {
    const audio = audioRef.current;

    if (!audio || failed) return;

    if (playing) {
      audio.pause();
      return;
    }

    try {
      setLoading(true);
      await audio.play();
    } catch {
      setFailed(true);
      setPlaying(false);
    } finally {
      setLoading(false);
    }
  }

  function seekTo(event) {
    const audio = audioRef.current;

    if (!audio || !audioDuration) return;

    const value = Number(event.target.value);
    const time = (value / 100) * audioDuration;

    audio.currentTime = time;
    setCurrentTime(time);
  }

  function changeSpeed() {
    const nextIndex = (speedIndex + 1) % speeds.length;

    setSpeedIndex(nextIndex);

    if (audioRef.current) {
      audioRef.current.playbackRate = speeds[nextIndex];
    }
  }

  function handleEnded() {
    setPlaying(false);
    setCurrentTime(0);
  }

  const showElapsed = playing || currentTime > 0;

  const primaryText = isMine ? "text-white" : "text-text-primary";
  const mutedText = isMine ? "text-white/65" : "text-text-muted";

  const buttonClasses = isMine
    ? "bg-white text-violet-700 hover:bg-white/90"
    : "bg-primary text-white hover:bg-primary-hover";

  if (failed) {
    return (
      <div
        role="status"
        className="flex min-w-[180px] items-center gap-2.5 py-1"
      >
        <AlertCircle
          size={16}
          className={isMine ? "text-white/80" : "text-red-400"}
          aria-hidden="true"
        />
        <span className={`text-xs ${isMine ? "text-white/80" : "text-text-secondary"}`}>
          Voice note unavailable
        </span>
      </div>
    );
  }

  return (
    <div className="flex w-[220px] max-w-full items-center gap-2.5 sm:w-[240px]">
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        onLoadedMetadata={() => {
          const duration = audioRef.current?.duration;

          if (Number.isFinite(duration)) {
            setAudioDuration(duration);
          }
        }}
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={handleEnded}
        onError={() => setFailed(true)}
      />

      <button
        type="button"
        onClick={togglePlayback}
        aria-label={playing ? "Pause voice note" : "Play voice note"}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-sm transition-colors disabled:opacity-60 ${buttonClasses}`}
        disabled={loading}
      >
        {loading ? (
          <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
        ) : playing ? (
          <Pause size={15} fill="currentColor" aria-hidden="true" />
        ) : (
          <Play size={15} fill="currentColor" className="ml-0.5" aria-hidden="true" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="relative flex h-6 items-center gap-[2px]">
          {bars.map((height, index) => {
            const barPosition = ((index + 1) / BAR_COUNT) * 100;
            const played = barPosition <= progress;

            return (
              <span
                key={index}
                aria-hidden="true"
                className={`w-[2.5px] shrink-0 rounded-full transition-colors duration-150 ${
                  played
                    ? isMine
                      ? "bg-white"
                      : "bg-violet-400"
                    : isMine
                      ? "bg-white/30"
                      : "bg-white/15"
                }`}
                style={{ height: `${height}px` }}
              />
            );
          })}

          <input
            type="range"
            min="0"
            max="100"
            step="0.1"
            value={progress}
            onChange={seekTo}
            disabled={!audioDuration}
            aria-label="Seek voice note"
            aria-valuetext={`${formatTime(currentTime)} of ${formatTime(audioDuration)}`}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
          />
        </div>

        <div className="mt-1 flex items-center justify-between">
          <span className={`text-[10px] font-medium tabular-nums ${mutedText}`}>
            {formatTime(showElapsed ? currentTime : audioDuration)}
          </span>

          <button
            type="button"
            onClick={changeSpeed}
            aria-label={`Playback speed ${speeds[speedIndex]} times, tap to change`}
            title="Change playback speed"
            className={`rounded px-1 text-[10px] font-bold tabular-nums transition-colors ${
              isMine
                ? "text-white/80 hover:bg-white/10 hover:text-white"
                : "text-text-secondary hover:bg-white/5 hover:text-text-primary"
            } ${primaryText}`}
          >
            {speeds[speedIndex]}×
          </button>
        </div>
      </div>
    </div>
  );
}