import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Store,
  Plus,
  SlidersHorizontal,
  Image as ImageIcon,
  ShieldAlert,
  MessageCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useGameAccountListings } from "../hooks/useGameAccountListings";

function formatPrice(price) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(price);
}

function GameAccountMarketplace() {
  const { user } = useAuth();

  const { listings, loading, error, refreshListings } = useGameAccountListings(
    user?.id,
  );

  const [search, setSearch] = useState("");
  const [selectedGame, setSelectedGame] = useState("all");

  const games = useMemo(() => {
    return [...new Set(listings.map((listing) => listing.game_name))].sort(
      (a, b) => a.localeCompare(b),
    );
  }, [listings]);

  const filteredListings = useMemo(() => {
    const query = search.trim().toLowerCase();

    return listings.filter((listing) => {
      const matchesSearch =
        !query ||
        listing.title.toLowerCase().includes(query) ||
        listing.game_name.toLowerCase().includes(query) ||
        listing.description.toLowerCase().includes(query);

      const matchesGame =
        selectedGame === "all" || listing.game_name === selectedGame;

      return matchesSearch && matchesGame;
    });
  }, [listings, search, selectedGame]);

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary/20 via-surface to-surface-elevated p-6 sm:p-9">
        <div className="relative z-10 max-w-2xl">
          <div className="mb-4 flex items-center gap-2 text-primary">
            <Store size={20} />
            <span className="text-sm font-semibold uppercase tracking-wider">
              Campus Gamers Marketplace
            </span>
          </div>

          <h1 className="text-2xl font-bold text-text-primary sm:text-4xl">
            Buy and Sell Game Accounts
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-text-secondary sm:text-base">
            Explore game account listings from the community. Find listings for
            your favourite games or publish one of your own.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/marketplace/my-listings"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              <Plus size={18} />
              Sell an Account
            </Link>

            <Link
              to="/marketplace/my-listings"
              className="rounded-xl border border-border bg-surface/70 px-5 py-3 text-sm font-semibold text-text-primary transition hover:bg-surface-elevated"
            >
              My Listings
            </Link>
          </div>
        </div>

        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
      </section>
      {/* Marketplace Notice */}
      <section className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10">
              <ShieldAlert size={19} className="text-amber-400" />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-text-primary">
                Buy and Sell Safely
              </h3>

              <p className="mt-1 text-sm leading-6 text-text-secondary">
                Want to buy or sell a game account? Contact the Campus Gamers
                Hub admin on WhatsApp to arrange a verified transaction through
                the platform. Use the official admin escrow process for payment
                protection. Avoid sending money directly to sellers outside the
                approved transaction process.
              </p>
            </div>
          </div>

          <a
            href="https://wa.me/2347010088515?text=Hello%20Campus%20Gamers%20Hub%20Admin.%20I%20want%20to%20arrange%20a%20verified%20game%20account%20transaction%20through%20the%20platform."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700"
          >
            <MessageCircle size={18} />
            Contact Admin on WhatsApp
          </a>
        </div>
      </section>

      {/* Search and filters */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-text-primary">
            Explore Listings
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            Find accounts listed by other gamers.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search game names, titles or descriptions..."
              className="w-full rounded-xl border border-border bg-surface px-11 py-3.5 text-sm text-text-primary outline-none transition placeholder:text-text-muted focus:border-primary"
            />
          </div>

          <div className="relative sm:w-64">
            <SlidersHorizontal
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted"
            />

            <select
              value={selectedGame}
              onChange={(event) => setSelectedGame(event.target.value)}
              className="w-full appearance-none rounded-xl border border-border bg-surface py-3.5 pl-11 pr-4 text-sm text-text-primary outline-none focus:border-primary"
            >
              <option value="all">All Games</option>

              {games.map((game) => (
                <option key={game} value={game}>
                  {game}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-text-secondary">
            {filteredListings.length}{" "}
            {filteredListings.length === 1 ? "listing" : "listings"} found
          </span>

          {(search || selectedGame !== "all") && (
            <button
              onClick={() => {
                setSearch("");
                setSelectedGame("all");
              }}
              className="font-medium text-primary hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {/* Listings */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="animate-pulse overflow-hidden rounded-2xl border border-border bg-surface"
            >
              <div className="aspect-[16/11] bg-surface-elevated" />
              <div className="space-y-3 p-4">
                <div className="h-3 w-1/3 rounded bg-surface-elevated" />
                <div className="h-4 w-3/4 rounded bg-surface-elevated" />
                <div className="h-5 w-1/2 rounded bg-surface-elevated" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-text-secondary">{error}</p>

          <button
            onClick={refreshListings}
            className="mt-4 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white"
          >
            Try Again
          </button>
        </div>
      ) : filteredListings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-16 text-center">
          <Store size={34} className="mx-auto text-text-muted" />

          <h3 className="mt-4 font-semibold text-text-primary">
            {listings.length === 0 ? "No listings yet" : "No matching listings"}
          </h3>

          <p className="mx-auto mt-2 max-w-sm text-sm text-text-secondary">
            {listings.length === 0
              ? "Be among the first to publish a game account listing."
              : "Try another search term or select a different game."}
          </p>

          {listings.length === 0 && (
            <Link
              to="/marketplace/my-listings"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white"
            >
              <Plus size={17} />
              Create a Listing
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredListings.map((listing) => {
            const coverImage = listing.images?.[0]?.image_url;

            return (
              <Link
                key={listing.id}
                to={`/marketplace/listing/${listing.id}`}
                className="group overflow-hidden rounded-2xl border border-border bg-surface transition duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl hover:shadow-black/10"
              >
                <div className="relative aspect-[16/11] overflow-hidden bg-surface-elevated">
                  {coverImage ? (
                    <img
                      src={coverImage}
                      alt={listing.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <ImageIcon size={38} className="text-text-muted" />
                    </div>
                  )}

                  <span className="absolute left-3 top-3 rounded-lg border border-white/10 bg-black/70 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
                    {listing.game_name}
                  </span>

                  {listing.images?.length > 1 && (
                    <span className="absolute bottom-3 right-3 rounded-lg bg-black/70 px-2.5 py-1 text-xs font-medium text-white">
                      {listing.images.length} photos
                    </span>
                  )}
                </div>

                <div className="space-y-3 p-4">
                  <h3 className="line-clamp-2 min-h-12 font-semibold leading-6 text-text-primary transition group-hover:text-primary">
                    {listing.title}
                  </h3>

                  <p className="line-clamp-2 min-h-10 text-sm leading-5 text-text-secondary">
                    {listing.description}
                  </p>

                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <span className="text-lg font-bold text-primary">
                      {formatPrice(listing.price)}
                    </span>

                    <span className="text-xs font-semibold text-text-secondary transition group-hover:text-primary">
                      View Details →
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default GameAccountMarketplace;
