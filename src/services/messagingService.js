import { supabase } from "../lib/supabase";

const VOICE_BUCKET = "voice-notes";
const MAX_AUDIO_SIZE = 10 * 1024 * 1024;
const MAX_AUDIO_DURATION = 120000;
const SIGNED_URL_DURATION = 60 * 60;

async function sendPushNotification(messageId) {
  const { data, error } = await supabase.functions.invoke("send-push", {
    body: { message_id: messageId },
  });

  if (error) {
    console.error("Push notification delivery failed:", error);
    return;
  }

  console.log("Push notification delivery result:", data);
}

async function getVoiceNoteUrl(audioPath) {
  if (!audioPath) return null;

  const { data, error } = await supabase.storage
    .from(VOICE_BUCKET)
    .createSignedUrl(audioPath, SIGNED_URL_DURATION);

  if (error) throw error;

  return data.signedUrl;
}

async function attachAudioUrls(messages) {
  return Promise.all(
    messages.map(async (message) => {
      if (message.message_type !== "audio" || !message.audio_path) {
        return message;
      }

      return {
        ...message,
        audio_url: await getVoiceNoteUrl(message.audio_path),
      };
    }),
  );
}

export const messagingService = {
  async getConversations(userId) {
    const { data, error } = await supabase
      .from("conversations")
      .select(
        `
        id,
        participant_one_id,
        participant_two_id,
        last_message_at,
        updated_at
      `,
      )
      .or(`participant_one_id.eq.${userId},participant_two_id.eq.${userId}`)
      .order("last_message_at", {
        ascending: false,
        nullsFirst: false,
      });

    if (error) throw error;

    const conversations = data || [];

    if (!conversations.length) return [];

    const otherIds = conversations.map((conversation) =>
      conversation.participant_one_id === userId
        ? conversation.participant_two_id
        : conversation.participant_one_id,
    );

    const { data: profiles, error: profileError } = await supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url, institution_id")
      .in("id", otherIds);

    if (profileError) throw profileError;

    const profileMap = new Map(
      (profiles || []).map((profile) => [profile.id, profile]),
    );

    const { data: messages, error: messageError } = await supabase
      .from("messages")
      .select(
        `
        id,
        conversation_id,
        content,
        message_type,
        sender_id,
        created_at,
        read_at
      `,
      )
      .in(
        "conversation_id",
        conversations.map((item) => item.id),
      )
      .order("created_at", { ascending: false });

    if (messageError) throw messageError;

    const latestMessages = new Map();
    const unreadCounts = new Map();

    for (const message of messages || []) {
      if (!latestMessages.has(message.conversation_id)) {
        latestMessages.set(message.conversation_id, message);
      }

      if (message.sender_id !== userId && !message.read_at) {
        unreadCounts.set(
          message.conversation_id,
          (unreadCounts.get(message.conversation_id) || 0) + 1,
        );
      }
    }

    return conversations.map((conversation) => {
      const otherId =
        conversation.participant_one_id === userId
          ? conversation.participant_two_id
          : conversation.participant_one_id;

      const lastMessage = latestMessages.get(conversation.id) || null;

      return {
        ...conversation,
        otherUser: profileMap.get(otherId) || null,
        lastMessage: lastMessage
          ? {
              ...lastMessage,
              content:
                lastMessage.message_type === "audio"
                  ? "🎤 Voice note"
                  : lastMessage.content,
            }
          : null,
        unreadCount: unreadCounts.get(conversation.id) || 0,
      };
    });
  },

  async getMessages(conversationId) {
    const { data, error } = await supabase
      .from("messages")
      .select(
        `
        id,
        conversation_id,
        sender_id,
        content,
        message_type,
        marketplace_listing_id,
        audio_path,
        audio_duration_ms,
        created_at,
        read_at
      `,
      )
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (error) throw error;

    return attachAudioUrls(data || []);
  },

  async getOrCreateMarketplaceConversation(listingId) {
    if (!listingId) {
      throw new Error("A listing ID is required.");
    }

    const { data, error } = await supabase.rpc(
      "get_or_create_marketplace_conversation",
      {
        p_listing_id: listingId,
      },
    );

    if (error) throw error;

    if (!data) {
      throw new Error("Unable to open seller conversation.");
    }

    return data;
  },

  async sendMessage(conversationId, senderId, content, listingId = null) {
    const cleanContent = content.trim();

    if (!cleanContent) {
      throw new Error("Message cannot be empty.");
    }

    if (cleanContent.length > 5000) {
      throw new Error("Message cannot exceed 5,000 characters.");
    }

    const { data, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_id: senderId,
        content: cleanContent,
        message_type: "text",
        marketplace_listing_id: listingId,
      })
      .select()
      .single();

    if (error) throw error;

    await sendPushNotification(data.id);

    return data;
  },

  async sendVoiceNote(conversationId, senderId, audioBlob, durationMs) {
    if (!audioBlob || !audioBlob.size) {
      throw new Error("No voice recording was provided.");
    }

    if (audioBlob.size > MAX_AUDIO_SIZE) {
      throw new Error("Voice note cannot exceed 10 MB.");
    }

    if (
      !Number.isFinite(durationMs) ||
      durationMs <= 0 ||
      durationMs > MAX_AUDIO_DURATION
    ) {
      throw new Error("Voice note must be between 1 second and 2 minutes.");
    }

    const mimeType = audioBlob.type || "audio/webm";

    if (!mimeType.startsWith("audio/")) {
      throw new Error("Unsupported audio recording format.");
    }

    const extension = mimeType.includes("mp4")
      ? "mp4"
      : mimeType.includes("ogg")
        ? "ogg"
        : "webm";

    const fileName = `${crypto.randomUUID()}.${extension}`;

    const audioPath = `${conversationId}/${senderId}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from(VOICE_BUCKET)
      .upload(audioPath, audioBlob, {
        contentType: mimeType,
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) throw uploadError;

    const { data, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_id: senderId,
        content: "Voice note",
        message_type: "audio",
        audio_path: audioPath,
        audio_duration_ms: Math.round(durationMs),
      })
      .select()
      .single();

    if (error) {
      // Remove the uploaded file if saving its message fails.
      const { error: removeError } = await supabase.storage
        .from(VOICE_BUCKET)
        .remove([audioPath]);

      if (removeError) {
        console.error("Voice-note cleanup failed:", removeError);
      }

      throw error;
    }

    await sendPushNotification(data.id);

    return {
      ...data,
      audio_url: await getVoiceNoteUrl(audioPath),
    };
  },

  getVoiceNoteUrl,

  async markMessagesAsRead(conversationId, userId) {
    const { error } = await supabase
      .from("messages")
      .update({ read_at: new Date().toISOString() })
      .eq("conversation_id", conversationId)
      .neq("sender_id", userId)
      .is("read_at", null);

    if (error) throw error;
  },

  subscribeToMessages(conversationId, callback) {
    return supabase
      .channel(`messages:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        callback,
      )
      .subscribe();
  },

  subscribeToInboxChanges(userId, callback) {
    const channelId = crypto.randomUUID();

    const channel = supabase.channel(`inbox-updates:${userId}:${channelId}`);

    channel
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "conversations",
        },
        callback,
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        callback,
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
        },
        callback,
      );

    return channel.subscribe();
  },
};
