import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Clock3,
  Gamepad2,
  ShieldAlert,
  Swords,
  Trophy,
  X,
} from "lucide-react";

import { useMatches } from "../context/MatchContext";
import { Avatar, GlassPanel } from "../components/ui/Premium";

const STATUS = {
  awaiting_result: {
    label: "Submit score",
    bar: "bg-gradient-to-b from-amber-400 to-orange-500",
    chip: "bg-amber-400/10 text-amber-300 ring-amber-400/20",
  },
  awaiting_confirmation: {
    label: "Review result",
    bar: "bg-gradient-to-b from-cyan-400 to-blue-500",
    chip: "bg-cyan-400/10 text-cyan-300 ring-cyan-400/20",
  },
  confirmed: {
    label: "Confirmed",
    bar: "bg-gradient-to-b from-emerald-400 to-teal-500",
    chip: "bg-emerald-400/10 text-emerald-300 ring-emerald-400/20",
  },
  disputed: {
    label: "Disputed",
    bar: "bg-gradient-to-b from-rose-400 to-red-600",
    chip: "bg-rose-400/10 text-rose-300 ring-rose-400/20",
  },
};

const fallbackStatus = {
  label: "Unknown",
  bar: "bg-white/20",
  chip: "bg-white/[0.05] text-slate-400 ring-white/10",
};

const pad = (number) => String(number).padStart(2, "0");

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#080f20]/80 px-4 py-3 text-center text-2xl font-black tabular-nums text-white placeholder:text-slate-700 outline-none transition focus:border-violet-500/70 focus:ring-4 focus:ring-violet-500/15";

function ScoreInput({ label, value, onChange, placeholder }) {
  return (
    <label className="block">
      <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
        {label}
      </span>

      <input
        type="number"
        inputMode="numeric"
        min="0"
        step="1"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={inputClass}
      />
    </label>
  );
}

function Scoreboard({ you, opponent, tone = "text-white" }) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl border border-white/[0.06] bg-black/20 px-4 py-5 sm:px-6">
      <div className="text-center">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          You
        </p>
        <p className={`mt-1 text-4xl font-black tabular-nums ${tone}`}>
          {you ?? "–"}
        </p>
      </div>

      <span className="text-xs font-bold text-slate-600">VS</span>

      <div className="text-center">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Opponent
        </p>
        <p className={`mt-1 text-4xl font-black tabular-nums ${tone}`}>
          {opponent ?? "–"}
        </p>
      </div>
    </div>
  );
}

