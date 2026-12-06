import { cached } from "../../lib/cache";
import { useEffect, useState } from "react";
import { Gamepad2, Sparkles } from "lucide-react";
import { supabase } from "../../lib/supabase";

const gradients = [
  "from-violet-950 via-purple-800 to-blue-950",
  "from-blue-950 via-indigo-800 to-purple-950",
  "from-cyan-950 via-blue-800 to-indigo-950",
  "from-fuchsia-950 via-purple-800 to-indigo-950",
];

function GameSkeleton() {
  return (
    <div className="w-[250px] shrink-0 overflow-hidden rounded-2xl border border-white/[0.06] bg-[#101a30] sm:w-[280px]">
      <div className="aspect-[4/3] animate-pulse bg-white/[0.06]" />

      <div className="space-y-3 p-5">
        <div className="h-5 w-2/3 animate-pulse rounded bg-white/[0.08]" />
        <div className="h-3 w-full animate-pulse rounded bg-white/[0.05]" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-white/[0.05]" />
      </div>
    </div>
  );
}

function GameCard({ game, index, failedImages, onImageError }) {
  const artwork = game.artwork_url;
  const imageFailed = failedImages[game.id];

  return (
    <article className="group relative w-[250px] shrink-0 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101a30] shadow-xl shadow-black/20 transition-all duration-500 hover:-translate-y-2 hover:border-violet-400/40 hover:shadow-2xl hover:shadow-violet-950/30 sm:w-[280px]">
      {/* Game artwork */}
      <div
        className={`relative aspect-[4/3] overflow-hidden bg-gradient-to-br ${
          gradients[index % gradients.length]
        }`}
      >
        {artwork && !imageFailed ? (
          <img
            src={artwork}
            alt={`${game.name} artwork`}
            loading="lazy"
            onError={() => onImageError(game.id)}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center">
            <div className="rounded-2xl border border-white/20 bg-white/10 p-6 shadow-2xl backdrop-blur-md transition-transform duration-500 group-hover:scale-110">
              <Gamepad2 size={55} className="text-white" strokeWidth={1.3} />
            </div>

            <span className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-white/60">
              Campus Gamers Hub
            </span>
          </div>
        )}

        {/* Artwork overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#080f20] via-[#080f20]/10 to-transparent" />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-violet-500/10 via-transparent to-blue-500/10 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

        {/* Genre */}
        <span className="absolute bottom-4 left-4 rounded-full border border-white/15 bg-[#080f20]/75 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white/90 shadow-lg backdrop-blur-md">
          {game.genre || "Gaming"}
        </span>

        {/* Decorative accent */}
        <div className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/30 text-white/80 opacity-0 backdrop-blur-md transition-all duration-300 group-hover:opacity-100">
          <Gamepad2 size={16} />
        </div>
      </div>

      {/* Game details */}
      <div className="relative p-5">
        <h3 className="text-lg font-bold tracking-tight text-white transition-colors duration-300 group-hover:text-violet-300">
          {game.name}
        </h3>

        <p className="mt-2 text-sm leading-6 text-slate-400">
          Find players who share your passion.
        </p>

        <div className="mt-5 h-0.5 w-8 rounded-full bg-violet-500/70 transition-all duration-500 group-hover:w-16 group-hover:bg-violet-400" />
      </div>
    </article>
  );
}

export default function GamesCarousel() {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [failedImages, setFailedImages] = useState({});

  useEffect(() => {
    let isMounted = true;

    async function fetchGames() {
      try {
        const list = await cached("games:list", 10 * 60 * 1000, async () => {
          const { data, error } = await supabase
            .from("games")
            .select("id, name, genre, artwork_url")
            .order("name");

          if (error) throw error;

          return data || [];
        });

        if (isMounted) {
          setGames(list);
          setError(false);
        }
      } catch (error) {
        console.error("Unable to load games:", error);

        if (isMounted) setError(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchGames();

    return () => {
      isMounted = false;
    };
  }, []);

  function handleImageError(gameId) {
    setFailedImages((previous) => ({
      ...previous,
      [gameId]: true,
    }));
  }

  return (
    <section className="relative overflow-hidden border-y border-white/5 bg-[#0b1427] py-20 sm:py-24">
      {/* Background atmosphere */}
      <div className="pointer-events-none absolute -left-40 top-10 h-80 w-80 rounded-full bg-violet-600/[0.08] blur-[120px]" />

      <div className="pointer-events-none absolute -right-40 bottom-0 h-80 w-80 rounded-full bg-blue-600/[0.08] blur-[120px]" />

      <div className="relative">
        {/* Section heading */}
        <div className="mx-auto mb-12 max-w-7xl px-5 lg:px-8">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-violet-400" />

              <p className="text-xs font-bold uppercase tracking-[0.22em] text-violet-400 sm:text-sm">
                Find your next match
              </p>
            </div>

            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[42px]">
              Games that bring us together.
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-7 text-slate-400 sm:text-base">
              From competitive battles to casual sessions, discover the games
              bringing our campus gaming community together.
            </p>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex gap-5 overflow-hidden px-5">
            {Array.from({ length: 4 }).map((_, index) => (
              <GameSkeleton key={index} />
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="mx-auto max-w-7xl px-5">
            <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] py-16 text-center">
              <Gamepad2 size={36} className="mx-auto text-slate-600" />

              <p className="mt-4 text-sm text-slate-400">
                Games are temporarily unavailable.
              </p>
            </div>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && games.length === 0 && (
          <div className="mx-auto max-w-7xl px-5">
            <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] py-16 text-center">
              <Gamepad2 size={36} className="mx-auto text-slate-600" />

              <p className="mt-4 text-sm text-slate-400">
                No games have been added yet.
              </p>
            </div>
          </div>
        )}

        {/* Continuous games marquee */}
        {!loading && !error && games.length > 0 && (
          <div className="games-marquee-wrapper">
            <div className="games-marquee-track">
              {[0, 1].map((group) => (
                <div
                  key={group}
                  className="flex shrink-0 gap-5 pr-5"
                  aria-hidden={group === 1}
                >
                  {games.map((game, index) => (
                    <GameCard
                      key={`${group}-${game.id}`}
                      game={game}
                      index={index}
                      failedImages={failedImages}
                      onImageError={handleImageError}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer hint */}
        {!loading && !error && games.length > 0 && (
          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
            <span>Explore the games in our community</span>
          </div>
        )}
      </div>
    </section>
  );
}
