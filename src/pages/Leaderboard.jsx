import { useEffect, useState } from "react";
import { Crown, Medal, Trophy, Swords } from "lucide-react";

import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import {
  GlassPanel,
  SectionHeader,
  ZoomableAvatar,
} from "../components/ui/Premium";

const PAGE_SIZE = 20;

const podiumStyles = {
  1: { ring: "ring-amber-300/40", text: "text-amber-300", icon: Crown },
  2: { ring: "ring-slate-300/30", text: "text-slate-300", icon: Medal },
  3: { ring: "ring-orange-400/30", text: "text-orange-300", icon: Medal },
};

const pad = (number) => String(number).padStart(2, "0");

function nameOf(player) {
  return player.display_name || player.username || "Player";
}

function winRate(player) {
  if (!player.matches_played) return 0;

  return Math.round((player.wins / player.matches_played) * 100);
}

function Podium({ player, currentUserId }) {
  const style = podiumStyles[player.position];
  const Icon = style.icon;
  const isMe = player.player_id === currentUserId;

  return (
    <GlassPanel
      className={`flex flex-col items-center p-6 text-center ring-1 ${style.ring} ${
        player.position === 1 ? "sm:-mt-4" : ""
      } ${isMe ? "ring-2 ring-violet-400/50" : ""}`}
    >
      <div className={`mb-3 flex items-center gap-2 text-sm font-bold ${style.text}`}>
        <Icon size={18} aria-hidden="true" />
        #{player.position}
      </div>

      <ZoomableAvatar src={player.avatar_url} name={nameOf(player)} size="h-20 w-20" />

      <p className="mt-4 max-w-full truncate text-base font-bold text-white">
        {nameOf(player)}
      </p>
      <p className="truncate text-xs text-violet-300/80">@{player.username}</p>

      <div className="mt-5 grid w-full grid-cols-3 gap-2 border-t border-white/[0.06] pt-4">
        <div>
          <p className="text-lg font-black tabular-nums text-white">{player.wins}</p>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Wins</p>
        </div>
        <div>
          <p className="text-lg font-black tabular-nums text-white">{player.losses}</p>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Losses</p>
        </div>
        <div>
          <p className="text-lg font-black tabular-nums text-white">{winRate(player)}%</p>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Win rate</p>
        </div>
      </div>
    </GlassPanel>
  );
}

function Row({ player, currentUserId }) {
  const isMe = player.player_id === currentUserId;

  return (
    <GlassPanel
      className={`flex items-center gap-4 p-4 ${
        isMe ? "ring-1 ring-violet-400/50" : ""
      }`}
    >
      <span className="w-10 shrink-0 text-center text-sm font-black tabular-nums text-slate-400">
        {pad(player.position)}
      </span>

      <ZoomableAvatar src={player.avatar_url} name={nameOf(player)} size="h-11 w-11" />

      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-white">
          {nameOf(player)}
          {isMe && (
            <span className="ml-2 rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-200">
              You
            </span>
          )}
        </p>
        <p className="truncate text-xs text-slate-500">@{player.username}</p>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-sm font-bold tabular-nums text-white">
          {player.wins}W <span className="text-slate-500">·</span>{" "}
          <span className="text-slate-400">{player.losses}L</span>
        </p>
        <p className="text-xs tabular-nums text-slate-500">
          {winRate(player)}% win rate
        </p>
      </div>
    </GlassPanel>
  );
}

function LoadingRows() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, index) => (
        <GlassPanel key={index} className="flex items-center gap-4 p-4">
          <div className="h-4 w-8 animate-pulse rounded bg-white/[0.08]" />
          <div className="h-11 w-11 animate-pulse rounded-full bg-white/[0.08]" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 animate-pulse rounded bg-white/[0.08]" />
            <div className="h-3 w-1/4 animate-pulse rounded bg-white/[0.05]" />
          </div>
        </GlassPanel>
      ))}
    </div>
  );
}

export default function Leaderboard() {
  const { user } = useAuth();

  const [page, setPage] = useState(1);
  const [players, setPlayers] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Load one page of the ranking
  useEffect(() => {
    let active = true;

    async function loadLeaderboard() {
      setLoading(true);
      setError("");

      const { data, error: rpcError } = await supabase.rpc("get_leaderboard", {
        p_limit: PAGE_SIZE,
        p_offset: (page - 1) * PAGE_SIZE,
      });

      if (!active) return;

      if (rpcError) {
        console.error("Leaderboard error:", rpcError);
        setError("Unable to load the leaderboard. Please try again.");
        setPlayers([]);
        setTotalCount(0);
      } else {
        setPlayers(data?.players || []);
        setTotalCount(Number(data?.total_count || 0));
      }

      setLoading(false);
    }

    loadLeaderboard();

    return () => {
      active = false;
    };
  }, [page, refreshKey]);

  // Refresh the ranking when any match changes, such as a result being confirmed
  useEffect(() => {
    const channel = supabase
      .channel("leaderboard-matches")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "matches" },
        () => setRefreshKey((key) => key + 1),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const showPodium = page === 1 && players.length >= 3;
  const podium = showPodium ? players.slice(0, 3) : [];
  const rows = showPodium ? players.slice(3) : players;

  return (
    <div className="min-w-0 space-y-8">
      {/* Heading */}
      <section className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-10 h-56 w-56 rounded-full bg-amber-500/15 blur-[90px]"
        />

        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-300">
              Rankings
            </p>
            <h1 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
              Leaderboard
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
              Ranked by confirmed match results. Wins first, then fewer losses.
            </p>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-300">
            <Trophy size={14} className="text-amber-300" aria-hidden="true" />
            {loading ? "Updating..." : `${totalCount} ranked players`}
          </span>
        </div>
      </section>

      {loading && players.length === 0 ? (
        <LoadingRows />
      ) : error ? (
        <GlassPanel className="p-8 text-center">
          <p className="text-sm text-red-300">{error}</p>
          <button
            type="button"
            onClick={() => setRefreshKey((key) => key + 1)}
            className="mt-4 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/[0.1]"
          >
            Try again
          </button>
        </GlassPanel>
      ) : players.length === 0 ? (
        <GlassPanel className="p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300">
            <Swords size={22} aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold text-white">No ranked players yet</h2>
          <p className="mt-2 text-sm text-slate-400">
            Players appear here once a match result is confirmed by both sides.
          </p>
        </GlassPanel>
      ) : (
        <>
          {showPodium && (
            <div className="grid gap-4 sm:grid-cols-3">
              {/* Show 2nd, 1st, 3rd on larger screens */}
              {[podium[1], podium[0], podium[2]].map((player) => (
                <Podium key={player.player_id} player={player} currentUserId={user?.id} />
              ))}
            </div>
          )}

          {rows.length > 0 && (
            <section>
              <SectionHeader title="Standings" description="All ranked players." />
              <div className="space-y-3">
                {rows.map((player) => (
                  <Row key={player.player_id} player={player} currentUserId={user?.id} />
                ))}
              </div>
            </section>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] pt-6">
              <button
                type="button"
                disabled={page === 1 || loading}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.08] disabled:opacity-40"
              >
                Previous
              </button>

              <span className="rounded-full bg-white/[0.05] px-3 py-1.5 text-xs font-semibold tabular-nums text-slate-300">
                {page} / {totalPages}
              </span>

              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.08] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}