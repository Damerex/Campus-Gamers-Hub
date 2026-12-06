import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Gamepad2,
  Swords,
  Trophy,
  UserRound,
  X,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useChallenges } from "../context/ChallengeContext";
import { useMatches } from "../context/MatchContext";
import { supabase } from "../lib/supabase";

import EnablePushNotifications from "../components/notifications/EnablePushNotifications";
import {
  Avatar,
  GlassPanel,
  SectionHeader,
  SkillChip,
  SkillMeter,
  StatTile,
} from "../components/ui/Premium";

const pad = (number) => String(number).padStart(2, "0");

function Dashboard() {
  const navigate = useNavigate();

  const { user } = useAuth();
  const { challenges, respondToChallenge } = useChallenges();
  const { matches } = useMatches();

  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [showAvatar, setShowAvatar] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchProfile() {
      if (!user) {
        setProfile(null);
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      setProfileError("");

      const { data, error } = await supabase
        .from("profiles")
        .select(
          `
          display_name,
          username,
          bio,
          avatar_url,
          department,
          academic_level,
          institution:institutions(name),
          player_games(
            skill_level,
            game:games(name)
          )
        `,
        )
        .eq("id", user.id)
        .single();

      if (!active) return;

      if (error) {
        console.error("Dashboard profile error:", error);
        setProfileError("Unable to load your profile.");
      } else {
        setProfile(data);
      }

      setProfileLoading(false);
    }

    fetchProfile();

    return () => {
      active = false;
    };
  }, [user]);

  const incomingChallenges = challenges.filter(
    (challenge) =>
      challenge.direction === "incoming" && challenge.status === "pending",
  );

  function handleChallengeResponse(id, newStatus) {
    const challenge = challenges.find((item) => item.id === id);

    if (!challenge || challenge.status !== "pending") return;

    respondToChallenge(id, newStatus);
  }

  const selectedGames = profile?.player_games || [];

  const displayName = profile?.display_name || "Gamer";
  const username = profile?.username || "player";

  const detailChips = [
    profile?.institution?.name,
    profile?.department,
    profile?.academic_level ? `${profile.academic_level} Level` : null,
  ].filter(Boolean);

  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      {/* Hero */}
      <GlassPanel className="p-5 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-violet-600/25 blur-[90px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-cyan-500/15 blur-[90px]"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4 sm:gap-6">
            <button
              type="button"
              onClick={() => profile?.avatar_url && setShowAvatar(true)}
              disabled={!profile?.avatar_url}
              aria-label="View profile picture"
              className={`shrink-0 rounded-full transition motion-safe:hover:scale-[1.03] ${
                profile?.avatar_url ? "cursor-pointer" : "cursor-default"
              }`}
            >
              <Avatar
                src={profile?.avatar_url}
                name={displayName}
                size="h-20 w-20 sm:h-24 sm:w-24"
              />
            </button>

            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-violet-300">
                Welcome back
              </p>

              <h1 className="mt-1.5 truncate text-2xl font-black tracking-tight text-white sm:text-3xl">
                {profileLoading ? "Loading..." : displayName}
              </h1>

              <p className="mt-1 truncate text-sm font-medium text-violet-300/80">
                @{profileLoading ? "loading" : username}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {profileError ? (
                  <span className="text-xs text-red-300">{profileError}</span>
                ) : profileLoading ? null : detailChips.length > 0 ? (
                  detailChips.map((chip) => (
                    <span
                      key={chip}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-slate-300"
                    >
                      {chip}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">
                    Complete your player profile
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <EnablePushNotifications />

            <button
              type="button"
              onClick={() => navigate("/edit-profile")}
              className="rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/[0.1]"
            >
              Edit profile
            </button>

            <button
              type="button"
              onClick={() => navigate("/discover")}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-violet-900/40 transition motion-safe:hover:-translate-y-0.5"
            >
              <Swords size={16} aria-hidden="true" />
              Find players
            </button>
          </div>
        </div>
      </GlassPanel>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <StatTile
          icon={Gamepad2}
          label="Games"
          value={pad(selectedGames.length)}
          tone="text-violet-300"
        />
        <StatTile
          icon={Swords}
          label="Matches"
          value={pad(matches.length)}
          tone="text-cyan-300"
        />
        <StatTile
          icon={Trophy}
          label="Pending"
          value={pad(incomingChallenges.length)}
          tone="text-amber-300"
        />
      </div>

      {/* About */}
      <GlassPanel className="p-5 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          About
        </p>

        <p className="mt-2 text-sm leading-7 text-slate-300">
          {profileLoading
            ? "Loading your bio..."
            : profile?.bio || "You have not added a bio yet."}
        </p>
      </GlassPanel>

      {/* Games */}
      <section>
        <SectionHeader
          title="Your games"
          description="Games on your profile and your skill level."
        />

        {profileLoading ? (
          <GlassPanel className="p-5 text-sm text-slate-400">
            Loading your games...
          </GlassPanel>
        ) : profileError ? (
          <GlassPanel className="p-5 text-sm text-red-300">
            {profileError}
          </GlassPanel>
        ) : selectedGames.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
            {selectedGames.map((item, index) => (
              <GlassPanel
                key={item.game?.name || index}
                className="p-5 transition motion-safe:hover:-translate-y-1 motion-safe:hover:border-violet-400/25"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20">
                    <Gamepad2 size={20} aria-hidden="true" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-white">
                      {item.game?.name || "Unknown game"}
                    </p>

                    <div className="mt-2">
                      <SkillChip level={item.skill_level} />
                    </div>
                  </div>
                </div>

                <SkillMeter level={item.skill_level} />
              </GlassPanel>
            ))}
          </div>
        ) : (
          <GlassPanel className="p-6 text-center">
            <p className="text-sm text-slate-400">
              You haven't selected any games yet.
            </p>
          </GlassPanel>
        )}
      </section>

      {/* Incoming challenges */}
      <section>
        <SectionHeader
          title="Incoming challenges"
          description="Players who want to compete with you."
          action={
            <button
              type="button"
              onClick={() => navigate("/challenges")}
              className="flex shrink-0 items-center gap-1 text-xs font-semibold text-violet-300 transition hover:text-violet-200 sm:text-sm"
            >
              View all <ArrowRight size={15} aria-hidden="true" />
            </button>
          }
        />

        {incomingChallenges.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
            {incomingChallenges.map((challenge) => (
              <GlassPanel key={challenge.id} className="p-5">
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-amber-400 to-orange-500"
                />

                <div className="flex items-start gap-4">
                  <Avatar
                    name={challenge.name || "Player"}
                    size="h-11 w-11"
                    ring={false}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <p className="truncate font-semibold text-white">
                        {challenge.name || "Player"}
                      </p>

                      <span className="shrink-0 rounded-full bg-amber-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-300 ring-1 ring-amber-400/20">
                        Pending
                      </span>
                    </div>

                    <p className="mt-1 truncate text-sm text-slate-300">
                      {challenge.game || "Game not specified"}
                    </p>

                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {challenge.university || "Institution not specified"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      handleChallengeResponse(challenge.id, "accepted")
                    }
                    className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
                  >
                    Accept
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleChallengeResponse(challenge.id, "declined")
                    }
                    className="rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.08]"
                  >
                    Decline
                  </button>
                </div>
              </GlassPanel>
            ))}
          </div>
        ) : (
          <GlassPanel className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
              <UserRound size={20} aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">
                No incoming challenges
              </p>
              <p className="mt-1 text-xs text-slate-500">
                New challenges will appear here.
              </p>
            </div>
          </GlassPanel>
        )}
      </section>

      {/* Enlarged profile picture */}
      {showAvatar && profile?.avatar_url && (
        <div
          onClick={() => setShowAvatar(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-3 backdrop-blur-md sm:p-6"
        >
          <button
            type="button"
            onClick={() => setShowAvatar(false)}
            aria-label="Close profile picture"
            className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            <X size={18} aria-hidden="true" />
          </button>

          <img
            src={profile.avatar_url}
            alt={`${displayName}'s enlarged profile`}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[80vh] max-w-full rounded-2xl border border-white/10 object-contain shadow-2xl sm:max-h-[85vh]"
          />
        </div>
      )}
    </div>
  );
}

export default Dashboard;
