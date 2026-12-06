import { Link } from "react-router-dom";
import { MessageCircle, ShieldCheck, Swords, Trophy } from "lucide-react";

const LOGO_SRC = "/images/cgh-logo-full.png";

const highlights = [
  { icon: Swords, text: "Challenge players across campuses" },
  { icon: MessageCircle, text: "Private chat once a challenge is accepted" },
  { icon: ShieldCheck, text: "Results confirmed by both players" },
  { icon: Trophy, text: "Climb the leaderboard, one match at a time" },
];

export default function AuthShell({ title, subtitle, children }) {
  return (
    <main className="site-atmosphere relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-4 py-10 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-0 h-[480px] w-[480px] rounded-full bg-violet-600/20 blur-[140px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 bottom-0 h-[480px] w-[480px] rounded-full bg-blue-600/15 blur-[140px]"
      />

      <div className="relative grid w-full max-w-5xl items-center gap-10 lg:grid-cols-[1fr_440px] lg:gap-16">
        {/* Brand panel: desktop only */}
        <aside className="hidden lg:block">
          <Link to="/" className="inline-block">
            <img
              src={LOGO_SRC}
              alt="Campus Gamers Hub"
              className="h-14 w-auto max-w-[300px] object-contain"
            />
          </Link>

          <h2 className="mt-10 text-4xl font-black leading-tight tracking-tight text-white xl:text-5xl">
            Your squad is{" "}
            <span className="bg-gradient-to-r from-violet-400 to-cyan-300 bg-clip-text text-transparent">
              waiting.
            </span>
          </h2>

          <p className="mt-4 max-w-md text-sm leading-7 text-slate-400">
            The gaming community built for students across Nigerian universities
            and tertiary institutions.
          </p>

          <ul className="mt-10 space-y-4">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10 text-violet-300">
                  <Icon size={17} aria-hidden="true" />
                </span>
                <span className="text-sm text-slate-300">{text}</span>
              </li>
            ))}
          </ul>
        </aside>

        {/* Form card */}
        <section className="relative mx-auto w-full max-w-md">
          <div
            aria-hidden="true"
            className="absolute -inset-px rounded-3xl bg-gradient-to-br from-violet-500/40 via-white/5 to-cyan-400/30"
          />

          <div className="relative rounded-3xl bg-[#0b1224]/95 p-6 shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-8">
            <div className="mb-7 flex justify-center lg:hidden">
              <Link to="/">
                <img
                  src={LOGO_SRC}
                  alt="Campus Gamers Hub"
                  className="h-12 w-auto max-w-[260px] object-contain"
                />
              </Link>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">{subtitle}</p>

            <div className="mt-7">{children}</div>
          </div>
        </section>
      </div>
    </main>
  );
}

export function AuthField({
  id,
  label,
  icon: Icon,
  action,
  endSlot,
  ...inputProps
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-medium text-slate-300">
          {label}
        </label>
        {action}
      </div>

      <div className="group relative">
        {Icon && (
          <Icon
            size={17}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-violet-300"
          />
        )}

        <input
          id={id}
          className={`w-full rounded-xl border border-white/10 bg-[#080f20]/80 py-3.5 text-sm text-white placeholder:text-slate-600 outline-none transition focus:border-violet-500/70 focus:ring-4 focus:ring-violet-500/15 ${
            Icon ? "pl-11" : "pl-4"
          } ${endSlot ? "pr-12" : "pr-4"}`}
          {...inputProps}
        />

        {endSlot && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2">
            {endSlot}
          </div>
        )}
      </div>
    </div>
  );
}