import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Search,
  Users,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { GlassPanel, ZoomableAvatar } from "../components/ui/Premium";

const PLAYERS_PER_PAGE = 12;
const ALL_INSTITUTIONS = "All Institutions";
const ALL_GAMES = "All Games";

const selectClass =
  "w-full rounded-xl border border-white/10 bg-[#080f20]/80 px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500/70 focus:ring-4 focus:ring-violet-500/15";

function DiscoverPlayers() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [selectedInstitution, setSelectedInstitution] =
    useState(ALL_INSTITUTIONS);
  const [selectedGame, setSelectedGame] = useState(ALL_GAMES);

  const [institutions, setInstitutions] = useState([]);
  const [games, setGames] = useState([]);

  const [players, setPlayers] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Institution and game filter options
  useEffect(() => {
    let active = true;

    async function fetchFilterOptions() {
      const [institutionResult, gameResult] = await Promise.all([
        supabase
          .from("institutions")
          .select("name")
          .eq("is_active", true)
          .order("name"),

        supabase
          .from("games")
          .select("name")
          .eq("is_active", true)
          .order("name"),
      ]);

      if (!active) return;

      if (institutionResult.error || gameResult.error) {
        console.error(
          "Error loading filter options:",
          institutionResult.error || gameResult.error,
        );

        setError("Some filter options could not be loaded.");
        return;
      }

      setInstitutions(institutionResult.data || []);
      setGames(gameResult.data || []);
    }

    fetchFilterOptions();

    return () => {
      active = false;
    };
  }, []);

  // Players
  useEffect(() => {
    let active = true;

    async function fetchPlayers() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase.rpc("discover_players", {
        p_search: search.trim() || null,
        p_institution:
          selectedInstitution === ALL_INSTITUTIONS ? null : selectedInstitution,
        p_game: selectedGame === ALL_GAMES ? null : selectedGame,
        p_page: currentPage,
        p_page_size: PLAYERS_PER_PAGE,
      });

      if (!active) return;

      if (error) {
        console.error("Error fetching players:", error);

        setError("Unable to load players. Please try again.");
        setPlayers([]);
        setTotalCount(0);
      } else {
        setPlayers(data?.players || []);
        setTotalCount(Number(data?.total_count || 0));
      }

      setLoading(false);
    }

    fetchPlayers();

    return () => {
      active = false;
    };
  }, [search, selectedInstitution, selectedGame, currentPage]);

  const totalPages = Math.ceil(totalCount / PLAYERS_PER_PAGE);
  const startIndex = (currentPage - 1) * PLAYERS_PER_PAGE;

  function handleSearchChange(event) {
    setSearch(event.target.value);
    setCurrentPage(1);
  }

  function handleInstitutionChange(event) {
    setSelectedInstitution(event.target.value);
    setCurrentPage(1);
  }

  function handleGameChange(event) {
    setSelectedGame(event.target.value);
    setCurrentPage(1);
  }

  function handleClearFilters() {
    setSearch("");
    setSelectedInstitution(ALL_INSTITUTIONS);
    setSelectedGame(ALL_GAMES);
    setCurrentPage(1);
  }

  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      {/* Heading */}
      <section className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 -top-10 h-56 w-56 rounded-full bg-violet-600/20 blur-[90px]"
        />

        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-violet-300">
              Community
            </p>

            <h1 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
              Discover players
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
              Find gamers, connect across institutions and discover your next
              opponent.
            </p>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-300">
            <Users size={14} className="text-violet-300" aria-hidden="true" />
            {loading ? "Searching..." : `${totalCount} players`}
          </span>
        </div>
      </section>

      {/* Filters */}
      <GlassPanel className="p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_1fr_auto] md:items-end">
          <label className="block">
            <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Search
            </span>

            <div className="relative">
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
              />

              <input
                type="search"
                value={search}
                onChange={handleSearchChange}
                placeholder="Name or username"
                className="w-full rounded-xl border border-white/10 bg-[#080f20]/80 py-3 pl-11 pr-4 text-sm text-white placeholder:text-slate-600 outline-none transition focus:border-violet-500/70 focus:ring-4 focus:ring-violet-500/15"
              />
            </div>
          </label>

          <label className="block">
            <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Institution
            </span>

            <select
              value={selectedInstitution}
              onChange={handleInstitutionChange}
              className={selectClass}
            >
              <option value={ALL_INSTITUTIONS}>{ALL_INSTITUTIONS}</option>

              {institutions.map((institution) => (
                <option key={institution.name} value={institution.name}>
                  {institution.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Game
            </span>

            <select
              value={selectedGame}
              onChange={handleGameChange}
              className={selectClass}
            >
              <option value={ALL_GAMES}>{ALL_GAMES}</option>

              {games.map((game) => (
                <option key={game.name} value={game.name}>
                  {game.name}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={handleClearFilters}
            className="rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
          >
            Clear
          </button>
        </div>
      </GlassPanel>

      {/* Results */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <GlassPanel key={index} className="p-5">
              <div className="-mx-5 -mt-5 h-20 bg-white/[0.04]" />
              <div className="-mt-8 h-16 w-16 animate-pulse rounded-full bg-white/[0.08] ring-4 ring-[#0b1224]" />
              <div className="mt-4 h-4 w-2/3 animate-pulse rounded bg-white/[0.08]" />
              <div className="mt-2 h-3 w-1/3 animate-pulse rounded bg-white/[0.05]" />
              <div className="mt-5 h-3 w-full animate-pulse rounded bg-white/[0.05]" />
            </GlassPanel>
          ))}
        </div>
      ) : error ? (
        <GlassPanel className="p-8 text-center">
          <p className="text-sm text-red-300">{error}</p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/[0.1]"
          >
            Try again
          </button>
        </GlassPanel>
      ) : players.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {players.map((player) => {
              const playerName =
                player.display_name || player.username || "Player";
              const playerGames = player.player_games || [];
              const shownGames = playerGames.slice(0, 3);
              const extraGames = playerGames.length - shownGames.length;

              return (
                <GlassPanel
                  key={player.id}
                  className="group flex flex-col p-5 transition duration-300 motion-safe:hover:-translate-y-1 hover:border-violet-400/30 hover:shadow-violet-950/40"
                >
                  <div className="-mx-5 -mt-5 h-20 bg-gradient-to-br from-violet-600/35 via-indigo-600/20 to-cyan-500/25" />

                  <div className="-mt-8">
                    <ZoomableAvatar
                      src={player.avatar_url}
                      name={playerName}
                      size="h-16 w-16"
                    />
                  </div>

                  <div className="mt-3 min-w-0">
                    <h3 className="truncate text-base font-bold text-white">
                      {playerName}
                    </h3>
                    <p className="truncate text-xs text-violet-300/80">
                      @{player.username}
                    </p>
                  </div>

                  <p className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                    <GraduationCap
                      size={14}
                      aria-hidden="true"
                      className="shrink-0 text-slate-500"
                    />
                    <span className="truncate">
                      {player.institution?.name || "Institution not specified"}
                    </span>
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {shownGames.map((item, index) => (
                      <span
                        key={`${player.id}-${item.game?.name || index}`}
                        className="rounded-full bg-violet-400/10 px-2.5 py-1 text-[11px] font-medium text-violet-200 ring-1 ring-violet-400/15"
                      >
                        {item.game?.name || "Unknown game"}
                      </span>
                    ))}

                    {extraGames > 0 && (
                      <span className="rounded-full bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-slate-300 ring-1 ring-white/10">
                        +{extraGames}
                      </span>
                    )}

                    {playerGames.length === 0 && (
                      <span className="text-xs text-slate-500">
                        No games added yet
                      </span>
                    )}
                  </div>

                  <p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-400">
                    {player.bio || "No bio available."}
                  </p>

                  <button
                    type="button"
                    onClick={() => navigate(`/players/${player.id}`)}
                    className="mt-5 w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-sm font-semibold text-white transition group-hover:border-violet-400/30 hover:bg-violet-500/15"
                  >
                    View profile
                  </button>
                </GlassPanel>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex flex-col gap-4 border-t border-white/[0.06] pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-center text-xs text-slate-500 sm:text-left sm:text-sm">
                Showing {startIndex + 1}–
                {Math.min(startIndex + players.length, totalCount)} of{" "}
                {totalCount} players
              </p>

              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((page) => page - 1)}
                  className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.08] disabled:opacity-40"
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                  Previous
                </button>

                <span className="min-w-[4.5rem] rounded-full bg-white/[0.05] px-3 py-1.5 text-center text-xs font-semibold tabular-nums text-slate-300">
                  {currentPage} / {totalPages}
                </span>

                <button
                  type="button"
                  aria-label="Next page"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((page) => page + 1)}
                  className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.08] disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <GlassPanel className="p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
            <Search size={22} aria-hidden="true" />
          </div>

          <h3 className="mt-4 text-base font-bold text-white">
            No players found
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            Try changing your search or filters.
          </p>

          <button
            type="button"
            onClick={handleClearFilters}
            className="mt-5 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/[0.1]"
          >
            Clear filters
          </button>
        </GlassPanel>
      )}
    </div>
  );
}

export default DiscoverPlayers;
