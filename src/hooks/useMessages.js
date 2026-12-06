import { useCallback, useEffect, useState } from "react";
import { messagingService } from "../services/messagingService";

export function useMessages(conversationId, userId) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const refreshMessages = useCallback(async () => {
    if (!conversationId) {
      setMessages([]);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await messagingService.getMessages(conversationId);
      setMessages(data);

      if (userId) {
        await messagingService.markMessagesAsRead(conversationId, userId);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [conversationId, userId]);

  useEffect(() => {
    refreshMessages();

    if (!conversationId) return;

    const channel = messagingService.subscribeToMessages(
      conversationId,
      async (payload) => {
        let incomingMessage = payload.new;

        // Generate a temporary-access URL for incoming voice notes.
        if (
          incomingMessage.message_type === "audio" &&
          incomingMessage.audio_path
        ) {
          try {
            const audioUrl = await messagingService.getVoiceNoteUrl(
              incomingMessage.audio_path,
            );

            incomingMessage = {
              ...incomingMessage,
              audio_url: audioUrl,
            };
          } catch (err) {
            console.error("Could not load voice note:", err);
          }
        }

        setMessages((current) => {
          if (current.some((message) => message.id === incomingMessage.id)) {
            return current;
          }

          return [...current, incomingMessage];
        });

        if (incomingMessage.sender_id !== userId && userId) {
          messagingService.markMessagesAsRead(conversationId, userId);
        }
      },
    );

    return () => {
      channel.unsubscribe();
    };
  }, [conversationId, userId, refreshMessages]);

  const sendMessage = async (content, listingId = null) => {
    if (!userId || !conversationId) return;

    return messagingService.sendMessage(
      conversationId,
      userId,
      content,
      listingId,
    );
  };

  const sendVoiceNote = async (audioBlob, durationMs) => {
    if (!userId || !conversationId) return;

    return messagingService.sendVoiceNote(
      conversationId,
      userId,
      audioBlob,
      durationMs,
    );
  };

  return {
    messages,
    loading,
    error,
    sendMessage,
    sendVoiceNote,
    refreshMessages,
  };
}
