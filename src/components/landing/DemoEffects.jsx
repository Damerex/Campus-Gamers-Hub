import { useEffect, useRef, useState } from "react";

const LOGO_SRC = "/images/cgh-logo-full.png";
const INTRO_MS = 3200;

const PALETTE = ["167,139,250", "96,165,250", "34,211,238"];

const TICKER_ITEMS = [
  "Find your squad",
  "Challenge",
  "Confirmed results",
  "Private messaging",
  "Voice notes",
  "Audio calls",
  "Leaderboards",
  "Marketplace",
  "Campus wide",
];

const beams = [
  {
    top: "18%",
    width: "45%",
    rot: "18deg",
    delay: "0ms",
    color: "from-violet-400/0 via-violet-300/40 to-violet-400/0",
  },
  {
    top: "52%",
    width: "55%",
    rot: "-14deg",
    delay: "900ms",
    color: "from-cyan-400/0 via-cyan-300/35 to-cyan-400/0",
  },
  {
    top: "76%",
    width: "38%",
    rot: "9deg",
    delay: "1800ms",
    color: "from-blue-400/0 via-blue-300/35 to-blue-400/0",
  },
];

const reached = (clock, at) => clock >= at;

const FX_CSS = `
@keyframes demoFxGlitchR {
  0%, 100% { transform: translate(0, 0); }
  10% { transform: translate(-4px, 1px); }
  20% { transform: translate(3px, -1px); }
  30% { transform: translate(0, 0); }
  60% { transform: translate(2px, 2px); }
  70% { transform: translate(-3px, 0); }
  80% { transform: translate(0, 0); }
}
@keyframes demoFxGlitchC {
  0%, 100% { transform: translate(0, 0); }
  15% { transform: translate(4px, -1px); }
  25% { transform: translate(-2px, 1px); }
  35% { transform: translate(0, 0); }
  65% { transform: translate(-3px, -2px); }
  75% { transform: translate(3px, 0); }
  85% { transform: translate(0, 0); }
}
@keyframes demoFxBeam {
  from { transform: translateX(-120%) rotate(var(--beam-rot)); opacity: 0; }
  40% { opacity: 1; }
  to { transform: translateX(160%) rotate(var(--beam-rot)); opacity: 0; }
}
@keyframes demoFxImpact {
  from { transform: translate(-50%, -50%) scale(0.2); opacity: 1; }
  to { transform: translate(-50%, -50%) scale(6); opacity: 0; }
}
@keyframes demoFxTicker {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
@keyframes demoFxSheen {
  from { transform: translateX(-120%) skewX(-12deg); }
  to { transform: translateX(420%) skewX(-12deg); }
}
@keyframes demoFxBlink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.2; }
}
.demo-fx-glitch-r { animation: demoFxGlitchR 2.4s steps(1) infinite; }
.demo-fx-glitch-c { animation: demoFxGlitchC 2.9s steps(1) infinite; }
.demo-fx-beam { animation: demoFxBeam 4.8s ease-in-out infinite; }
.demo-fx-impact { animation: demoFxImpact 900ms cubic-bezier(.2,.7,.2,1) 1 both; }
.demo-fx-ticker { animation: demoFxTicker 28s linear infinite; }
.demo-fx-sheen { animation: demoFxSheen 1.6s ease-in-out 1 both; }
.demo-fx-rec { animation: demoFxBlink 1.2s ease-in-out infinite; }

@media (prefers-reduced-motion: reduce) {
  .demo-fx-glitch-r,
  .demo-fx-glitch-c,
  .demo-fx-beam,
  .demo-fx-impact,
  .demo-fx-ticker,
  .demo-fx-sheen,
  .demo-fx-rec {
    animation: none !important;
  }
}
`;

export function DemoFxStyles() {
  return <style>{FX_CSS}</style>;
}

/* Canvas particles that drift, link up when close, and part around the cursor. */
export function ParticleField({ className = "", density = 1 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (!canvas || !ctx) return undefined;

    const reduce =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pointer = { x: -9999, y: -9999 };

    let width = 0;
    let height = 0;
    let particles = [];
    let frame = 0;

    function build() {
      const rect = canvas.getBoundingClientRect();

      width = rect.width;
      height = rect.height;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.round((width < 640 ? 30 : 80) * density);

      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.6 + 0.6,
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
      }));
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;

        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 120 && dist > 0) {
          p.x += (dx / dist) * 1.2;
          p.y += (dy / dist) * 1.2;
        }

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, 0.85)`;
        ctx.fill();
      }

      ctx.lineWidth = 0.6;

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);

          if (d < 110) {
            ctx.strokeStyle = `rgba(${a.color}, ${(1 - d / 110) * 0.35})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
    }

    function loop() {
      draw();
      frame = requestAnimationFrame(loop);
    }

    function handlePointer(event) {
      const rect = canvas.getBoundingClientRect();

      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    }

    function handleResize() {
      build();
    }

    build();

    if (reduce) {
      draw();
    } else {
      frame = requestAnimationFrame(loop);
    }

    window.addEventListener("resize", handleResize);
    window.addEventListener("pointermove", handlePointer, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointer);
    };
  }, [density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
    />
  );
}

