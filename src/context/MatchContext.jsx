import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "./AuthContext";

const MatchContext = createContext(null);

export function MatchProvider({ children }) {
  const { user } = useAuth();

  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch real matches from Supabase
  const fetchMatches = useCallback(async () => {
    if (!user?.id) {
      setMatches([]);
      setLoading(false);
      return;
    }

    setError("");

    const { data, error: fetchError } = await supabase
      .from("matches")
      .select(
        `
        id,
        challenge_id,
        status,
        player_one_score,
        player_two_score,
        submitted_by,
        result_submitted_at,
        confirmed_at,
        disputed_at,
        created_at,
        challenge:challenges!matches_challenge_id_fkey (
          id,
          sender_id,
          receiver_id,
          status,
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
            id,
            name,
            artwork_url
          )
        )
      `,
      )
      .order("created_at", { ascending: false });

    if (fetchError) {
      console.error("Error fetching matches:", fetchError);
      setError(fetchError.message);
      setLoading(false);
      return;
    }

    const formattedMatches = (data || [])
      .filter((match) => match.challenge)
      .map((match) => {
        const challenge = match.challenge;

        const isSender = challenge.sender_id === user.id;

        const opponent = isSender ? challenge.receiver : challenge.sender;

        return {
          id: match.id,
          challengeId: match.challenge_id,

          opponent: opponent?.display_name || opponent?.username || "Player",
          username: opponent?.username || "",
          avatar: opponent?.avatar_url || null,

          game: challenge.game?.name || "Unknown game",
          gameArtwork: challenge.game?.artwork_url || null,

          status: match.status,

          playerScore: isSender
            ? match.player_one_score
            : match.player_two_score,

          opponentScore: isSender
            ? match.player_two_score
            : match.player_one_score,

          submittedBy: match.submitted_by,
          isSubmitter: match.submitted_by === user.id,

          canRespond:
            match.status === "awaiting_confirmation" &&
            match.submitted_by !== user.id,

          resultSubmittedAt: match.result_submitted_at,
          confirmedAt: match.confirmed_at,
          disputedAt: match.disputed_at,
          createdAt: match.created_at,
        };
      });

    setMatches(formattedMatches);
    setLoading(false);
  }, [user?.id]);

  // Load matches when the user changes
  useEffect(() => {
    setLoading(true);
    fetchMatches();
  }, [fetchMatches]);

  // Listen for match updates from Supabase
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`matches-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "matches",
        },
        () => {
          fetchMatches();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, fetchMatches]);

  // Submit a result through the secure database function
  const submitResult = async (id, playerScore, opponentScore) => {
    const { data, error: rpcError } = await supabase.rpc(
      "submit_match_result",
      {
        p_match_id: id,
        p_your_score: Number(playerScore),
        p_opponent_score: Number(opponentScore),
      },
    );

    if (rpcError) {
      console.error("Submit result error:", rpcError);
      return {
        success: false,
        message: rpcError.message,
      };
    }

    if (data?.success === false) {
      return {
        success: false,
        message: data.message || "Unable to submit result.",
      };
    }

    await fetchMatches();

    return {
      success: true,
      message: "Result submitted successfully.",
    };
  };

  // Confirm the opponent's submitted result
  const confirmResult = async (id) => {
    const { data, error: rpcError } = await supabase.rpc(
      "confirm_match_result",
      {
        p_match_id: id,
      },
    );

    if (rpcError) {
      console.error("DISPUTE ERROR DETAILS:", {
        message: rpcError.message,
        code: rpcError.code,
        details: rpcError.details,
        hint: rpcError.hint,
      });

      return {
        success: false,
        message: rpcError.message,
      };
    }

    if (data?.success === false) {
      return {
        success: false,
        message: data.message || "Unable to confirm result.",
      };
    }

    await fetchMatches();

    return {
      success: true,
      message: "Result confirmed successfully.",
    };
  };

  // Dispute the opponent's submitted result
  const disputeResult = async (id) => {
    const { data, error: rpcError } = await supabase.rpc(
      "dispute_match_result",
      {
        p_match_id: id,
        p_reason: "Result disputed by opponent.",
      },
    );

    if (rpcError) {
      console.error("Dispute result error:", rpcError);
      return {
        success: false,
        message: rpcError.message,
      };
    }

    if (data?.success === false) {
      return {
        success: false,
        message: data.message || "Unable to dispute result.",
      };
    }

    await fetchMatches();

    return {
      success: true,
      message: "Result disputed successfully.",
    };
  };

  return (
    <MatchContext.Provider
      value={{
        matches,
        loading,
        error,
        fetchMatches,
        submitResult,
        confirmResult,
        disputeResult,
      }}
    >
      {children}
    </MatchContext.Provider>
  );
}

export function useMatches() {
  const context = useContext(MatchContext);

  if (!context) {
    throw new Error("useMatches must be used inside MatchProvider");
  }

  return context;
}
