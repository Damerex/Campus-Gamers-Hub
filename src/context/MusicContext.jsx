import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

const MusicContext = createContext(null);

// Songs are named track-01.mp3, track-02.mp3, ... with no gaps.
const TRACK_PREFIX = "track-";
const MAX_TRACKS = 500;

// Change song every 2 minutes of playback.
const MIX_SECONDS = 120;
// Length of the DJ blend between songs.
const CROSSFADE_SECONDS = 8;

const CHECK_INTERVAL_MS = 250;
const DEFAULT_VOLUME = 0.35;
const FILTER_OPEN_HZ = 20000;
const FILTER_CLOSED_HZ = 300;
const RETRY_COOLDOWN_MS = 3000;

// Equal-power curves keep loudness steady through the blend.
const CURVE_POINTS = 128;
const FADE_OUT_CURVE = new Float32Array(CURVE_POINTS).map((_, i) =>
  Math.cos((i / (CURVE_POINTS - 1)) * (Math.PI / 2)),
);
const FADE_IN_CURVE = new Float32Array(CURVE_POINTS).map((_, i) =>
  Math.sin((i / (CURVE_POINTS - 1)) * (Math.PI / 2)),
);

function getSavedVolume() {
  const saved = localStorage.getItem("cgh_music_volume");
  const parsed = saved === null ? DEFAULT_VOLUME : Number(saved);

  return Number.isFinite(parsed)
    ? Math.min(1, Math.max(0, parsed))
    : DEFAULT_VOLUME;
}

function shuffle(items) {
  const copy = [...items];

  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy;
}

// When to start the blend: at the 2-minute mark, or earlier for short songs
// so the blend always finishes before the song ends.
function getMixPoint(duration) {
  if (!Number.isFinite(duration) || duration <= 0) return MIX_SECONDS;

  return Math.min(
    MIX_SECONDS,
    Math.max(duration - CROSSFADE_SECONDS, duration * 0.5),
  );
}

// Checks that a song file exists. The dev server answers missing files with
// an HTML page, so an HTML response counts as "not found".
async function trackExists(src) {
  try {
    const response = await fetch(src, { method: "HEAD" });

    if (!response.ok) return false;

    const type = response.headers.get("content-type") || "";
    return !type.includes("text/html");
  } catch {
    return false;
  }
}

// Finds track-01.mp3, track-02.mp3, ... until the first missing number.
async function findTracks() {
  const found = [];

  for (let n = 1; n <= MAX_TRACKS; n++) {
    const number = String(n).padStart(2, "0");
    const src = `/audio/${TRACK_PREFIX}${number}.mp3`;

    if (!(await trackExists(src))) break;

    found.push({ src, title: `Track ${number}` });
  }

  return found;
}

