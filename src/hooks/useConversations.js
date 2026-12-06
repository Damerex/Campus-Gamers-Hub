import { useCallback, useEffect, useState } from "react";
import { messagingService } from "../services/messagingService";

export function useConversations(userId) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshConversations = useCallback(async () => {
    if (!userId) {
      setConversations([]);
      setLoading(false);
      setError(null);
      return;
    }

    try {
      setError(null);

      const data = await messagingService.getConversations(userId);

      setConversations(data);
    } catch (err) {
      setError(err.message);
      console.error("Error refreshing conversations:", err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setConversations([]);
      setLoading(false);
      return;
    }

    refreshConversations();

    const channel = messagingService.subscribeToInboxChanges(
      userId,
      refreshConversations,
    );

    return () => {
      channel.unsubscribe();
    };
  }, [userId, refreshConversations]);

  return {
    conversations,
    loading,
    error,
    refreshConversations,
  };
}
