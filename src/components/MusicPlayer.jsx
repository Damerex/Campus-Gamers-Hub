
import {
  Music2,
  Play,
  Pause,
  Volume2,
  VolumeX,
} from 'lucide-react'

import { useMusic } from '../context/MusicContext'

export default function MusicPlayer() {
  const {
    isPlaying,
    isMuted,
    volume,
    needsInteraction,
    togglePlayback,
    toggleMute,
    changeVolume,
  } = useMusic()

  return (
    <div className="fixed bottom-24 right-3 z-[60] w-[245px] rounded-2xl border border-white/10 bg-[#0b1020]/95 p-3 shadow-2xl shadow-black/40 backdrop-blur-xl md:bottom-5 md:right-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
          <Music2 size={20} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">
            Campus Gaming Radio
          </p>

          <p className="text-xs text-slate-400">
            {needsInteraction
              ? 'Tap to start music'
              : isPlaying
                ? 'Now playing'
                : 'Music paused'}
          </p>
        </div>

        <button
          type="button"
          onClick={togglePlayback}
          aria-label={isPlaying ? 'Pause music' : 'Play music'}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white transition hover:bg-violet-500"
        >
          {isPlaying ? <Pause size={17} /> : <Play size={17} fill="currentColor" />}
        </button>
      </div>

      <div className="mt-3 flex items-center gap-3 border-t border-white/10 pt-3">
        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? 'Unmute music' : 'Mute music'}
          className="text-slate-300 transition hover:text-white"
        >
          {isMuted || volume === 0
            ? <VolumeX size={18} />
            : <Volume2 size={18} />}
        </button>

        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={event => changeVolume(event.target.value)}
          aria-label="Music volume"
          className="h-1.5 flex-1 cursor-pointer accent-violet-500"
        />

        <span className="w-8 text-right text-[10px] text-slate-400">
          {Math.round(volume * 100)}%
        </span>
      </div>
    </div>
  )
}
