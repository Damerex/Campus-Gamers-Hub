import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Clock3,
  Gamepad2,
  Inbox,
  Send,
  Swords,
  Trophy,
  X,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { Avatar, GlassPanel, SectionHeader } from "../components/ui/Premium";

const TABS = [
  { label: "All", value: "all" },
  { label: "Incoming", value: "incoming" },
  { label: "Outgoing", value: "outgoing" },
];

const STATUS_STYLES = {
  pending: {
    label: "Pending",
    bar: "bg-gradient-to-b from-amber-400 to-orange-500",
    chip: "bg-amber-400/10 text-amber-300 ring-amber-400/20",
  },
  accepted: {
    label: "Accepted",
    bar: "bg-gradient-to-b from-emerald-400 to-teal-500",
    chip: "bg-emerald-400/10 text-emerald-300 ring-emerald-400/20",
  },
  declined: {
    label: "Declined",
    bar: "bg-gradient-to-b from-rose-400 to-red-600",
    chip: "bg-rose-400/10 text-rose-300 ring-rose-400/20",
  },
  cancelled: {
    label: "Cancelled",
    bar: "bg-white/20",
    chip: "bg-white/[0.05] text-slate-400 ring-white/10",
  },
  expired: {
    label: "Expired",
    bar: "bg-white/20",
    chip: "bg-white/[0.05] text-slate-400 ring-white/10",
  },
};

const fallbackStatus = {
  label: "Unknown",
  bar: "bg-white/20",
  chip: "bg-white/[0.05] text-slate-400 ring-white/10",
};

const pad = (number) => String(number).padStart(2, "0");

