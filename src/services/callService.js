
import { supabase } from "../lib/supabase";

export const callService = {
  async startCall(conversationId, callerId, calleeId) {
    if (!conversationId || !callerId || !calleeId || callerId === calleeId) {
      throw new Error("Invalid call participants.");
    }

    const { data, error } = await supabase
      .from("audio_calls")
      .insert({
        conversation_id: conversationId,
        caller_id: callerId,
        callee_id: calleeId,
        status: "ringing",
      })
      .select()
      .single();

    if (error) throw error;

    return data;
  },

  async getCall(callId) {
    const { data, error } = await supabase
      .from("audio_calls")
      .select("*")
      .eq("id", callId)
      .single();

    if (error) throw error;

    return data;
  },

  async saveOffer(callId, offer) {
    const { data, error } = await supabase.rpc(
      "save_audio_call_offer",
      {
        p_call_id: callId,
        p_offer: offer,
      },
    );

    if (error) throw error;

    return data;
  },

  async acceptCall(callId, answer) {
    const { data, error } = await supabase.rpc(
      "accept_audio_call",
      {
        p_call_id: callId,
        p_answer: answer,
      },
    );

    if (error) throw error;

    return data;
  },

  async updateCallStatus(callId, status) {
    const allowedStatuses = [
      "declined",
      "ended",
      "missed",
      "failed",
    ];

    if (!allowedStatuses.includes(status)) {
      throw new Error("Invalid call status.");
    }

    const { data, error } = await supabase.rpc(
      "update_audio_call_status",
      {
        p_call_id: callId,
        p_status: status,
      },
    );

    if (error) throw error;

    return data;
  },

  async addCandidate(callId, senderId, candidate) {
    const { error } = await supabase
      .from("audio_call_candidates")
      .insert({
        call_id: callId,
        sender_id: senderId,
        candidate,
      });

    if (error) throw error;
  },

  async getCandidates(callId) {
    const { data, error } = await supabase
      .from("audio_call_candidates")
      .select("*")
      .eq("call_id", callId)
      .order("created_at", { ascending: true });

    if (error) throw error;

    return data || [];
  },

  subscribeToCall(callId, callback) {
    return supabase
      .channel(`audio-call:${callId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "audio_calls",
          filter: `id=eq.${callId}`,
        },
        callback,
      )
      .subscribe();
  },

  subscribeToIncomingCalls(userId, callback) {
    return supabase
      .channel(`incoming-audio-calls:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "audio_calls",
          filter: `callee_id=eq.${userId}`,
        },
        callback,
      )
      .subscribe();
  },

  subscribeToCandidates(callId, callback) {
    return supabase
      .channel(`audio-candidates:${callId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "audio_call_candidates",
          filter: `call_id=eq.${callId}`,
        },
        callback,
      )
      .subscribe();
  },
};
