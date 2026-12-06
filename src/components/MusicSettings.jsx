
import { useState } from "react";
import {
  Music2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
  Radio,
  AudioLines,
} from "lucide-react";

import { useMusic } from "../context/MusicContext";

export default function MusicSettings() {
  const [open, setOpen] = useState(false);

  const {
    isPlaying,
    isMuted,
    volume,
    needsInteraction,
    trackIndex,
    togglePlayback,
    toggleMute,
    changeVolume,
  } = useMusic();

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(previous => !previous)}
        aria-label="Music settings"
        aria-expanded={open}
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition ${
          isPlaying
            ? "border-violet-500/40 bg-violet-500/10 text-violet-300"
            : "border-border text-text-secondary hover:bg-surface-hover hover:text-text-primary"
        }`}
      >
        <Music2 size={19} />

        {isPlaying && (
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#080817] bg-violet-400" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-14 z-[70] w-[min(320px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-white/10 bg-[#0d1224] text-white shadow-2xl shadow-black/50">
          <div className="bg-gradient-to-br from-violet-600/20 via-transparent to-cyan-500/10 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                  <Radio size={19} />
                </div>

                <div>
                  <h3 className="text-sm font-bold tracking-wide">
                    CAMPUS GAMING RADIO
                  </h3>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400">
                    Your gaming soundtrack
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close music settings"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X size={17} />
              </button>
            </div>

            <div className="mt-5 flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 p-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                <AudioLines size={22} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white">
                  {isPlaying ? "Now playing" : "Radio paused"}
                </p>

                <p className="mt-1 text-[11px] text-slate-400">
                  Track {trackIndex + 1} · Random mix
                </p>
              </div>

              <div className="flex h-7 items-end gap-1">
                {[10, 19, 13, 24, 15].map((height, index) => (
                  <span
                    key={index}
                    className={`w-1 rounded-full bg-violet-400 ${
                      isPlaying ? "animate-pulse" : "opacity-30"
                    }`}
                    style={{
                      height: `${height}px`,
                      animationDelay: `${index * 120}ms`,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">
                {needsInteraction && !isPlaying
                  ? "Waiting for your interaction"
                  : isPlaying
                    ? "Music is playing"
                    : "Music paused"}
              </span>

              <button
                type="button"
                onClick={togglePlayback}
                aria-label={isPlaying ? "Pause music" : "Play music"}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-600 text-white shadow-lg shadow-violet-900/30 transition hover:bg-violet-500"
              >
                {isPlaying
                  ? <Pause size={18} />
                  : <Play size={18} fill="currentColor" />}
              </button>
            </div>

            {needsInteraction && !isPlaying && (
              <p className="mt-3 rounded-lg border border-amber-400/20 bg-amber-400/5 p-2.5 text-[11px] leading-5 text-amber-300">
                Your browser blocked autoplay. Music will start when you interact with the page, or you can press Play.
              </p>
            )}

            <div className="mt-5 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="music-volume"
                  className="text-xs font-medium text-slate-300"
                >
                  Volume
                </label>

                <span className="text-xs tabular-nums text-slate-400">
                  {Math.round(volume * 100)}%
                </span>
              </div>

              <div className="mt-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? "Unmute music" : "Mute music"}
                  className="text-slate-400 transition hover:text-white"
                >
                  {isMuted
                    ? <VolumeX size={19} />
                    : <Volume2 size={19} />}
                </button>

                <input
                  id="music-volume"
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={volume}
                  onChange={event => changeVolume(event.target.value)}
                  className="w-full cursor-pointer accent-violet-500"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
