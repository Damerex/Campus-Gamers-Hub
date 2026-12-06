import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Gamepad2, X } from "lucide-react";

const avatarTones = [
  "from-violet-500 to-indigo-500",
  "from-cyan-500 to-blue-600",
  "from-fuchsia-500 to-purple-600",
  "from-amber-400 to-orange-600",
];

const skillStyles = {
  beginner: "bg-slate-500/15 text-slate-300 ring-slate-400/20",
  intermediate: "bg-blue-500/15 text-blue-300 ring-blue-400/20",
  advanced: "bg-amber-500/15 text-amber-300 ring-amber-400/20",
  expert: "bg-rose-500/15 text-rose-300 ring-rose-400/20",
};

const skillProgress = {
  beginner: 25,
  intermediate: 50,
  advanced: 75,
  expert: 100,
};

export function initialsOf(name = "") {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "P"
  );
}

function toneFor(seed = "") {
  let hash = 0;

  for (const char of seed) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }

  return avatarTones[hash % avatarTones.length];
}

export function GlassPanel({ className = "", children, ...props }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-b from-white/[0.06] to-white/[0.015] shadow-2xl shadow-black/30 backdrop-blur-xl ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function Avatar({ src, name = "", size = "h-12 w-12", ring = true }) {
  return (
    <div
      className={`${size} shrink-0 rounded-full ${
        ring
          ? "bg-gradient-to-br from-violet-400 via-indigo-400 to-cyan-300 p-[2px]"
          : ""
      }`}
    >
      <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#0b1224]">
        {src ? (
          <img src={src} alt={name} className="h-full w-full object-cover" />
        ) : (
          <span
            className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${toneFor(
              name,
            )} text-sm font-black text-white`}
          >
            {initialsOf(name)}
          </span>
        )}
      </div>
    </div>
  );
}

export function ZoomableAvatar({ src, name = "", size, ring, className = "" }) {
  const [open, setOpen] = useState(false);
  const zoomable = Boolean(src);

  useEffect(() => {
    if (!open) return undefined;

    function handleKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }

    const previousOverflow = document.body.style.overflow;

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => zoomable && setOpen(true)}
        disabled={!zoomable}
        aria-label={zoomable ? `View ${name}'s photo larger` : undefined}
        className={`shrink-0 rounded-full transition motion-safe:hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 disabled:cursor-default motion-safe:disabled:hover:scale-100 ${
          zoomable ? "cursor-zoom-in" : ""
        } ${className}`}
      >
        <Avatar src={src} name={name} size={size} ring={ring} />
      </button>

      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${name}'s photo`}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md sm:p-8"
          >
            <button
              type="button"
              autoFocus
              onClick={() => setOpen(false)}
              aria-label="Close photo"
              className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:right-6 sm:top-6"
            >
              <X size={20} aria-hidden="true" />
            </button>

            <div
              onClick={(event) => event.stopPropagation()}
              className="flex flex-col items-center gap-4"
            >
              <img
                src={src}
                alt={name}
                className="max-h-[78vh] max-w-[92vw] rounded-3xl border border-white/10 object-contain shadow-2xl shadow-black/60 sm:max-w-[80vw]"
              />

              {name && (
                <p className="rounded-full bg-white/[0.06] px-4 py-1.5 text-sm font-semibold text-white ring-1 ring-white/10">
                  {name}
                </p>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export function SkillChip({ level }) {
  const key = (level || "").toLowerCase();

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ${
        skillStyles[key] || "bg-white/5 text-slate-400 ring-white/10"
      }`}
    >
      {level || "Not specified"}
    </span>
  );
}

export function SkillMeter({ level }) {
  const width = skillProgress[(level || "").toLowerCase()] ?? 10;

  return (
    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
      <div
        className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-400 to-cyan-300 transition-[width] duration-700"
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

export function StatTile({ icon: Icon, label, value, tone = "text-violet-300" }) {
  return (
    <GlassPanel className="p-4 sm:p-5">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] ${tone}`}
      >
        <Icon size={17} aria-hidden="true" />
      </span>

      <p className="mt-4 text-2xl font-black tabular-nums text-white sm:text-3xl">
        {value}
      </p>

      <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-slate-500">
        {label}
      </p>
    </GlassPanel>
  );
}

export function SectionHeader({ title, description, action }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 className="text-lg font-bold tracking-tight text-white sm:text-xl">
          {title}
        </h2>

        {description && (
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            {description}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

export { Gamepad2 };