/* The logo with RGB-split glitch copies and a light sweep. */
export function GlitchLogo({ src, alt, active = false, className = "" }) {
  const copy =
    "pointer-events-none absolute inset-0 z-0 h-auto w-full select-none object-contain opacity-70";

  return (
    <div className={`relative isolate ${className}`}>
      {active && (
        <>
          <img
            aria-hidden="true"
            alt=""
            draggable="false"
            src={src}
            className={`${copy} demo-fx-glitch-r`}
            style={{ filter: "hue-rotate(300deg) saturate(4)" }}
          />
          <img
            aria-hidden="true"
            alt=""
            draggable="false"
            src={src}
            className={`${copy} demo-fx-glitch-c`}
            style={{ filter: "hue-rotate(170deg) saturate(4)" }}
          />
        </>
      )}

      <img
        src={src}
        alt={alt}
        draggable="false"
        className="relative z-10 h-auto w-full select-none object-contain drop-shadow-[0_0_40px_rgba(124,58,237,0.35)]"
      />

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        <span className="demo-fx-sheen absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent" />
      </span>
    </div>
  );
}

/* Scrolling strip of platform words. */
export function Ticker({ className = "" }) {
  const items = [...TICKER_ITEMS, ...TICKER_ITEMS];

  return (
    <div
      aria-hidden="true"
      className={`overflow-hidden border-y border-white/[0.06] bg-black/40 py-3 ${className}`}
    >
      <div className="demo-fx-ticker flex w-max">
        {items.map((text, index) => (
          <span
            key={`${text}-${index}`}
            className="flex shrink-0 items-center gap-6 pr-10 text-[11px] font-black uppercase tracking-[0.2em] text-white/70 sm:tracking-[0.35em]"
          >
            {text}
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400 shadow-[0_0_10px_#a78bfa]" />
          </span>
        ))}
      </div>
    </div>
  );
}

/* A ring that bursts out of the centre of the screen. Remounts when triggerKey changes. */
export function ImpactRing({ triggerKey }) {
  return (
    <div
      key={triggerKey}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30"
    >
      <span className="demo-fx-impact absolute left-1/2 top-1/2 h-24 w-24 rounded-full border-2 border-violet-300/70" />
      <span
        className="demo-fx-impact absolute left-1/2 top-1/2 h-24 w-24 rounded-full border border-cyan-300/50"
        style={{ animationDelay: "140ms" }}
      />
    </div>
  );
}

/* Camera-style corner brackets with a REC timecode and scene label. */
export function HudFrame({ timecode, label }) {
  const corner = "absolute h-5 w-5 border-violet-300/60";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20"
    >
      <span className={`${corner} left-2 top-2 border-l-2 border-t-2`} />
      <span className={`${corner} right-2 top-2 border-r-2 border-t-2`} />
      <span className={`${corner} bottom-2 left-2 border-b-2 border-l-2`} />
      <span className={`${corner} bottom-2 right-2 border-b-2 border-r-2`} />

      <div className="absolute bottom-4 left-5 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.25em] text-violet-200/80">
        <span className="demo-fx-rec h-1.5 w-1.5 rounded-full bg-red-400" />
        REC {timecode}
      </div>

      <div className="absolute bottom-4 right-5 font-mono text-[9px] uppercase tracking-[0.25em] text-cyan-200/70">
        {label}
      </div>
    </div>
  );
}

/* A soft glow that follows the cursor across the showcase. */
export function CursorGlow() {
  const glowRef = useRef(null);

  useEffect(() => {
    const glow = glowRef.current;
    const area = glow?.parentElement;

    if (!glow || !area) return undefined;

    function handleMove(event) {
      const rect = area.getBoundingClientRect();

      glow.style.transform = `translate(${event.clientX - rect.left - 150}px, ${
        event.clientY - rect.top - 150
      }px)`;
    }

    area.addEventListener("pointermove", handleMove, { passive: true });

    return () => area.removeEventListener("pointermove", handleMove);
  }, []);

  return (
    <div
      ref={glowRef}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 h-[300px] w-[300px] rounded-full bg-violet-500/15 blur-[60px] transition-transform duration-150 ease-out"
    />
  );
}

/* Diagonal light beams for the closing card. */
export function LightBeams() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {beams.map((beam) => (
        <span
          key={beam.top}
          className={`demo-fx-beam absolute left-0 h-[2px] bg-gradient-to-r ${beam.color} shadow-[0_0_18px_currentColor]`}
          style={{
            top: beam.top,
            width: beam.width,
            "--beam-rot": beam.rot,
            animationDelay: beam.delay,
          }}
        />
      ))}
    </div>
  );
}

