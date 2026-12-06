import { useEffect, useState } from "react";
import { useParams, Navigate } from "react-router-dom";
import { Gamepad2, GraduationCap, MapPin } from "lucide-react";

import { supabase } from "../lib/supabase";

import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import Section from "../components/layout/Section";
import { ZoomableAvatar } from "../components/ui/Premium";

const primaryButton =
  "rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-violet-900/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50";

const outlineButton =
  "rounded-xl border border-white/10 bg-white/[0.04] px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50";

function PlayerProfile() {
  const { id } = useParams();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showChallengeForm, setShowChallengeForm] = useState(false);
  const [selectedGame, setSelectedGame] = useState("");
  const [challengeMessage, setChallengeMessage] = useState("");
  const [sendingChallenge, setSendingChallenge] = useState(false);
  const [challengeSuccess, setChallengeSuccess] = useState(false);
  const [sentChallengeGameIds, setSentChallengeGameIds] = useState(
    () => new Set(),
  );

  // Fetch player profile from Supabase
  useEffect(() => {
    let active = true;

    async function fetchProfile() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("profiles")
        .select(
          `
            id,
            username,
            display_name,
            bio,
            avatar_url,
            institution:institutions(
              name,
              state,
              city
            ),
            player_games(
              game_id,
              skill_level,
              game:games(name)
            )
          `,
        )
        .eq("id", id)
        .maybeSingle();

      if (!active) return;

      if (error) {
        console.error("Error fetching player profile:", error);
        setError("Unable to load this player profile.");
      } else {
        setProfile(data);

        // Check whether the current user has already challenged this player.
        const { data: authData } = await supabase.auth.getUser();
        const currentUser = authData?.user;

        if (currentUser && data) {
          const { data: existingChallenges, error: challengeError } =
            await supabase
              .from("challenges")
              .select("game_id")
              .eq("sender_id", currentUser.id)
              .eq("receiver_id", data.id)
              .eq("status", "pending");

          if (!challengeError && active) {
            setSentChallengeGameIds(
              new Set(existingChallenges.map((challenge) => challenge.game_id)),
            );
          }
        }
      }

      if (active) setLoading(false);
    }

    if (id) {
      fetchProfile();
    }

    return () => {
      active = false;
    };
  }, [id]);

  function openChallengeForm() {
    console.log("Challenge Player clicked");

    setChallengeMessage("");
    setChallengeSuccess(false);
    setShowChallengeForm(true);
  }

  function closeChallengeForm() {
    setShowChallengeForm(false);
    setChallengeMessage("");
    setSelectedGame("");
  }

  // Send challenge through the Supabase database function
  async function handleSendChallenge() {
    console.log("Send Challenge clicked", selectedGame);

    if (!profile) return;

    if (!selectedGame) {
      setChallengeSuccess(false);
      setChallengeMessage("Please choose a game first.");
      return;
    }

    if (sentChallengeGameIds.has(selectedGame)) {
      setChallengeSuccess(false);
      setChallengeMessage(
        "You already have a pending challenge with this player for that game.",
      );
      return;
    }

    setSendingChallenge(true);
    setChallengeMessage("");
    setChallengeSuccess(false);

    const { data, error } = await supabase.rpc("send_challenge", {
      p_receiver_id: profile.id,
      p_game_id: selectedGame,
      p_message: null,
    });

    setSendingChallenge(false);

    if (error) {
      console.error("Error sending challenge:", error);
      setChallengeMessage(error.message);
      return;
    }

    if (data?.success === false) {
      setChallengeMessage(data.message || "Unable to send the challenge.");
      return;
    }

    setSentChallengeGameIds((current) => {
      const updated = new Set(current);
      updated.add(selectedGame);
      return updated;
    });

    setChallengeSuccess(true);
    setChallengeMessage("Your challenge has been sent successfully!");
  }

  if (loading) {
    return (
      <Card>
        <p className="py-10 text-center text-text-secondary">
          Loading player profile...
        </p>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <div className="py-8 text-center">
          <p className="text-sm text-red-400">{error}</p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className={`mt-4 ${outlineButton}`}
          >
            Try again
          </button>
        </div>
      </Card>
    );
  }

  if (!profile) {
    return <Navigate to="/discover" replace />;
  }

  const playerName = profile.display_name || profile.username || "Player";
  const playerGames = profile.player_games || [];
  const alreadySent = sentChallengeGameIds.has(selectedGame);

  return (
    <div className="space-y-8">
      {/* Player Header */}
      <Card>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="flex justify-center sm:justify-start">
            <ZoomableAvatar
              src={profile.avatar_url}
              name={playerName}
              size="h-28 w-28 sm:h-32 sm:w-32"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-text-primary md:text-3xl">
                {playerName}
              </h1>

              <Badge variant="primary">Gamer</Badge>
            </div>

            <p className="mt-1 text-sm text-text-muted">@{profile.username}</p>

            <div className="mt-4 flex flex-wrap gap-4 text-sm text-text-secondary">
              <span className="flex items-center gap-2">
                <GraduationCap size={17} />
                {profile.institution?.name || "Institution not specified"}
              </span>

              {(profile.institution?.city || profile.institution?.state) && (
                <span className="flex items-center gap-2">
                  <MapPin size={17} />

                  {[profile.institution?.city, profile.institution?.state]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={openChallengeForm}
            className={primaryButton}
          >
            Challenge Player
          </button>
        </div>
      </Card>

      {/* Challenge Form */}
      {showChallengeForm && (
        <Card>
          <h2 className="text-lg font-bold text-text-primary">
            Send a Challenge
          </h2>

          <p className="mt-2 text-sm text-text-secondary">
            Choose a game you want to compete in.
          </p>

          <select
            value={selectedGame}
            onChange={(event) => setSelectedGame(event.target.value)}
            className="mt-5 w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-text-primary outline-none focus:border-primary"
          >
            <option value="">Select a game</option>

            {playerGames.map((item) => (
              <option key={item.game_id} value={item.game_id}>
                {item.game?.name || "Unknown game"}
              </option>
            ))}
          </select>

          {playerGames.length === 0 && (
            <p className="mt-3 text-sm text-text-muted">
              This player has not added any games yet.
            </p>
          )}

          {challengeMessage && (
            <p
              className={`mt-3 text-sm ${
                challengeSuccess ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {challengeMessage}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={
                sendingChallenge || playerGames.length === 0 || alreadySent
              }
              onClick={handleSendChallenge}
              className={primaryButton}
            >
              {sendingChallenge
                ? "Sending..."
                : alreadySent
                  ? "Challenge sent"
                  : "Send challenge"}
            </button>

            <button
              type="button"
              disabled={sendingChallenge}
              onClick={closeChallengeForm}
              className={outlineButton}
            >
              Cancel
            </button>
          </div>
        </Card>
      )}

      {/* Player Details */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Card>
            <h2 className="font-bold text-text-primary">About Player</h2>

            <p className="mt-3 text-sm leading-7 text-text-secondary">
              {profile.bio || "This player has not added a bio yet."}
            </p>
          </Card>
        </div>

        <Card>
          <div className="flex items-center gap-2">
            <Gamepad2 size={19} className="text-purple-300" />

            <h2 className="font-bold text-text-primary">Games Played</h2>
          </div>

          <div className="mt-5 space-y-3">
            {playerGames.length > 0 ? (
              playerGames.map((item) => (
                <div
                  key={item.game_id}
                  className="rounded-xl border border-border bg-background p-3"
                >
                  <p className="text-sm font-medium text-text-primary">
                    {item.game?.name || "Unknown game"}
                  </p>

                  <span
                    className={`mt-2 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      item.skill_level === "beginner"
                        ? "bg-slate-500/15 text-slate-300"
                        : item.skill_level === "intermediate"
                          ? "bg-blue-500/15 text-blue-400"
                          : item.skill_level === "advanced"
                            ? "bg-amber-500/15 text-amber-400"
                            : item.skill_level === "expert"
                              ? "bg-red-500/15 text-red-400"
                              : "bg-slate-500/15 text-slate-400"
                    }`}
                  >
                    {item.skill_level || "Not specified"}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-text-muted">No games added yet.</p>
            )}
          </div>
        </Card>
      </div>

      {/* Player Information */}
      <Section
        title="Player Information"
        description="Institution and gaming interests."
      >
        <Card>
          <div>
            <p className="text-xs text-text-muted">Institution</p>

            <p className="mt-1 text-sm text-text-primary">
              {profile.institution?.name || "Institution not specified"}
            </p>
          </div>
        </Card>
      </Section>
    </div>
  );
}

export default PlayerProfile;
