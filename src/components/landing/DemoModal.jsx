import { useEffect, useRef, useState } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  MessageCircle,
  Mic,
  MousePointer2,
  MoreHorizontal,
  Pause,
  Phone,
  PhoneMissed,
  PhoneOff,
  Play,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Swords,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";

import {
  CursorGlow,
  DemoFxStyles,
  HudFrame,
  ImpactRing,
  IntroCard,
  OutroCard,
} from "./DemoEffects";

const LOGO_SRC = "/images/cgh-logo-full.png";

const TICK_MS = 50;
const SCENE_MS = 7000;
const INTRO_MS = 3200;

/* ---------------------------------- helpers ---------------------------------- */

const reached = (clock, at) => clock >= at;

const progressBetween = (clock, from, to) =>
  Math.min(1, Math.max(0, (clock - from) / (to - from)));

const reveal = (show) =>
  `transition-all duration-700 ease-out ${
    show ? "translate-y-0 opacity-100 blur-0" : "translate-y-3 opacity-0 blur-[3px]"
  }`;

function countUp(target, clock, start, duration, from = 0) {
  return Math.round(
    from + (target - from) * progressBetween(clock, start, start + duration),
  );
}

function typed(text, clock, start, speed = 50) {
  const count = Math.max(0, Math.floor((clock - start) / speed));
  return text.slice(0, count);
}

function formatTimecode(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

const formatNaira = (value) => `₦${value.toLocaleString("en-US")}`;

/* ------------------------------- shared pieces ------------------------------- */

function Avatar({
  initials,
  tone = "from-violet-500 to-blue-500",
  size = "h-11 w-11",
}) {
  return (
    <div
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${tone} text-xs font-black text-white shadow-lg ring-1 ring-white/10`}
    >
      {initials}
    </div>
  );
}

const toastTones = {
  violet: "border-violet-400/30 text-violet-300",
  emerald: "border-emerald-400/30 text-emerald-300",
  red: "border-red-400/30 text-red-300",
};

function Toast({ show, icon: Icon, tone = "violet", title, body }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute bottom-3 right-3 z-20 flex w-[240px] items-center gap-3 rounded-xl border bg-[#0d1528]/95 p-3 shadow-2xl shadow-black/60 backdrop-blur-md transition-all duration-500 ease-out ${
        toastTones[tone]
      } ${show ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"}`}
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06]">
        <Icon size={16} />
      </div>

      <div className="min-w-0">
        <p className="truncate text-[11px] font-bold text-white">{title}</p>
        <p className="truncate text-[10px] text-slate-400">{body}</p>
      </div>
    </div>
  );
}

function Cursor({ visible, x, y, clicked }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute z-30 transition-[left,top,opacity] duration-700 ease-out ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      style={{ left: x, top: y }}
    >
      <MousePointer2
        size={20}
        className="fill-white text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]"
      />

      {clicked && (
        <span className="demo-ripple absolute -left-3 -top-3 h-7 w-7 rounded-full border-2 border-violet-300" />
      )}
    </div>
  );
}