/* Intro: a boot counter, a glitch logo reveal, then the ticker and tagline.
   Runs on its own timer, so it finishes after INTRO_MS regardless of the scene clock. */
export function IntroCard({ visible, onDone }) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const doneRef = useRef(onDone);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (!visible) return undefined;

    const reduce =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    if (reduce) {
      doneRef.current?.();
      return undefined;
    }

    const start = performance.now();
    let frame = 0;

    function tick(now) {
      const elapsed = now - start;

      setElapsedMs(elapsed);

      if (elapsed >= INTRO_MS) {
        doneRef.current?.();
        return;
      }

      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [visible]);

  if (!visible) return null;

  const t = elapsedMs;
  const boot = Math.min(100, Math.round((t / 1800) * 100));
  const logoIn = t > 250;
  const glitchOn = t > 1100;
  const tickerIn = t > 1400;
  const taglineIn = t > 1900;
  const fading = t > INTRO_MS - 600;

  return (
    <div
      className={`absolute inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#03040b] px-6 transition-opacity duration-500 ${
        fading ? "opacity-0" : "opacity-100"
      }`}
    >
      <ParticleField className="absolute inset-0 h-full w-full" />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/4 top-1/3 h-80 w-80 rounded-full bg-violet-600/25 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1/4 right-1/4 h-80 w-80 rounded-full bg-cyan-500/15 blur-[120px]"
        style={{ animationDelay: "-4s" }}
      />

      <p
        className={`absolute left-0 right-0 top-[18%] text-center font-mono text-[10px] uppercase tracking-[0.3em] text-violet-300/80 transition-opacity duration-300 ${
          t < 1900 ? "opacity-100" : "opacity-0"
        }`}
      >
        Initialising campus network · {String(boot).padStart(3, "0")}%
      </p>

      <div
        className={`relative w-full max-w-[460px] transition-all duration-1000 ease-out sm:max-w-[560px] ${
          logoIn ? "scale-100 opacity-100 blur-0" : "scale-95 opacity-0 blur-md"
        }`}
      >
        <GlitchLogo src={LOGO_SRC} alt="Campus Gamers Hub" active={glitchOn} />
      </div>

      <p
        className={`mt-10 text-center text-[11px] font-semibold uppercase tracking-[0.3em] sm:tracking-[0.5em] text-slate-400 transition-all duration-1000 ${
          taglineIn ? "opacity-100" : "opacity-0"
        }`}
      >
        Find your squad. Play. Compete. Connect.
      </p>

      <div
        className={`absolute bottom-10 left-0 right-0 transition-opacity duration-700 ${
          tickerIn ? "opacity-100" : "opacity-0"
        }`}
      >
        <Ticker />
      </div>
    </div>
  );
}

/* Outro: light beams, the logo, the closing line, the calls to action, and the ticker. */
export function OutroCard({ clock, onReplay, onClose }) {
  const titleIn = reached(clock, 300);
  const ctaIn = reached(clock, 1500);
  const tickerIn = reached(clock, 2200);

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#03040b]/95 px-6 text-center backdrop-blur-xl">
      <ParticleField className="absolute inset-0 h-full w-full" density={1.2} />
      <LightBeams />

      <div
        aria-hidden="true"
        className="demo-drift pointer-events-none absolute left-1/3 top-1/3 h-72 w-72 rounded-full bg-violet-600/25 blur-[110px]"
      />

      <div
        className={`relative w-[220px] transition-all duration-1000 sm:w-[300px] ${
          titleIn ? "scale-100 opacity-100" : "scale-90 opacity-0"
        }`}
      >
        <GlitchLogo src={LOGO_SRC} alt="Campus Gamers Hub" active />
      </div>

      <h2
        className={`relative mt-6 text-3xl font-black uppercase tracking-tight text-white transition-all duration-1000 sm:text-5xl ${
          titleIn ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
        }`}
      >
        Find your squad.
        <span className="block text-violet-400">Play. Compete.</span>
        <span className="block bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">
          Connect.
        </span>
      </h2>

      <div
        className={`relative mt-10 flex flex-col items-center gap-3 transition-all duration-700 sm:flex-row ${
          ctaIn ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-violet-600 px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-violet-600/30 transition hover:bg-violet-500"
        >
          Join the community
        </button>

        <button
          type="button"
          onClick={onReplay}
          className="rounded-xl border border-white/10 bg-white/[0.05] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/[0.1]"
        >
          Replay trailer
        </button>
      </div>

      <div
        className={`absolute bottom-10 left-0 right-0 transition-opacity duration-700 ${
          tickerIn ? "opacity-100" : "opacity-0"
        }`}
      >
        <Ticker />
      </div>
    </div>
  );
}