function Challenges() {
  const [activeTab, setActiveTab] = useState("all");
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [processingId, setProcessingId] = useState(null);

  // Load challenges for the signed-in user
  useEffect(() => {
    async function fetchChallenges() {
      setLoading(true);
      setError("");

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError("Unable to identify your account. Please sign in again.");
        setLoading(false);
        return;
      }

      const { data, error: queryError } = await supabase
        .from("challenges")
        .select(`
          id,
          sender_id,
          receiver_id,
          game_id,
          status,
          message,
          expires_at,
          created_at,
          sender:profiles!challenges_sender_id_fkey (
            id,
            username,
            display_name,
            avatar_url
          ),
          receiver:profiles!challenges_receiver_id_fkey (
            id,
            username,
            display_name,
            avatar_url
          ),
          game:games!challenges_game_id_fkey (
            name
          )
        `)
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order("created_at", { ascending: false });

      if (queryError) {
        console.error("Challenges fetch error:", queryError);
        setError("We could not load your challenges. Please try again.");
        setLoading(false);
        return;
      }

      const formatted = (data || []).map((challenge) => {
        const isIncoming = challenge.receiver_id === user.id;
        const opponent = isIncoming ? challenge.sender : challenge.receiver;

        return {
          ...challenge,
          type: isIncoming ? "incoming" : "outgoing",
          opponentName:
            opponent?.display_name || opponent?.username || "Unknown player",
          opponentUsername: opponent?.username || "",
          opponentAvatar: opponent?.avatar_url || null,
          game: challenge.game?.name || "Unknown game",
          date: new Date(challenge.created_at).toLocaleDateString(undefined, {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
        };
      });

      setChallenges(formatted);
      setLoading(false);
    }

    fetchChallenges();
  }, []);

  async function handleResponse(challengeId, response) {
    setProcessingId(challengeId);
    setActionError("");

    const { data, error: responseError } = await supabase.rpc(
      "respond_to_challenge",
      {
        p_challenge_id: challengeId,
        p_response: response,
      },
    );

    if (responseError) {
      console.error("Challenge response error:", responseError);
      setActionError(responseError.message || "Unable to update challenge.");
      setProcessingId(null);
      return;
    }

    setChallenges((current) =>
      current.map((challenge) =>
        challenge.id === challengeId
          ? { ...challenge, status: data.status }
          : challenge,
      ),
    );

    setProcessingId(null);
  }

  async function handleCancel(challengeId) {
    setProcessingId(challengeId);
    setActionError("");

    const { data, error: cancelError } = await supabase.rpc("cancel_challenge", {
      p_challenge_id: challengeId,
    });

    if (cancelError) {
      console.error("Challenge cancellation error:", cancelError);
      setActionError(cancelError.message || "Unable to cancel challenge.");
      setProcessingId(null);
      return;
    }

    setChallenges((current) =>
      current.map((challenge) =>
        challenge.id === challengeId
          ? { ...challenge, status: data.status }
          : challenge,
      ),
    );

    setProcessingId(null);
  }

  const counts = useMemo(
    () => ({
      all: challenges.length,
      incoming: challenges.filter((c) => c.type === "incoming").length,
      outgoing: challenges.filter((c) => c.type === "outgoing").length,
    }),
    [challenges],
  );

  const pendingIncoming = challenges.filter(
    (c) => c.type === "incoming" && c.status === "pending",
  ).length;

  const accepted = challenges.filter((c) => c.status === "accepted").length;

  const filtered = useMemo(() => {
    if (activeTab === "all") return challenges;

    return challenges.filter((c) => c.type === activeTab);
  }, [challenges, activeTab]);

  const stats = [
    {
      icon: Swords,
      label: "Total challenges",
      value: challenges.length,
      tone: "text-violet-300 bg-violet-500/15 ring-violet-400/20",
    },
    {
      icon: Inbox,
      label: "Awaiting your reply",
      value: pendingIncoming,
      tone: "text-amber-300 bg-amber-500/15 ring-amber-400/20",
    },
    {
      icon: Trophy,
      label: "Accepted",
      value: accepted,
      tone: "text-emerald-300 bg-emerald-500/15 ring-emerald-400/20",
    },
  ];

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-8">
      {/* Heading */}
      <section className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 -top-10 h-56 w-56 rounded-full bg-violet-600/20 blur-[90px]"
        />

        <div className="relative">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-violet-300">
            Competition
          </p>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
            Challenges
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
            Respond to match requests and track the challenges you have sent.
          </p>
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {stats.map(({ icon: Icon, label, value, tone }) => (
          <GlassPanel key={label} className="flex items-center gap-4 p-5">
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ring-1 ${tone}`}
            >
              <Icon size={20} aria-hidden="true" />
            </span>

            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                {label}
              </p>
              <p className="mt-1 text-2xl font-black tabular-nums text-white">
                {pad(value)}
              </p>
            </div>
          </GlassPanel>
        ))}
      </div>

      {/* Segmented tabs with counts */}
      <div className="-mx-1 overflow-x-auto px-1">
        <div
          role="tablist"
          aria-label="Filter challenges"
          className="inline-flex min-w-full gap-1 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-1.5 sm:min-w-0"
        >
          {TABS.map((tab) => {
            const selected = activeTab === tab.value;

            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.value)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition sm:flex-none ${
                  selected
                    ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-900/40"
                    : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                {tab.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                    selected ? "bg-white/20 text-white" : "bg-white/[0.06] text-slate-400"
                  }`}
                >
                  {counts[tab.value]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-300"
        >
          {actionError}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <GlassPanel key={index} className="flex items-center gap-4 p-5">
              <div className="h-12 w-12 animate-pulse rounded-full bg-white/[0.08]" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-1/3 animate-pulse rounded bg-white/[0.08]" />
                <div className="h-3 w-1/4 animate-pulse rounded bg-white/[0.05]" />
              </div>
            </GlassPanel>
          ))}
        </div>
      ) : error ? (
        <GlassPanel className="p-8 text-center">
          <p className="text-sm text-red-300">{error}</p>
        </GlassPanel>
      ) : filtered.length === 0 ? (
        <GlassPanel className="p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
            <Swords size={22} aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold text-white">
            No challenges here yet
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-slate-400">
            Find a player on Discover and send a challenge to start competing.
          </p>
        </GlassPanel>
      ) : (
        <div className="space-y-4">
          {filtered.map((challenge) => {
            const status = STATUS_STYLES[challenge.status] || fallbackStatus;
            const isProcessing = processingId === challenge.id;
            const isIncomingPending =
              challenge.type === "incoming" && challenge.status === "pending";
            const isOutgoingPending =
              challenge.type === "outgoing" && challenge.status === "pending";

            return (
              <GlassPanel
                key={challenge.id}
                className={`p-5 transition duration-300 ${
                  isIncomingPending
                    ? "border-amber-400/25 shadow-amber-950/30"
                    : ""
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 w-1 ${status.bar}`}
                />

                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  {/* Opponent */}
                  <div className="flex min-w-0 items-center gap-4">
                    <Avatar
                      src={challenge.opponentAvatar}
                      name={challenge.opponentName}
                      size="h-14 w-14"
                    />

                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-white">
                        {challenge.opponentName}
                      </p>

                      {challenge.opponentUsername && (
                        <p className="truncate text-xs text-violet-300/80">
                          @{challenge.opponentUsername}
                        </p>
                      )}

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-slate-300 ring-1 ring-white/10">
                          {challenge.type === "incoming" ? (
                            <Inbox size={12} aria-hidden="true" />
                          ) : (
                            <Send size={12} aria-hidden="true" />
                          )}
                          {challenge.type === "incoming" ? "Incoming" : "Outgoing"}
                        </span>

                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${status.chip}`}
                        >
                          {status.label}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Game and date */}
                  <div className="flex flex-wrap items-center gap-3 text-sm text-slate-400 lg:flex-col lg:items-end">
                    <span className="inline-flex items-center gap-2 rounded-lg bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-200 ring-1 ring-violet-400/15">
                      <Gamepad2 size={14} aria-hidden="true" />
                      {challenge.game}
                    </span>

                    <span className="inline-flex items-center gap-1.5 text-xs">
                      <Clock3 size={13} aria-hidden="true" />
                      {challenge.date}
                    </span>
                  </div>
                </div>

                {challenge.message && (
                  <p className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 text-sm leading-6 text-slate-300">
                    “{challenge.message}”
                  </p>
                )}

                {/* Actions */}
                {(isIncomingPending || isOutgoingPending) && (
                  <div className="mt-5 flex flex-col gap-2.5 border-t border-white/[0.06] pt-5 sm:flex-row sm:justify-end">
                    {isIncomingPending && (
                      <>
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => handleResponse(challenge.id, "accepted")}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-900/30 transition hover:brightness-110 disabled:opacity-50"
                        >
                          <Check size={16} aria-hidden="true" />
                          {isProcessing ? "Accepting..." : "Accept"}
                        </button>

                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => handleResponse(challenge.id, "declined")}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.08] disabled:opacity-50"
                        >
                          <X size={16} aria-hidden="true" />
                          Decline
                        </button>
                      </>
                    )}

                    {isOutgoingPending && (
                      <>
                        <p className="self-center text-xs text-slate-500 sm:mr-auto">
                          Waiting for {challenge.opponentName} to respond
                        </p>

                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => handleCancel(challenge.id)}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-red-400/30 hover:bg-red-500/10 hover:text-red-200 disabled:opacity-50"
                        >
                          {isProcessing ? "Cancelling..." : "Cancel challenge"}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </GlassPanel>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Challenges;