export default function MatchResults() {
  const {
    matches,
    loading,
    error,
    submitResult,
    confirmResult,
    disputeResult,
  } = useMatches();

  const [scores, setScores] = useState({});
  const [disputeReasons, setDisputeReasons] = useState({});
  const [messages, setMessages] = useState({});
  const [processing, setProcessing] = useState({});
  const [openDispute, setOpenDispute] = useState(null);

  const summary = useMemo(
    () => ({
      total: matches.length,
      action: matches.filter(
        (m) => m.status === "awaiting_result" || m.canRespond,
      ).length,
      confirmed: matches.filter((m) => m.status === "confirmed").length,
    }),
    [matches],
  );

  function setScore(matchId, field, value) {
    setScores((current) => ({
      ...current,
      [matchId]: { ...current[matchId], [field]: value },
    }));
  }

  function setMessage(matchId, text, tone = "info") {
    setMessages((current) => ({
      ...current,
      [matchId]: { text, tone },
    }));
  }

  async function runAction(matchId, action) {
    if (processing[matchId]) return;

    setProcessing((current) => ({ ...current, [matchId]: true }));
    setMessage(matchId, "", "info");

    try {
      const result = await action();

      if (result && result.success === false) {
        setMessage(matchId, result.message || "Action could not be completed.", "error");
        return;
      }

      setMessage(matchId, result?.message || "Done.", "success");

      setScores((current) => {
        const updated = { ...current };
        delete updated[matchId];
        return updated;
      });

      setOpenDispute(null);
    } catch (err) {
      setMessage(matchId, err.message || "Something went wrong. Please try again.", "error");
    } finally {
      setProcessing((current) => ({ ...current, [matchId]: false }));
    }
  }

  function handleSubmit(matchId) {
    const playerScore = scores[matchId]?.playerScore ?? "";
    const opponentScore = scores[matchId]?.opponentScore ?? "";

    const valid =
      playerScore !== "" &&
      opponentScore !== "" &&
      Number.isInteger(Number(playerScore)) &&
      Number.isInteger(Number(opponentScore)) &&
      Number(playerScore) >= 0 &&
      Number(opponentScore) >= 0;

    if (!valid) {
      setMessage(matchId, "Enter whole-number scores of 0 or more for both players.", "error");
      return;
    }

    runAction(matchId, () => submitResult(matchId, playerScore, opponentScore));
  }

  function handleDispute(matchId) {
    const reason = disputeReasons[matchId]?.trim() || "";

    if (!reason) {
      setMessage(matchId, "Please describe what is wrong with the submitted result.", "error");
      return;
    }

    runAction(matchId, () => disputeResult(matchId, reason));
  }

  const banner = (matchId) => {
    const message = messages[matchId];
    if (!message?.text) return null;

    const tones = {
      error: "border-red-400/20 bg-red-500/10 text-red-300",
      success: "border-emerald-400/20 bg-emerald-500/10 text-emerald-300",
      info: "border-white/10 bg-white/[0.04] text-slate-300",
    };

    return (
      <div
        role={message.tone === "error" ? "alert" : "status"}
        className={`mt-4 rounded-xl border px-4 py-3 text-sm ${tones[message.tone]}`}
      >
        {message.text}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <Header />
        <GlassPanel className="p-8 text-center text-sm text-slate-400">
          Loading match results...
        </GlassPanel>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-8">
      <Header />

      {/* Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <SummaryTile icon={Swords} label="Total matches" value={summary.total} tone="text-violet-300 bg-violet-500/15 ring-violet-400/20" />
        <SummaryTile icon={AlertTriangle} label="Needs your action" value={summary.action} tone="text-amber-300 bg-amber-500/15 ring-amber-400/20" />
        <SummaryTile icon={Trophy} label="Confirmed" value={summary.confirmed} tone="text-emerald-300 bg-emerald-500/15 ring-emerald-400/20" />
      </div>

      {error && (
        <GlassPanel className="p-4">
          <p className="text-sm text-red-300">Could not load match results: {error}</p>
        </GlassPanel>
      )}

      {matches.length === 0 ? (
        <GlassPanel className="p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
            <Swords size={22} aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold text-white">No matches yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-slate-400">
            Accept a challenge to create your first match.
          </p>
        </GlassPanel>
      ) : (
        <div className="space-y-5">
          {matches.map((match) => {
            const status = STATUS[match.status] || fallbackStatus;
            const isBusy = !!processing[match.id];
            const needsAction =
              match.status === "awaiting_result" || match.canRespond;

            return (
              <GlassPanel
                key={match.id}
                className={`p-5 sm:p-6 ${needsAction ? "border-amber-400/25" : ""}`}
              >
                <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${status.bar}`} />

                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-4">
                    <Avatar src={match.avatar} name={match.opponent} size="h-14 w-14" />

                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-white">
                        vs. {match.opponent}
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-violet-200/80">
                        <Gamepad2 size={13} aria-hidden="true" />
                        {match.game}
                      </p>
                    </div>
                  </div>

                  <span className={`rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider ring-1 ${status.chip}`}>
                    {status.label}
                  </span>
                </div>

                {/* Awaiting score submission */}
                {match.status === "awaiting_result" && (
                  <div className="mt-6 border-t border-white/[0.06] pt-6">
                    <p className="text-sm font-semibold text-white">Submit the final score</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Both players must submit the same result to confirm it.
                    </p>

                    <div className="mt-5 grid grid-cols-2 gap-4">
                      <ScoreInput
                        label="Your score"
                        value={scores[match.id]?.playerScore ?? ""}
                        placeholder="0"
                        onChange={(event) => setScore(match.id, "playerScore", event.target.value)}
                      />
                      <ScoreInput
                        label="Opponent score"
                        value={scores[match.id]?.opponentScore ?? ""}
                        placeholder="0"
                        onChange={(event) => setScore(match.id, "opponentScore", event.target.value)}
                      />
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleSubmit(match.id)}
                      className="mt-5 w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3 text-sm font-bold text-white shadow-lg shadow-violet-900/30 transition hover:brightness-110 disabled:opacity-50 sm:w-auto sm:px-8"
                    >
                      {isBusy ? "Submitting..." : "Submit result"}
                    </button>
                  </div>
                )}

                {/* Awaiting confirmation */}
                {match.status === "awaiting_confirmation" && (
                  <div className="mt-6 border-t border-white/[0.06] pt-6">
                    <Scoreboard you={match.playerScore} opponent={match.opponentScore} />

                    {match.canRespond ? (
                      <>
                        <p className="mt-5 text-sm text-amber-200">
                          {match.opponent} submitted this result. Confirm it if it is correct.
                        </p>

                        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => runAction(match.id, () => confirmResult(match.id))}
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50"
                          >
                            <Check size={16} aria-hidden="true" />
                            Confirm result
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setOpenDispute(openDispute === match.id ? null : match.id)}
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-red-400/30 hover:bg-red-500/10 hover:text-red-200 disabled:opacity-50"
                          >
                            <X size={16} aria-hidden="true" />
                            Dispute result
                          </button>
                        </div>

                        {openDispute === match.id && (
                          <div className="mt-4 rounded-xl border border-red-400/15 bg-red-500/[0.04] p-4">
                            <label className="block">
                              <span className="mb-2 block text-xs font-semibold text-slate-300">
                                What is wrong with this result?
                              </span>
                              <textarea
                                rows={3}
                                maxLength={300}
                                value={disputeReasons[match.id] || ""}
                                onChange={(event) =>
                                  setDisputeReasons((current) => ({
                                    ...current,
                                    [match.id]: event.target.value,
                                  }))
                                }
                                placeholder="For example: the score we played was 2-1, not 1-2."
                                className="w-full rounded-lg border border-white/10 bg-[#080f20]/80 px-3 py-2.5 text-sm text-white placeholder:text-slate-600 outline-none focus:border-red-400/50"
                              />
                            </label>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDispute(match.id)}
                              className="mt-3 rounded-lg bg-red-600/90 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-50"
                            >
                              Send to admin review
                            </button>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="mt-5 inline-flex items-center gap-2 text-sm text-slate-400">
                        <Clock3 size={15} aria-hidden="true" />
                        Waiting for {match.opponent} to review this result.
                      </p>
                    )}
                  </div>
                )}

                {/* Confirmed */}
                {match.status === "confirmed" && (
                  <div className="mt-6 border-t border-white/[0.06] pt-6">
                    <Scoreboard
                      you={match.playerScore}
                      opponent={match.opponentScore}
                      tone="text-emerald-300"
                    />
                    <p className="mt-4 inline-flex items-center gap-2 text-sm text-emerald-300">
                      <ShieldAlert size={15} aria-hidden="true" />
                      Both players confirmed this result.
                    </p>
                  </div>
                )}

                {/* Disputed */}
                {match.status === "disputed" && (
                  <div className="mt-6 border-t border-white/[0.06] pt-6">
                    <Scoreboard
                      you={match.playerScore}
                      opponent={match.opponentScore}
                      tone="text-rose-300"
                    />
                    <p className="mt-4 text-sm text-rose-200">
                      This result is with an administrator for review. You will be notified when it is resolved.
                    </p>
                  </div>
                )}

                {banner(match.id)}
              </GlassPanel>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Header() {
  return (
    <section className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-10 h-56 w-56 rounded-full bg-cyan-500/15 blur-[90px]"
      />

      <div className="relative">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-cyan-300">
          Results
        </p>
        <h1 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
          Match results
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
          Submit scores, confirm your opponent's result, or raise a dispute for review.
        </p>
      </div>
    </section>
  );
}

function SummaryTile({ icon: Icon, label, value, tone }) {
  return (
    <GlassPanel className="flex items-center gap-4 p-5">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ring-1 ${tone}`}>
        <Icon size={20} aria-hidden="true" />
      </span>

      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
          {label}
        </p>
        <p className="mt-1 text-2xl font-black tabular-nums text-white">{pad(value)}</p>
      </div>
    </GlassPanel>
  );
}