function Bubble({ mine = false, status, time, children }) {
  return (
    <div
      className={`demo-bubble-in flex ${mine ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-[12px] leading-5 shadow-md ${
          mine
            ? "rounded-br-md bg-gradient-to-br from-violet-600 to-indigo-600 text-white"
            : "rounded-bl-md border border-white/[0.06] bg-[#19243c] text-slate-200"
        }`}
      >
        {children}

        <div
          className={`mt-1 flex items-center justify-end gap-1 text-[9px] tabular-nums ${
            mine ? "text-white/60" : "text-slate-500"
          }`}
        >
          <span>{time}</span>

          {mine &&
            (status === "read" ? (
              <>
                <CheckCheck size={12} className="text-cyan-300" />
                <span className="sr-only">Read</span>
              </>
            ) : (
              <>
                <Check size={12} />
                <span className="sr-only">Sent</span>
              </>
            ))}
        </div>
      </div>
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="demo-bubble-in flex justify-start">
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-white/[0.06] bg-[#19243c] px-3.5 py-3">
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

const voiceBars = Array.from({ length: 24 }, (_, index) => 6 + ((index * 7) % 13));

function VoiceBubble({ progress }) {
  return (
    <div className="demo-bubble-in flex justify-start">
      <div className="flex w-[220px] items-center gap-2.5 rounded-2xl rounded-bl-md border border-white/[0.06] bg-[#19243c] p-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-500 text-white">
          <Play size={13} fill="currentColor" className="ml-0.5" />
        </span>

        <div className="flex h-6 min-w-0 flex-1 items-center gap-[2px]">
          {voiceBars.map((height, index) => {
            const played = (index + 1) / voiceBars.length <= progress;

            return (
              <span
                key={index}
                className={`demo-wave w-[2.5px] rounded-full ${
                  played ? "bg-violet-300" : "bg-white/20"
                }`}
                style={{
                  height: `${height}px`,
                  animationDelay: `${index * 60}ms`,
                }}
              />
            );
          })}
        </div>

        <span className="shrink-0 text-[10px] tabular-nums text-slate-400">
          0:18
        </span>
      </div>
    </div>
  );
}

const callTones = {
  red: "bg-red-500 text-white",
  emerald: "bg-emerald-500 text-white",
  neutral: "border border-white/10 bg-white/[0.08] text-white",
};

function CallButton({ icon: Icon, tone, label, small = false }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span
        className={`flex items-center justify-center rounded-full shadow-lg ${
          small ? "h-11 w-11" : "h-14 w-14"
        } ${callTones[tone]}`}
      >
        <Icon size={small ? 18 : 21} />
      </span>
      <span className="text-[10px] text-slate-400">{label}</span>
    </div>
  );
}

function CallRow({ show, tone, icon: Icon, title, detail }) {
  const isMissed = tone === "red";

  return (
    <div
      className={`${reveal(show)} flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
        isMissed
          ? "border-red-500/25 border-l-4 border-l-red-500 bg-red-500/[0.06]"
          : "border-white/[0.08] bg-[#111a30]"
      }`}
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
          isMissed
            ? "bg-red-500/15 text-red-400"
            : "bg-emerald-500/10 text-emerald-400"
        }`}
      >
        <Icon size={15} />
      </span>

      <div className="min-w-0 flex-1">
        <p
          className={`text-[12px] font-semibold ${
            isMissed ? "text-red-400" : "text-emerald-300"
          }`}
        >
          {title}
        </p>
        <p className="truncate text-[10px] text-slate-500">{detail}</p>
      </div>
    </div>
  );
}

/* --------------------------------- scenes --------------------------------- */

function DashboardScene({ clock }) {
  const matches = countUp(18, clock, 300, 1400);
  const wins = countUp(12, clock, 450, 1300);
  const games = countUp(4, clock, 600, 1100);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col gap-3">
      <div className="relative overflow-hidden rounded-2xl border border-violet-400/15 bg-gradient-to-br from-[#20154a] via-[#121b3a] to-[#0b1428] p-5 sm:p-6">
        <div className="demo-drift pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-violet-500/25 blur-[70px]" />

        <div className="relative flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300">
              Player dashboard
            </p>
            <h3 className="mt-2 text-xl font-black tracking-tight text-white sm:text-2xl">
              Welcome back, Daniel.
            </h3>
            <p className="mt-1.5 text-xs text-slate-400">
              Your gaming journey continues.
            </p>
          </div>

          <Avatar initials="DG" size="h-14 w-14 sm:h-16 sm:w-16" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {[
          [matches, "Matches played", Swords],
          [wins, "Wins recorded", Trophy],
          [games, "Games added", Gamepad2],
        ].map(([value, label, Icon]) => (
          <div
            key={label}
            className="rounded-xl border border-white/[0.07] bg-[#111a30] p-3 sm:p-4"
          >
            <Icon size={15} className="mb-2.5 text-violet-300" />
            <p className="text-xl font-black tabular-nums text-white sm:text-2xl">
              {String(value).padStart(2, "0")}
            </p>
            <p className="mt-1 text-[9px] leading-4 text-slate-500 sm:text-[10px]">
              {label}
            </p>
          </div>
        ))}
      </div>

      <div
        className={`${reveal(
          reached(clock, 2800),
        )} flex items-center justify-between rounded-xl border border-emerald-400/15 bg-emerald-400/[0.05] p-3`}
      >
        <div className="flex items-center gap-2.5">
          <ShieldCheck size={17} className="text-emerald-300" />
          <div>
            <p className="text-xs font-semibold text-white">
              Your player profile
            </p>
            <p className="text-[10px] text-slate-500">Ready to compete</p>
          </div>
        </div>
        <CheckCircle2 size={17} className="text-emerald-300" />
      </div>

      <Toast
        show={clock >= 1800 && clock < 5200}
        icon={Trophy}
        tone="violet"
        title="Match result confirmed"
        body="Daniel 3 — 1 Tunde"
      />
    </div>
  );
}

const discoverPlayers = [
  {
    id: "tunde",
    initials: "TB",
    name: "Tunde Bello",
    school: "University of Ibadan",
    game: "EA SPORTS FC",
    level: "Advanced",
    tone: "from-cyan-500 to-blue-600",
    at: 1200,
  },
  {
    id: "kemi",
    initials: "KO",
    name: "Kemi Ola",
    school: "University of Lagos",
    game: "PUBG Mobile",
    level: "Intermediate",
    tone: "from-fuchsia-500 to-purple-600",
    at: 1600,
  },
  {
    id: "amara",
    initials: "AE",
    name: "Amara Eze",
    school: "University of Nigeria",
    game: "eFootball",
    level: "Advanced",
    tone: "from-violet-500 to-indigo-500",
    at: 2000,
  },
];

function DiscoverScene({ clock }) {
  const query = typed("EA SPORTS FC", clock, 300, 90);
  const typing = clock >= 300 && query.length < 12;
  const featuredLit = reached(clock, 2800);
  const sent = reached(clock, 4300);
  const cursorVisible = clock >= 2600 && clock < 5400;
  const cursorPosition =
    clock < 3300 ? { x: "62%", y: "140%" } : { x: "86%", y: "33%" };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-white">Discover players</p>
          <p className="mt-0.5 text-[10px] text-slate-500">
            Meet gamers across institutions
          </p>
        </div>

        <span className="shrink-0 rounded-full border border-violet-400/20 bg-violet-400/10 px-2.5 py-1 text-[9px] font-semibold text-violet-300">
          SAMPLE
        </span>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0b1427] px-3 py-2.5">
        <Search size={14} className="shrink-0 text-slate-500" />

        <span className="text-[11px] text-slate-200">{query}</span>

        {typing && <span className="demo-blink h-3.5 w-px bg-violet-300" />}

        {!query && !typing && (
          <span className="text-[11px] text-slate-600">
            Search by player, game or institution
          </span>
        )}
      </div>

      <div className="space-y-2.5">
        {discoverPlayers.map((player) => {
          const shown = reached(clock, player.at);
          const featured = player.id === "tunde";

          return (
            <div key={player.id} className="relative">
              <div
                className={`${reveal(shown)} rounded-xl border p-3 ${
                  featured && featuredLit
                    ? "border-violet-400/40 bg-violet-500/[0.08] shadow-[0_0_30px_rgba(124,58,237,0.18)]"
                    : "border-white/[0.07] bg-[#111a30]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Avatar
                    initials={player.initials}
                    tone={player.tone}
                    size="h-9 w-9"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-white">
                      {player.name}
                    </p>
                    <p className="truncate text-[10px] text-slate-500">
                      {player.school}
                    </p>
                  </div>

                  {featured ? (
                    <span
                      className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition-colors duration-300 ${
                        sent
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-violet-600 text-white"
                      }`}
                    >
                      {sent ? "Sent" : "Challenge"}
                    </span>
                  ) : (
                    <MoreHorizontal
                      size={16}
                      className="shrink-0 text-slate-600"
                    />
                  )}
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <span className="rounded-md bg-violet-400/10 px-2 py-1 text-[9px] text-violet-300">
                    {player.game}
                  </span>
                  <span className="rounded-md bg-cyan-400/10 px-2 py-1 text-[9px] text-cyan-300">
                    {player.level}
                  </span>
                </div>
              </div>

              {featured && (
                <Cursor
                  visible={cursorVisible}
                  clicked={clock >= 4000 && clock < 4800}
                  x={cursorPosition.x}
                  y={cursorPosition.y}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ChallengeScene({ clock }) {
  const accepted = reached(clock, 3300);
  const unlocked = reached(clock, 4200);

  const milestones = [
    { label: "Sent", at: 600 },
    { label: "Accepted", at: 3300 },
    { label: "Unlocked", at: 4200 },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-300">
            Match request
          </p>
          <h3 className="mt-2 text-lg font-black text-white sm:text-2xl">
            {accepted ? "Challenge accepted." : "The challenge is on."}
          </h3>
        </div>

        <div
          className={`rounded-xl p-3 transition-colors duration-500 ${
            accepted
              ? "bg-emerald-500/10 text-emerald-300"
              : "bg-violet-500/10 text-violet-300"
          }`}
        >
          <Swords size={22} />
        </div>
      </div>

      <div className="my-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:my-8">
        <div
          className={`text-center transition-all duration-700 ease-out ${
            reached(clock, 200)
              ? "translate-x-0 opacity-100"
              : "-translate-x-8 opacity-0"
          }`}
        >
          <div className="mx-auto w-fit">
            <Avatar initials="DG" size="h-14 w-14 sm:h-20 sm:w-20" />
          </div>
          <p className="mt-3 text-xs font-bold text-white">Daniel</p>
          <p className="mt-0.5 text-[9px] text-slate-500">You</p>
        </div>

        <div className="text-center">
          <div
            className={`rounded-full border border-violet-400/20 bg-violet-400/10 p-3 text-violet-300 transition-transform duration-500 ${
              reached(clock, 800) && !accepted ? "demo-pulse" : ""
            } ${accepted ? "scale-110" : "scale-100"}`}
          >
            <Zap size={20} />
          </div>
          <p className="mt-2 text-[9px] font-black tracking-widest text-slate-500">
            VS
          </p>
        </div>

        <div
          className={`text-center transition-all duration-700 ease-out ${
            reached(clock, 200)
              ? "translate-x-0 opacity-100"
              : "translate-x-8 opacity-0"
          }`}
        >
          <div className="mx-auto w-fit">
            <Avatar
              initials="TB"
              tone="from-cyan-500 to-blue-600"
              size="h-14 w-14 sm:h-20 sm:w-20"
            />
          </div>
          <p className="mt-3 text-xs font-bold text-white">Tunde</p>
          <p className="mt-0.5 text-[9px] text-slate-500">Opponent</p>
        </div>
      </div>

      <div className="rounded-xl border border-white/[0.08] bg-[#0b1427] p-4">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-slate-400">Challenge status</span>
          <span
            className={`rounded-full px-2.5 py-1 text-[9px] font-semibold transition-colors duration-500 ${
              accepted
                ? "bg-emerald-400/10 text-emerald-300"
                : "bg-amber-400/10 text-amber-300"
            }`}
          >
            {accepted ? "ACCEPTED" : "PENDING"}
          </span>
        </div>

        <p className="mt-2 text-sm font-bold text-white">
          {accepted ? "Ready to play" : "Awaiting response"}
        </p>
        <p className="mt-1 text-[10px] text-slate-500">
          EA SPORTS FC · Friendly match
        </p>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {milestones.map((milestone) => {
          const lit = reached(clock, milestone.at);

          return (
            <div key={milestone.label} className="space-y-2">
              <div
                className={`h-1 rounded-full transition-colors duration-500 ${
                  lit
                    ? "bg-gradient-to-r from-violet-500 to-cyan-400"
                    : "bg-white/10"
                }`}
              />
              <p
                className={`text-[10px] font-semibold transition-colors duration-500 ${
                  lit ? "text-slate-200" : "text-slate-600"
                }`}
              >
                {milestone.label}
              </p>
            </div>
          );
        })}
      </div>

      {unlocked && (
        <p className="demo-bubble-in mt-4 flex items-center gap-2 text-[11px] text-emerald-300">
          <ShieldCheck size={15} />
          Private messaging unlocked.
        </p>
      )}
    </div>
  );
}

function ChatScene({ clock }) {
  const incomingTyping = clock >= 400 && clock < 1100;
  const incomingShown = reached(clock, 1100);
  const composing = clock >= 1600 && clock < 3000;
  const draft = reached(clock, 3000)
    ? ""
    : typed("Sounds good, 8pm?", clock, 1600, 70);
  const outgoingShown = reached(clock, 3000);
  const read = reached(clock, 3800);
  const voiceShown = reached(clock, 4300);
  const voiceProgress = voiceShown ? progressBetween(clock, 4300, 6300) : 0;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0c1427]">
      <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
        <div className="flex items-center gap-3">
          <Avatar
            initials="TB"
            tone="from-cyan-500 to-blue-600"
            size="h-9 w-9"
          />
          <div>
            <p className="text-xs font-bold text-white">Tunde Bello</p>
            <p className="text-[9px] text-slate-500">Private conversation</p>
          </div>
        </div>

        <span className="rounded-lg border border-white/10 bg-white/[0.04] p-2 text-violet-300">
          <Phone size={14} />
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col justify-end gap-2.5 overflow-hidden px-4 py-4">
        <div className="mx-auto w-fit rounded-full bg-white/[0.04] px-3 py-1 text-[9px] text-slate-500">
          Today
        </div>

        {incomingTyping && <TypingBubble />}

        {incomingShown && (
          <Bubble time="7:08 PM">
            Challenge accepted. When do you want to play?
          </Bubble>
        )}

        {outgoingShown && (
          <Bubble mine status={read ? "read" : "sent"} time="7:12 PM">
            Sounds good, 8pm?
          </Bubble>
        )}

        {voiceShown && <VoiceBubble progress={voiceProgress} />}
      </div>

      <div className="flex items-center gap-2 border-t border-white/[0.07] bg-[#0a1120] p-2.5">
        <div className="flex min-h-9 min-w-0 flex-1 items-center rounded-xl border border-white/[0.08] bg-[#0b1427] px-3 py-2">
          <span className="text-[11px] text-slate-200">{draft}</span>

          {composing && (
            <span className="demo-blink ml-0.5 h-3.5 w-px bg-violet-300" />
          )}

          {!draft && !composing && (
            <span className="text-[11px] text-slate-600">Write a message</span>
          )}
        </div>

        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors duration-300 ${
            draft ? "bg-violet-600 text-white" : "bg-white/[0.06] text-slate-500"
          }`}
        >
          <Send size={14} />
        </span>
      </div>
    </div>
  );
}

function CallScene({ clock }) {
  const ringing = clock < 1800;
  const connected = clock >= 1800 && clock < 5600;
  const ended = clock >= 5600;

  const callTime = formatTimecode(Math.max(0, Math.min(clock, 5600) - 1800));
  const statusLabel = ringing
    ? "Incoming audio call"
    : connected
      ? callTime
      : "Call ended";

  const waveBars = Array.from(
    { length: 14 },
    (_, index) => 6 + ((index * 5) % 12),
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5">
      <div className="relative w-full max-w-[280px] overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0c1427] px-6 py-7 text-center shadow-2xl shadow-black/40">
        <div className="pointer-events-none absolute -top-16 left-1/2 h-32 w-32 -translate-x-1/2 rounded-full bg-violet-600/20 blur-[60px]" />

        <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
          {ringing && (
            <>
              <span className="demo-ring absolute inset-0 rounded-full border border-emerald-400/40" />
              <span
                className="demo-ring absolute inset-0 rounded-full border border-emerald-400/30"
                style={{ animationDelay: "700ms" }}
              />
            </>
          )}

          <Avatar
            initials="TB"
            tone="from-cyan-500 to-blue-600"
            size="h-20 w-20"
          />
        </div>

        <p className="relative mt-4 text-sm font-bold text-white">Tunde Bello</p>

        <p
          className={`relative mt-1 text-[11px] tabular-nums ${
            connected ? "text-emerald-300" : "text-slate-400"
          }`}
        >
          {statusLabel}
        </p>

        <div
          className={`relative mt-4 flex h-6 items-center justify-center gap-[3px] transition-opacity duration-500 ${
            connected ? "opacity-100" : "opacity-0"
          }`}
        >
          {waveBars.map((height, index) => (
            <span
              key={index}
              className="demo-wave w-[3px] rounded-full bg-emerald-300/80"
              style={{
                height: `${height}px`,
                animationDelay: `${index * 80}ms`,
              }}
            />
          ))}
        </div>

        <div className="relative mt-6 flex items-center justify-center gap-5">
          {ringing && (
            <>
              <CallButton tone="red" icon={PhoneOff} label="Decline" />
              <CallButton tone="emerald" icon={Phone} label="Accept" />
            </>
          )}

          {connected && (
            <>
              <CallButton tone="neutral" icon={Mic} label="Mute" small />
              <CallButton tone="red" icon={PhoneOff} label="End" />
            </>
          )}

          {ended && <p className="text-[11px] text-slate-500">Call ended</p>}
        </div>
      </div>

      <div className="w-full max-w-[280px] space-y-2">
        <CallRow
          show={ended}
          tone="emerald"
          icon={Phone}
          title="Voice call"
          detail="Incoming · 00:03"
        />
        <CallRow
          show={reached(clock, 6000)}
          tone="red"
          icon={PhoneMissed}
          title="Missed call"
          detail="Incoming · 9:12 PM"
        />
      </div>
    </div>
  );
}

const marketListings = [
  {
    title: "Ultimate Team Account",
    game: "EA SPORTS FC",
    tag: "FEATURED",
    icon: "FC",
    tone: "from-violet-700 via-indigo-900 to-slate-950",
    price: 45000,
    seller: "Daniel",
    initials: "DO",
  },
  {
    title: "Premium Gaming Account",
    game: "PUBG MOBILE",
    tag: "LISTING",
    icon: "PUBG",
    tone: "from-orange-600 via-red-950 to-slate-950",
    price: 32000,
    seller: "Tunde",
    initials: "TB",
  },
];

function MarketplaceScene({ clock }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-white">
            Buy and sell game accounts
          </p>
          <p className="mt-0.5 text-[10px] text-slate-500">
            Listings from the gaming community
          </p>
        </div>

        <span className="rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-2.5 py-1 text-[9px] text-emerald-300">
          PREVIEW
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {marketListings.map((listing, index) => {
          const shown = reached(clock, index * 350);
          const price =
            index === 0
              ? countUp(listing.price, clock, 1200, 1200)
              : listing.price;
          const ctaActive = index === 0 && reached(clock, 3600);

          return (
            <div
              key={listing.title}
              className={`${reveal(
                shown,
              )} relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#111a30]`}
            >
              <div
                className={`relative flex h-28 items-center justify-center overflow-hidden bg-gradient-to-br ${listing.tone} sm:h-36`}
              >
                <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(rgba(255,255,255,.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:22px_22px]" />

                <div className="relative text-center">
                  <Gamepad2 size={32} className="mx-auto mb-1.5 text-white/80" />
                  <p className="text-lg font-black tracking-widest text-white/90">
                    {listing.icon}
                  </p>
                </div>

                <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-black/30 px-2.5 py-1 text-[8px] font-bold tracking-wider text-white">
                  {listing.tag}
                </span>

                {index === 0 && reached(clock, 1500) && (
                  <span className="demo-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                )}
              </div>

              <div className="p-3.5">
                <p className="text-[9px] font-semibold tracking-wider text-violet-300">
                  {listing.game}
                </p>
                <p className="mt-1 text-xs font-bold text-white">
                  {listing.title}
                </p>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <p className="text-base font-black tabular-nums text-white">
                    {formatNaira(price)}
                  </p>

                  <span
                    className={`rounded-lg px-3 py-2 text-[9px] font-semibold transition-colors duration-500 ${
                      ctaActive
                        ? "bg-violet-600 text-white ring-2 ring-violet-400/50"
                        : "bg-violet-600/20 text-violet-200"
                    }`}
                  >
                    Contact seller
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-2 border-t border-white/[0.06] pt-3">
                  <Avatar initials={listing.initials} size="h-6 w-6" />
                  <span className="text-[9px] text-slate-400">
                    Seller · {listing.seller}
                  </span>
                  <ShieldCheck size={13} className="ml-auto text-emerald-300" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-amber-400/15 bg-amber-400/[0.05] p-3">
        <ShieldCheck size={16} className="mt-0.5 shrink-0 text-amber-300" />
        <p className="text-[10px] leading-5 text-amber-100/70">
          Sample listings for demonstration. Review account details and follow
          the platform's transaction guidance before buying.
        </p>
      </div>
    </div>
  );
}

const leaderboardRows = [
  {
    id: "daniel",
    name: "Daniel Okafor",
    initials: "DO",
    tone: "from-violet-500 to-indigo-500",
    before: 1850,
    after: 1850,
  },
  {
    id: "tunde",
    name: "Tunde Bello",
    initials: "TB",
    tone: "from-cyan-500 to-blue-600",
    before: 1720,
    after: 1720,
  },
  {
    id: "amara",
    name: "Amara Eze",
    initials: "AE",
    tone: "from-fuchsia-500 to-purple-600",
    before: 1700,
    after: 1750,
  },
];

const ROW_HEIGHT = 60;

function LeaderboardScene({ clock }) {
  const won = reached(clock, 2600);

  const ranked = leaderboardRows
    .map((row) => ({
      ...row,
      points:
        row.id === "amara"
          ? countUp(row.after, clock, 2600, 900, row.before)
          : row.before,
    }))
    .sort((a, b) => b.points - a.points);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div
        className={`${reveal(
          reached(clock, 900),
        )} relative overflow-hidden rounded-2xl border border-amber-300/15 bg-gradient-to-br from-[#302044] via-[#171b38] to-[#0b1428] p-5`}
      >
        <div className="demo-drift pointer-events-none absolute -right-10 -top-12 h-48 w-48 rounded-full bg-amber-400/10 blur-[65px]" />

        <div className="relative flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">
              Competitive record
            </p>
            <h3 className="mt-2 text-lg font-black text-white sm:text-2xl">
              Rise through the ranks.
            </h3>
            <p className="mt-1.5 text-[10px] leading-5 text-slate-400">
              Confirmed results move your position.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-300/20 bg-amber-300/10 p-3.5 text-amber-200">
            <Trophy size={26} />
          </div>
        </div>

        <div className="relative mt-5 flex items-center gap-4 rounded-xl border border-white/[0.08] bg-black/20 px-4 py-3">
          <span className="text-2xl font-black text-white">3</span>
          <span className="text-xs text-slate-500">—</span>
          <span className="text-2xl font-black text-slate-400">1</span>

          <span className="ml-auto flex items-center gap-1.5 text-[10px] font-semibold text-emerald-300">
            <ShieldCheck size={14} />
            Confirmed by both players
          </span>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#111a30]">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5">
          <p className="text-xs font-bold text-white">Top players</p>
          <span className="text-[9px] text-slate-500">SAMPLE</span>
        </div>

        <div className="relative h-[180px] p-3">
          {ranked.map((row, index) => {
            const boosted =
              row.id === "amara" && won && !reached(clock, 4200);

            return (
              <div
                key={row.id}
                className="absolute inset-x-3 flex h-[52px] items-center gap-3 rounded-xl border border-white/[0.07] bg-[#0d1528] px-3.5 transition-[top] duration-700 ease-out"
                style={{ top: index * ROW_HEIGHT + 12 }}
              >
                <span
                  className={`w-6 text-xs font-black tabular-nums ${
                    index === 0 ? "text-amber-300" : "text-slate-500"
                  }`}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>

                <Avatar initials={row.initials} tone={row.tone} size="h-8 w-8" />

                <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-[11px] font-semibold text-slate-200">
                  <span className="truncate">{row.name}</span>
                  {index === 0 && (
                    <Star size={12} className="shrink-0 text-amber-300" />
                  )}
                </span>

                {boosted && (
                  <span className="demo-bubble-in rounded-full bg-emerald-400/15 px-2 py-0.5 text-[9px] font-bold text-emerald-300">
                    +50
                  </span>
                )}

                <span className="text-[11px] font-bold tabular-nums text-white">
                  {row.points.toLocaleString("en-US")}{" "}
                  <span className="text-[9px] text-slate-500">XP</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- scene registry ------------------------------- */

const scenes = [
  {
    id: "dashboard",
    label: "Dashboard",
    nav: 0,
    icon: Gamepad2,
    eyebrow: "The next level starts here",
    title: "Your campus.",
    accent: "Your gaming world.",
    description:
      "Meet the community built for student gamers. Discover players, compete across institutions and build your reputation.",
    Component: DashboardScene,
  },
  {
    id: "discover",
    label: "Discover",
    nav: 1,
    icon: Users,
    eyebrow: "Discover your squad",
    title: "Your next opponent",
    accent: "is out there.",
    description:
      "Find gamers across Nigerian universities and tertiary institutions, filter by game and send a challenge in seconds.",
    Component: DiscoverScene,
  },
  {
    id: "challenge",
    label: "Challenge",
    nav: 2,
    icon: Swords,
    eyebrow: "Built for competition",
    title: "Challenge.",
    accent: "Accept. Play.",
    description:
      "Send a challenge, get it accepted and unlock private messaging the moment both players are ready.",
    Component: ChallengeScene,
  },
  {
    id: "chat",
    label: "Messages",
    nav: 3,
    icon: MessageCircle,
    eyebrow: "Stay connected",
    title: "Conversations",
    accent: "go beyond text.",
    description:
      "Message your opponent, send voice notes and see read receipts, all in one private thread.",
    Component: ChatScene,
  },
  {
    id: "call",
    label: "Calls",
    nav: 3,
    icon: Phone,
    eyebrow: "Call when it matters",
    title: "Talk it through,",
    accent: "live.",
    description:
      "Start an audio call from any private conversation. Ring, connect and keep every call in your history.",
    Component: CallScene,
  },
  {
    id: "marketplace",
    label: "Marketplace",
    nav: 4,
    icon: Store,
    eyebrow: "The gaming marketplace",
    title: "Your accounts.",
    accent: "A new marketplace.",
    description:
      "Browse game account listings, view details and contact sellers privately.",
    Component: MarketplaceScene,
  },
  {
    id: "leaderboard",
    label: "Leaderboard",
    nav: 5,
    icon: Trophy,
    eyebrow: "Your record, your reputation",
    title: "Every match",
    accent: "moves you forward.",
    description:
      "Confirmed match results shape your competitive record and your place on the leaderboard.",
    Component: LeaderboardScene,
  },
];

const navItems = [
  { label: "Dashboard", icon: Gamepad2 },
  { label: "Discover", icon: Users },
  { label: "Challenges", icon: Swords },
  { label: "Messages", icon: MessageCircle },
  { label: "Marketplace", icon: Store },
  { label: "Leaderboard", icon: Trophy },
];

/* ------------------------------ cinematic layers ------------------------------ */

function Letterbox({ show }) {
  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 z-40 h-[12%] bg-black transition-transform duration-1000 ease-out ${
          show ? "translate-y-0" : "-translate-y-full"
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-40 h-[12%] bg-black transition-transform duration-1000 ease-out ${
          show ? "translate-y-0" : "translate-y-full"
        }`}
      />
    </>
  );
}

function Grain() {
  return (
    <div
      aria-hidden="true"
      className="demo-grain pointer-events-none absolute inset-[-50%] z-30 opacity-[0.07] [background-image:radial-gradient(rgba(255,255,255,0.9)_0.6px,transparent_0.6px)] [background-size:3px_3px]"
    />
  );
}

function ScanLine() {
  return (
    <div
      aria-hidden="true"
      className="demo-scan pointer-events-none absolute inset-x-0 z-30 h-24 bg-gradient-to-b from-transparent via-violet-300/[0.05] to-transparent"
    />
  );
}

function SceneTransition({ triggerKey }) {
  return (
    <div
      key={triggerKey}
      aria-hidden="true"
      className="demo-flash pointer-events-none absolute inset-0 z-30 bg-gradient-to-r from-transparent via-white/15 to-transparent"
    />
  );
}

/* ------------------------------- controls ------------------------------- */

function AppSidebar({ active }) {
  return (
    <aside className="hidden w-40 shrink-0 flex-col border-r border-white/[0.06] bg-[#090e1d] p-3 lg:flex">
      <p className="mb-3 px-2 text-[9px] font-bold uppercase tracking-[0.2em] text-slate-600">
        Workspace
      </p>

      {navItems.map(({ label, icon: Icon }, index) => (
        <div
          key={label}
          className={`mb-1 flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[10px] transition-colors duration-300 ${
            index === active
              ? "bg-violet-500/15 font-semibold text-violet-300"
              : "text-slate-500"
          }`}
        >
          <Icon size={13} />
          {label}
        </div>
      ))}

      <div className="mt-auto rounded-xl border border-violet-400/10 bg-violet-500/[0.06] p-3">
        <Sparkles size={15} className="mb-2 text-violet-300" />
        <p className="text-[10px] font-semibold text-white">Find your squad.</p>
        <p className="mt-1 text-[9px] leading-4 text-slate-500">
          Your gaming community starts here.
        </p>
      </div>
    </aside>
  );
}

/* Trailer header: the mark only, cropped from the full lockup. */
function HeaderMark() {
  return (
    <div className="flex h-9 w-[84px] shrink-0 items-center overflow-hidden">
      <img
        src={LOGO_SRC}
        alt=""
        aria-hidden="true"
        draggable="false"
        className="h-9 w-[150px] max-w-none select-none object-cover object-left"
      />
    </div>
  );
}

function WindowHeader() {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0a1020] px-3 py-2.5 sm:px-4">
      <div className="flex items-center gap-3">
        <div className="flex gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-300/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
        </div>

        <div className="hidden rounded-md border border-white/[0.06] bg-white/[0.03] px-3 py-1 text-[9px] text-slate-500 sm:block">
          Campus Gamers Hub
        </div>
      </div>

      <div className="flex items-center gap-3 text-slate-500">
        <Search size={14} />
        <Bell size={14} />
        <Avatar initials="DG" size="h-6 w-6" />
      </div>
    </div>
  );
}

function SceneCopy({ scene }) {
  const Icon = scene.icon;

  return (
    <div className="demo-copy-in">
      <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-400/10 text-violet-300 sm:h-12 sm:w-12">
        <Icon size={22} />
      </div>

      <div className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-violet-300 sm:text-xs">
        <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_12px_#22d3ee]" />
        {scene.eyebrow}
      </div>

      <h2 className="max-w-xl text-3xl font-black leading-[1.02] tracking-tight text-white sm:text-4xl xl:text-6xl">
        {scene.title}{" "}
        <span className="bg-gradient-to-r from-violet-400 via-indigo-300 to-cyan-300 bg-clip-text text-transparent">
          {scene.accent}
        </span>
      </h2>

      <p className="mt-5 max-w-md text-sm leading-7 text-slate-400">
        {scene.description}
      </p>
    </div>
  );
}

function SceneProgress({ step, clock, onSelect }) {
  return (
    <div className="flex gap-1.5">
      {scenes.map((item, index) => {
        const fill =
          index < step
            ? 100
            : index === step
              ? Math.min(100, (clock / SCENE_MS) * 100)
              : 0;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(index)}
            aria-label={`Scene ${index + 1}: ${item.label}`}
            aria-current={index === step ? "step" : undefined}
            className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"
          >
            <span
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
              style={{ width: `${fill}%` }}
            />
          </button>
        );
      })}
    </div>
  );
}

function Transport({
  step,
  lastIndex,
  isPlaying,
  reducedMotion,
  onPrevious,
  onNext,
  onToggle,
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={onPrevious}
        disabled={step === 0}
        className="flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-[11px] font-semibold text-slate-400 transition hover:text-white disabled:opacity-30"
      >
        <ChevronLeft size={15} />
        Previous
      </button>

      <button
        type="button"
        onClick={onToggle}
        disabled={reducedMotion}
        aria-label={isPlaying ? "Pause trailer" : "Play trailer"}
        className="flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-4 text-[11px] font-bold text-white transition hover:border-violet-400/40 hover:bg-violet-500/10 disabled:opacity-40"
      >
        {isPlaying ? <Pause size={14} /> : <Play size={14} fill="currentColor" />}
        {isPlaying ? "Pause" : "Play"}
      </button>

      <button
        type="button"
        onClick={onNext}
        className="flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-[11px] font-semibold text-violet-300 transition hover:text-white"
      >
        {step === lastIndex ? "Replay" : "Next"}
        <ChevronRight size={15} />
      </button>
    </div>
  );
}

/* ---------------------------------- modal ---------------------------------- */

export default function DemoModal({ isOpen, onClose }) {
  const [step, setStep] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [outroShown, setOutroShown] = useState(false);

  const closeRef = useRef(null);

  const lastIndex = scenes.length - 1;
  const scene = scenes[step];
  const SceneView = scene.Component;

  const sceneClock = reducedMotion ? SCENE_MS : elapsed;
  const totalDuration = scenes.length * SCENE_MS;
  const totalElapsed = step * SCENE_MS + sceneClock;

  useEffect(() => {
    if (!isOpen) return;

    const reduce =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    setReducedMotion(reduce);
    setStep(0);
    setElapsed(0);
    setIsPlaying(!reduce);
    setIntroDone(reduce);
    setOutroShown(false);
  }, [isOpen]);

  // Scene clock: runs only after the intro has finished.
  useEffect(() => {
    if (!isOpen || !isPlaying || reducedMotion || !introDone || outroShown) {
      return undefined;
    }

    const id = window.setInterval(() => {
      setElapsed((value) => Math.min(value + TICK_MS, SCENE_MS));
    }, TICK_MS);

    return () => window.clearInterval(id);
  }, [isOpen, isPlaying, reducedMotion, introDone, outroShown, step]);

  // Advance scenes, or show the outro after the last scene.
  useEffect(() => {
    if (!isOpen || !isPlaying || reducedMotion || !introDone) return;
    if (elapsed < SCENE_MS) return;

    if (step >= lastIndex) {
      setIsPlaying(false);
      setOutroShown(true);
      return;
    }

    setStep((value) => value + 1);
    setElapsed(0);
  }, [elapsed, isOpen, isPlaying, reducedMotion, introDone, step, lastIndex]);

  // Lock page scroll and move focus into the trailer while open.
  useEffect(() => {
    if (!isOpen) return undefined;

    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;

      if (previouslyFocused instanceof HTMLElement) {
        previouslyFocused.focus();
      }
    };
  }, [isOpen]);

  // Keyboard controls: Escape closes, Space toggles, arrows move between scenes.
  useEffect(() => {
    if (!isOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key === " ") {
        event.preventDefault();
        setIsPlaying((value) => !value);
        return;
      }

      if (event.key === "ArrowRight") {
        setStep((value) => Math.min(value + 1, lastIndex));
        setElapsed(0);
        setOutroShown(false);
        setIsPlaying(!reducedMotion);
      }

      if (event.key === "ArrowLeft") {
        setStep((value) => Math.max(value - 1, 0));
        setElapsed(0);
        setOutroShown(false);
        setIsPlaying(!reducedMotion);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, lastIndex, reducedMotion]);

  if (!isOpen) return null;

  function goTo(index) {
    setStep(index);
    setElapsed(0);
    setOutroShown(false);
    setIsPlaying(!reducedMotion);
  }

  const previousScene = () => goTo(Math.max(step - 1, 0));
  const nextScene = () => goTo(step >= lastIndex ? 0 : step + 1);
  const togglePlay = () => setIsPlaying((value) => !value);

  const replay = () => {
    setIntroDone(true);
    goTo(0);
  };

  const transport = (
    <Transport
      step={step}
      lastIndex={lastIndex}
      isPlaying={isPlaying}
      reducedMotion={reducedMotion}
      onPrevious={previousScene}
      onNext={nextScene}
      onToggle={togglePlay}
    />
  );

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#03040b]/95 backdrop-blur-2xl sm:p-4 lg:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <DemoFxStyles />

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="demo-drift absolute -left-40 top-0 h-[500px] w-[500px] rounded-full bg-violet-700/15 blur-[150px]" />
        <div
          className="demo-drift absolute -right-40 bottom-0 h-[500px] w-[500px] rounded-full bg-blue-600/10 blur-[150px]"
          style={{ animationDelay: "-5s" }}
        />
        <div className="absolute left-1/2 top-1/2 h-[700px] w-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-violet-400/[0.04]" />
      </div>

      <section
        role="dialog"
        aria-modal="true"
        aria-label="Campus Gamers Hub trailer"
        className="relative flex h-[100dvh] max-h-[100dvh] w-full max-w-[1440px] flex-col overflow-hidden border border-white/[0.12] bg-[#080d1b] shadow-[0_30px_140px_rgba(0,0,0,0.8)] sm:h-auto sm:max-h-[96dvh] sm:rounded-3xl"
      >
        <header className="relative z-40 flex shrink-0 items-center gap-3 border-b border-white/[0.08] bg-[#090e1c]/90 px-4 py-3 sm:px-6">
          <HeaderMark />

          <div className="ml-auto hidden items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 sm:flex">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isPlaying && !reducedMotion
                  ? "demo-blink bg-red-400"
                  : "bg-slate-600"
              }`}
            />
            <span className="font-mono text-[10px] tabular-nums text-slate-300">
              {formatTimecode(totalElapsed)}{" "}
              <span className="text-slate-600">
                / {formatTimecode(totalDuration)}
              </span>
            </span>
          </div>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close trailer"
            className="ml-auto shrink-0 rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-400 transition hover:border-white/20 hover:bg-white/10 hover:text-white sm:ml-0"
          >
            <X size={18} />
          </button>
        </header>

        <div className="relative grid min-h-0 flex-1 grid-cols-1 overflow-y-auto overscroll-contain lg:grid-cols-[0.72fr_1.28fr] lg:overflow-hidden">
          <IntroCard visible={!introDone} onDone={() => setIntroDone(true)} />

          {introDone && outroShown && (
            <OutroCard clock={elapsed} onReplay={replay} onClose={onClose} />
          )}

          <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/[0.07] bg-gradient-to-br from-[#11142d] via-[#0c1328] to-[#080d1b] p-10 lg:flex xl:p-12">
            <div
              aria-hidden="true"
              className="demo-drift pointer-events-none absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-violet-600/15 blur-[100px]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 right-0 h-56 w-56 rounded-full bg-cyan-500/[0.07] blur-[90px]"
            />

            <div className="relative">
              <div className="mb-8 flex items-center gap-2">
                <div className="h-px w-7 bg-violet-400" />
                <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-violet-300">
                  Campus Gamers Hub
                </span>
              </div>

              <SceneCopy key={scene.id} scene={scene} />
            </div>

            <div className="relative mt-8 space-y-5">
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                <span>{scene.label}</span>
                <span className="tabular-nums">
                  {String(step + 1).padStart(2, "0")}{" "}
                  <span className="text-slate-700">/</span>{" "}
                  {String(scenes.length).padStart(2, "0")}
                </span>
              </div>

              <SceneProgress step={step} clock={sceneClock} onSelect={goTo} />

              {transport}
            </div>
          </div>

          <div className="relative flex min-h-0 flex-col overflow-hidden bg-[#080d19] p-3 sm:p-5 lg:justify-center lg:p-8 xl:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(148,163,184,.15)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,.15)_1px,transparent_1px)] [background-size:34px_34px]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[450px] w-[450px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-600/[0.08] blur-[100px]"
            />

            <Letterbox show={introDone && !outroShown} />
            <ScanLine />
            <Grain />
            <CursorGlow />

            <div className="relative mx-auto w-full max-w-3xl">
              <div className="mb-5 rounded-2xl border border-violet-400/15 bg-gradient-to-br from-[#171537] via-[#10172f] to-[#0b1428] p-4 sm:p-5 lg:hidden">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-violet-300">
                    Campus Gamers Hub
                  </span>
                  <span className="text-[9px] font-semibold tabular-nums text-slate-500">
                    {String(step + 1).padStart(2, "0")} /{" "}
                    {String(scenes.length).padStart(2, "0")}
                  </span>
                </div>

                <SceneCopy key={scene.id} scene={scene} />

                <div className="mt-5 space-y-4">
                  <SceneProgress step={step} clock={sceneClock} onSelect={goTo} />
                  {transport}
                </div>
              </div>

              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className="demo-blink h-1.5 w-1.5 rounded-full bg-violet-400" />
                  <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
                    Live interface preview
                  </span>
                </div>
                <span className="text-[9px] text-slate-600">{scene.label}</span>
              </div>

              <div className="relative">
                <SceneTransition triggerKey={`${scene.id}-${step}`} />
                <ImpactRing triggerKey={`${scene.id}-${step}`} />
                <HudFrame
                  timecode={formatTimecode(totalElapsed)}
                  label={scene.label}
                />

                <div
                  key={scene.id}
                  className="demo-screen-in demo-push relative overflow-hidden rounded-xl border border-white/[0.12] bg-[#0b1222] shadow-[0_35px_100px_rgba(0,0,0,0.55),0_0_60px_rgba(124,58,237,0.12)] sm:rounded-2xl"
                >
                  <WindowHeader />

                  <div className="flex">
                    <AppSidebar active={scene.nav} />

                    <div className="relative flex min-h-[380px] min-w-0 flex-1 flex-col overflow-hidden p-3 sm:min-h-[440px] sm:p-5 lg:p-6">
                      <SceneView clock={sceneClock} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between px-1 text-[9px] text-slate-500">
                <span className="flex items-center gap-2">
                  <ShieldCheck size={13} className="text-emerald-400" />
                  Sample interface · illustrative data
                </span>

                <span className="hidden items-center gap-1.5 text-slate-600 sm:flex">
                  <Zap size={12} className="text-violet-400" />
                  Built for student gamers
                </span>
              </div>
            </div>
          </div>
        </div>

        <footer className="relative z-40 flex shrink-0 items-center justify-between gap-3 border-t border-white/[0.08] bg-[#090e1c] px-4 py-3 sm:px-6">
          <p className="hidden text-[9px] tracking-[0.12em] text-slate-600 sm:block">
            FIND YOUR SQUAD. PLAY. COMPETE. CONNECT.
          </p>

          <div className="ml-auto flex items-center gap-2">
            <span className="text-[9px] text-slate-500">
              {reducedMotion
                ? "Manual playback"
                : isPlaying
                  ? "Playing"
                  : "Paused"}
            </span>
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isPlaying && !reducedMotion
                  ? "demo-blink bg-emerald-400"
                  : "bg-slate-600"
              }`}
            />
          </div>
        </footer>
      </section>

      <style>{`
        @keyframes demoScreenIn {
          from { opacity: 0; transform: translateY(24px) scale(0.96); filter: blur(8px); }
          to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
        }

        @keyframes demoPush {
          from { transform: scale(1.04); }
          to { transform: scale(1); }
        }

        @keyframes demoCopyIn {
          from { opacity: 0; transform: translateY(16px); filter: blur(4px); }
          to { opacity: 1; transform: translateY(0); filter: blur(0); }
        }

        @keyframes demoBubbleIn {
          from { opacity: 0; transform: translateY(8px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes demoWave {
          0%, 100% { transform: scaleY(0.45); }
          50% { transform: scaleY(1); }
        }

        @keyframes demoRing {
          0% { transform: scale(1); opacity: 0.7; }
          100% { transform: scale(1.7); opacity: 0; }
        }

        @keyframes demoRipple {
          0% { transform: scale(0.4); opacity: 1; }
          100% { transform: scale(1.8); opacity: 0; }
        }

        @keyframes demoSweep {
          from { transform: translateX(-120%); }
          to { transform: translateX(320%); }
        }

        @keyframes demoFlash {
          from { transform: translateX(-100%); opacity: 0; }
          30% { opacity: 1; }
          to { transform: translateX(100%); opacity: 0; }
        }

        @keyframes demoScan {
          from { top: -20%; }
          to { top: 110%; }
        }

        @keyframes demoGrain {
          0% { transform: translate(0, 0); }
          25% { transform: translate(-2%, 1%); }
          50% { transform: translate(1%, -2%); }
          75% { transform: translate(-1%, 2%); }
          100% { transform: translate(0, 0); }
        }

        @keyframes demoDrift {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(14px, -12px, 0) scale(1.06); }
        }

        @keyframes demoBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.25; }
        }

        @keyframes demoPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(139, 92, 246, 0.35); }
          50% { box-shadow: 0 0 0 10px rgba(139, 92, 246, 0); }
        }

        .demo-screen-in { animation: demoScreenIn 800ms cubic-bezier(.2,.75,.25,1) both; }
        .demo-push { animation: demoPush 7000ms ease-out both; }
        .demo-copy-in { animation: demoCopyIn 700ms cubic-bezier(.2,.75,.25,1) both; }
        .demo-bubble-in { animation: demoBubbleIn 380ms cubic-bezier(.2,.75,.25,1) both; }
        .demo-wave { transform-origin: center; animation: demoWave 1.1s ease-in-out infinite; }
        .demo-ring { animation: demoRing 1.6s ease-out infinite; }
        .demo-ripple { animation: demoRipple 700ms ease-out 1 both; }
        .demo-sweep { animation: demoSweep 1.4s ease-out 1 both; }
        .demo-flash { animation: demoFlash 900ms ease-out 1 both; }
        .demo-scan { animation: demoScan 6s linear infinite; }
        .demo-grain { animation: demoGrain 0.6s steps(4) infinite; }
        .demo-drift { animation: demoDrift 10s ease-in-out infinite; }
        .demo-blink { animation: demoBlink 1.2s ease-in-out infinite; }
        .demo-pulse { animation: demoPulse 1.8s ease-out infinite; }

        @media (prefers-reduced-motion: reduce) {
          .demo-screen-in,
          .demo-push,
          .demo-copy-in,
          .demo-bubble-in,
          .demo-wave,
          .demo-ring,
          .demo-ripple,
          .demo-sweep,
          .demo-flash,
          .demo-scan,
          .demo-grain,
          .demo-drift,
          .demo-blink,
          .demo-pulse {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}