export function MusicProvider({ children }) {
  // Two audio elements alternate: one plays, the other is brought in for the blend.
  const audioRefs = useRef([null, null]);
  const nodesRef = useRef([null, null]); // per slot: { filter, gain }
  const ctxRef = useRef(null);
  const masterRef = useRef(null);
  const activeSlotRef = useRef(0);

  const tracksRef = useRef([]); // [{ src, title }]
  const queueRef = useRef([]);
  const currentIndexRef = useRef(-1);

  const playingRef = useRef(false);
  const userPausedRef = useRef(false);
  const transitioningRef = useRef(false);
  const transitionIdRef = useRef(0);
  const retryUntilRef = useRef(0);

  const volumeRef = useRef(getSavedVolume());
  const mutedRef = useRef(
    localStorage.getItem("cgh_music_muted") === "true",
  );

  const [trackCount, setTrackCount] = useState(0);
  const [trackIndex, setTrackIndex] = useState(-1);
  const [trackTitle, setTrackTitle] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [needsInteraction, setNeedsInteraction] = useState(false);
  const [volume, setVolume] = useState(volumeRef.current);
  const [isMuted, setIsMuted] = useState(mutedRef.current);

  // Builds the Web Audio graph once, the first time music starts.
  // Each element goes: source -> low-pass filter -> slot gain -> master -> speakers.
  function ensureAudioGraph() {
    if (ctxRef.current) return ctxRef.current;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioContextClass();
    const master = ctx.createGain();
    master.connect(ctx.destination);

    audioRefs.current.forEach((audio, slot) => {
      const source = ctx.createMediaElementSource(audio);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = FILTER_OPEN_HZ;

      const gain = ctx.createGain();
      gain.gain.value = slot === activeSlotRef.current ? 1 : 0;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);

      nodesRef.current[slot] = { filter, gain };
    });

    ctxRef.current = ctx;
    masterRef.current = master;
    applyMaster();

    return ctx;
  }

  function applyMaster() {
    const ctx = ctxRef.current;
    const master = masterRef.current;

    if (!ctx || !master) return;

    const target = mutedRef.current ? 0 : volumeRef.current;
    master.gain.setTargetAtTime(target, ctx.currentTime, 0.05);
  }

  function refillQueue() {
    const current = currentIndexRef.current;

    const indices = tracksRef.current
      .map((_, index) => index)
      .filter((index) => index !== current);

    queueRef.current = shuffle(indices);
  }

  // Plays every song once in random order before any repeats.
  function nextTrackIndex() {
    const total = tracksRef.current.length;

    if (total === 0) return -1;
    if (total === 1) return 0;

    if (queueRef.current.length === 0) refillQueue();

    return queueRef.current.shift();
  }

  function prepareTrack(audio, index) {
    const track = tracksRef.current[index];

    audio.src = track.src;
    audio.loop = tracksRef.current.length === 1;
    audio.load();
  }

  function setCurrentTrack(index) {
    currentIndexRef.current = index;
    setTrackIndex(index);
    setTrackTitle(tracksRef.current[index]?.title ?? "");
  }

  // Restores the filters and gains to a clean state, used on pause.
  function resetFades() {
    const ctx = ctxRef.current;
    if (!ctx) return;

    const now = ctx.currentTime;

    nodesRef.current.forEach((nodes, slot) => {
      if (!nodes) return;

      nodes.gain.gain.cancelScheduledValues(now);
      nodes.gain.gain.setValueAtTime(
        slot === activeSlotRef.current ? 1 : 0,
        now,
      );

      nodes.filter.frequency.cancelScheduledValues(now);
      nodes.filter.frequency.setValueAtTime(FILTER_OPEN_HZ, now);
    });
  }

  // The DJ blend: outgoing fades and closes its filter, incoming opens its filter and fades in.
  function crossfadeTo(index) {
    const ctx = ctxRef.current;

    if (!ctx || index < 0 || transitioningRef.current) return;

    const outSlot = activeSlotRef.current;
    const inSlot = 1 - outSlot;

    const outAudio = audioRefs.current[outSlot];
    const inAudio = audioRefs.current[inSlot];
    const outNodes = nodesRef.current[outSlot];
    const inNodes = nodesRef.current[inSlot];

    if (!outAudio || !inAudio || !outNodes || !inNodes) return;

    transitioningRef.current = true;
    const id = ++transitionIdRef.current;

    prepareTrack(inAudio, index);

    inAudio
      .play()
      .then(() => {
        if (id !== transitionIdRef.current || !playingRef.current) {
          inAudio.pause();
          return;
        }

        const now = ctx.currentTime;
        const end = now + CROSSFADE_SECONDS;

        // Outgoing: fade out and close the filter.
        outNodes.gain.gain.cancelScheduledValues(now);
        outNodes.gain.gain.setValueAtTime(1, now);
        outNodes.gain.gain.setValueCurveAtTime(
          FADE_OUT_CURVE,
          now,
          CROSSFADE_SECONDS,
        );

        outNodes.filter.frequency.cancelScheduledValues(now);
        outNodes.filter.frequency.setValueAtTime(FILTER_OPEN_HZ, now);
        outNodes.filter.frequency.exponentialRampToValueAtTime(
          FILTER_CLOSED_HZ,
          end,
        );

        // Incoming: start with the filter closed, then open it while fading in.
        inNodes.gain.gain.cancelScheduledValues(now);
        inNodes.gain.gain.setValueAtTime(0, now);
        inNodes.gain.gain.setValueCurveAtTime(
          FADE_IN_CURVE,
          now,
          CROSSFADE_SECONDS,
        );

        inNodes.filter.frequency.cancelScheduledValues(now);
        inNodes.filter.frequency.setValueAtTime(FILTER_CLOSED_HZ, now);
        inNodes.filter.frequency.exponentialRampToValueAtTime(
          FILTER_OPEN_HZ,
          end,
        );

        window.setTimeout(() => {
          if (id !== transitionIdRef.current) return;

          outAudio.pause();
          outAudio.currentTime = 0;

          activeSlotRef.current = inSlot;
          transitioningRef.current = false;

          setCurrentTrack(index);
        }, CROSSFADE_SECONDS * 1000 + 50);
      })
      .catch((error) => {
        if (id !== transitionIdRef.current) return;

        console.warn(
          "Track could not start:",
          tracksRef.current[index]?.title,
          error,
        );

        transitioningRef.current = false;
        retryUntilRef.current = Date.now() + RETRY_COOLDOWN_MS;
      });
  }

  // Runs every CHECK_INTERVAL_MS while playing and starts the blend at the mix point.
  function checkMixPoint() {
    if (!playingRef.current || transitioningRef.current) return;
    if (tracksRef.current.length < 2) return;
    if (Date.now() < retryUntilRef.current) return;

    const audio = audioRefs.current[activeSlotRef.current];

    if (!audio || !audio.src) return;

    if (audio.currentTime >= getMixPoint(audio.duration)) {
      crossfadeTo(nextTrackIndex());
    }
  }

  async function playMusic() {
    if (playingRef.current || tracksRef.current.length === 0) return;

    userPausedRef.current = false;

    const ctx = ensureAudioGraph();
    const audio = audioRefs.current[activeSlotRef.current];

    if (!audio.src) {
      const index =
        currentIndexRef.current < 0
          ? nextTrackIndex()
          : currentIndexRef.current;

      prepareTrack(audio, index);
      setCurrentTrack(index);
    }

    try {
      if (ctx.state !== "running") await ctx.resume();

      await audio.play();

      playingRef.current = true;
      setIsPlaying(true);
      setNeedsInteraction(false);
    } catch (error) {
      audio.pause();

      playingRef.current = false;
      setIsPlaying(false);
      setNeedsInteraction(true);

      console.warn("Campus Gaming Radio could not start:", error);
    }
  }

  function pauseMusic() {
    userPausedRef.current = true;
    playingRef.current = false;
    transitioningRef.current = false;
    transitionIdRef.current += 1; // cancels any blend in progress

    audioRefs.current.forEach((audio) => audio?.pause());

    resetFades();
    setIsPlaying(false);
  }

  function togglePlayback() {
    if (playingRef.current) {
      pauseMusic();
    } else {
      playMusic();
    }
  }

  function skipTrack() {
    if (
      !playingRef.current ||
      transitioningRef.current ||
      tracksRef.current.length < 2
    ) {
      return;
    }

    crossfadeTo(nextTrackIndex());
  }

  function toggleMute() {
    mutedRef.current = !mutedRef.current;
    setIsMuted(mutedRef.current);
    applyMaster();
  }

  function changeVolume(value) {
    const nextVolume = Math.min(1, Math.max(0, Number(value)));

    volumeRef.current = nextVolume;
    setVolume(nextVolume);
    applyMaster();
  }

  // Find the songs in public/audio, then start playing.
  useEffect(() => {
    let cancelled = false;

    async function loadTracks() {
      const list = await findTracks();

      if (cancelled) return;

      tracksRef.current = list;
      setTrackCount(list.length);

      if (list.length > 0) {
        playMusic();
      } else {
        console.info(
          "Campus Gaming Radio: add songs named track-01.mp3, track-02.mp3 ... to public/audio/",
        );
      }
    }

    loadTracks();

    return () => {
      cancelled = true;
    };
  }, []);

  // Run the mix check only while music is playing.
  useEffect(() => {
    if (!isPlaying) return undefined;

    const id = window.setInterval(checkMixPoint, CHECK_INTERVAL_MS);

    return () => window.clearInterval(id);
  }, [isPlaying]);

  // If the browser blocked autoplay, start on the visitor's first interaction,
  // unless they paused the music themselves.
  useEffect(() => {
    const events = ["pointerdown", "keydown", "touchstart"];

    function handleInteraction() {
      if (playingRef.current || userPausedRef.current) return;

      playMusic();
    }

    events.forEach((name) =>
      document.addEventListener(name, handleInteraction, { passive: true }),
    );

    return () => {
      events.forEach((name) =>
        document.removeEventListener(name, handleInteraction),
      );
    };
  }, []);

  // Stop audio when the provider unmounts.
  useEffect(() => {
    return () => {
      transitionIdRef.current += 1;
      playingRef.current = false;
      audioRefs.current.forEach((audio) => audio?.pause());
    };
  }, []);

  // Remember the visitor's volume and mute preference.
  useEffect(() => {
    localStorage.setItem("cgh_music_volume", String(volume));
    localStorage.setItem("cgh_music_muted", String(isMuted));
  }, [volume, isMuted]);

  return (
    <MusicContext.Provider
      value={{
        isPlaying,
        isMuted,
        volume,
        needsInteraction,
        trackIndex,
        trackTitle,
        trackCount,
        togglePlayback,
        toggleMute,
        changeVolume,
        skipTrack,
        playMusic,
      }}
    >
      <audio
        ref={(element) => {
          audioRefs.current[0] = element;
        }}
        preload="auto"
      />

      <audio
        ref={(element) => {
          audioRefs.current[1] = element;
        }}
        preload="auto"
      />

      {children}
    </MusicContext.Provider>
  );
}

export function useMusic() {
  const context = useContext(MusicContext);

  if (!context) {
    throw new Error("useMusic must be used inside MusicProvider");
  }

  return context;
}