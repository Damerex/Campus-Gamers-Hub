import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { callService } from "../services/callService";

const ICE_SERVERS = [
  {
    urls: "stun:stun.l.google.com:19302",
  },
];

export function useAudioCall(userId) {
  const [call, setCall] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [callStatus, setCallStatus] = useState("idle");
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState("");

  const peerRef = useRef(null);
  const streamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const channelsRef = useRef([]);
  const pendingCandidatesRef = useRef([]);
  const processedCandidatesRef = useRef(new Set());
  const remoteDescriptionReadyRef = useRef(false);
  const activeCallIdRef = useRef(null);
  const startingRef = useRef(false);
  const mountedRef = useRef(true);

  const cleanup = useCallback(() => {
    channelsRef.current.forEach((channel) => {
      supabase.removeChannel(channel);
    });

    channelsRef.current = [];

    if (peerRef.current) {
      peerRef.current.onicecandidate = null;
      peerRef.current.ontrack = null;
      peerRef.current.onconnectionstatechange = null;
      peerRef.current.close();
      peerRef.current = null;
    }

    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (remoteAudioRef.current) {
      remoteAudioRef.current.pause();
      remoteAudioRef.current.srcObject = null;
      remoteAudioRef.current = null;
    }

    pendingCandidatesRef.current = [];
    processedCandidatesRef.current.clear();
    remoteDescriptionReadyRef.current = false;
    activeCallIdRef.current = null;
    startingRef.current = false;

    if (mountedRef.current) {
      setCall(null);
      setIncomingCall(null);
      setCallStatus("idle");
      setMuted(false);
    }
  }, []);

  const addRemoteCandidate = useCallback(async (candidate) => {
    if (!candidate || !peerRef.current) return;

    const candidateKey = JSON.stringify(candidate);

    if (processedCandidatesRef.current.has(candidateKey)) return;

    processedCandidatesRef.current.add(candidateKey);

    if (!remoteDescriptionReadyRef.current) {
      pendingCandidatesRef.current.push(candidate);
      return;
    }

    try {
      await peerRef.current.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (err) {
      console.error("Unable to add ICE candidate:", err);
    }
  }, []);

  const flushCandidates = useCallback(async () => {
    if (!peerRef.current?.remoteDescription) return;

    remoteDescriptionReadyRef.current = true;

    const candidates = [...pendingCandidatesRef.current];
    pendingCandidatesRef.current = [];

    for (const candidate of candidates) {
      try {
        await peerRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error("Unable to apply queued ICE candidate:", err);
      }
    }
  }, []);

  const createPeer = useCallback(
    async (callId) => {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      streamRef.current = stream;

      const peer = new RTCPeerConnection({
        iceServers: ICE_SERVERS,
      });

      peerRef.current = peer;

      stream.getAudioTracks().forEach((track) => {
        peer.addTrack(track, stream);
      });

      peer.onicecandidate = async (event) => {
        if (!event.candidate || !userId) return;

        try {
          await callService.addCandidate(
            callId,
            userId,
            event.candidate.toJSON(),
          );
        } catch (err) {
          console.error("Unable to send ICE candidate:", err);
        }
      };

      peer.ontrack = (event) => {
        const remoteStream = event.streams?.[0];

        if (!remoteStream) return;

        if (!remoteAudioRef.current) {
          const audio = new Audio();
          audio.autoplay = true;
          audio.playsInline = true;
          remoteAudioRef.current = audio;
        }

        remoteAudioRef.current.srcObject = remoteStream;

        remoteAudioRef.current.play().catch((err) => {
          console.warn("Remote audio playback needs user interaction:", err);

          if (mountedRef.current) {
            setError(
              "Audio playback was blocked. Check your browser's audio permissions.",
            );
          }
        });
      };

      peer.onconnectionstatechange = () => {
        if (!mountedRef.current) return;

        switch (peer.connectionState) {
          case "connected":
            setCallStatus("connected");
            setError("");
            break;

          case "connecting":
            setCallStatus("connecting");
            break;

          case "disconnected":
            setCallStatus("reconnecting");
            break;

          case "failed":
            setError("The audio connection failed. Please try again.");
            setCallStatus("failed");

            callService.updateCallStatus(callId, "failed").catch(console.error);
            cleanup();
            break;

          case "closed":
            break;

          default:
            break;
        }
      };

      return peer;
    },
    [userId, cleanup],
  );

  const subscribeToCandidates = useCallback(
    (callId) => {
      const channel = callService.subscribeToCandidates(
        callId,
        async (payload) => {
          const candidateRow = payload.new;

          if (!candidateRow || candidateRow.sender_id === userId) return;

          await addRemoteCandidate(candidateRow.candidate);
        },
      );

      channelsRef.current.push(channel);
    },
    [userId, addRemoteCandidate],
  );

  const loadExistingCandidates = useCallback(
    async (callId) => {
      const candidates = await callService.getCandidates(callId);

      for (const row of candidates) {
        if (row.sender_id === userId) continue;

        await addRemoteCandidate(row.candidate);
      }
    },
    [userId, addRemoteCandidate],
  );

  const handleCallUpdate = useCallback(
    async (updatedCall) => {
      if (!updatedCall || updatedCall.id !== activeCallIdRef.current) return;

      if (mountedRef.current) {
        setCall(updatedCall);
      }

      if (
        updatedCall.status === "accepted" &&
        updatedCall.caller_id === userId &&
        updatedCall.answer &&
        peerRef.current &&
        !peerRef.current.remoteDescription
      ) {
        try {
          await peerRef.current.setRemoteDescription(
            new RTCSessionDescription(updatedCall.answer),
          );

          await flushCandidates();
          setCallStatus("connecting");
        } catch (err) {
          console.error("Unable to apply call answer:", err);
          setError("Unable to establish the audio connection.");
          cleanup();
        }

        return;
      }

      if (
        ["declined", "ended", "missed", "failed"].includes(updatedCall.status)
      ) {
        cleanup();
      }
    },
    [userId, flushCandidates, cleanup],
  );

  const subscribeToCall = useCallback(
    (callId) => {
      const channel = callService.subscribeToCall(callId, (payload) => {
        handleCallUpdate(payload.new);
      });

      channelsRef.current.push(channel);
    },
    [handleCallUpdate],
  );

  const startCall = useCallback(
    async (conversationId, calleeId) => {
      if (startingRef.current || activeCallIdRef.current) return;

      if (!userId || !conversationId || !calleeId || calleeId === userId) {
        setError("Unable to start this call. Invalid call participants.");
        return;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Your browser does not support microphone access.");
        return;
      }

      startingRef.current = true;
      setError("");

      try {
        const newCall = await callService.startCall(
          conversationId,
          userId,
          calleeId,
        );

        activeCallIdRef.current = newCall.id;

        if (mountedRef.current) {
          setCall(newCall);
          setCallStatus("calling");
        }

        await createPeer(newCall.id);

        // Subscribe before sending the offer so a fast answer is not missed.
        subscribeToCall(newCall.id);
        subscribeToCandidates(newCall.id);

        await loadExistingCandidates(newCall.id);

        const offer = await peerRef.current.createOffer();

        await peerRef.current.setLocalDescription(offer);

        await callService.saveOffer(
          newCall.id,
          peerRef.current.localDescription.toJSON(),
        );

        // Catch an answer that may have arrived while the offer was being saved.
        const latestCall = await callService.getCall(newCall.id);

        if (latestCall.status !== "ringing") {
          await handleCallUpdate(latestCall);
        }
      } catch (err) {
        console.error("Unable to start audio call:", {
          message: err.message,
          details: err.details,
          hint: err.hint,
          code: err.code,
        });

        setError(
          err.message || "Unable to start the audio call. Please try again.",
        );

        const callId = activeCallIdRef.current;

        if (callId) {
          await callService.updateCallStatus(callId, "failed").catch(() => {});
        }

        cleanup();
      } finally {
        startingRef.current = false;
      }
    },
    [
      userId,
      createPeer,
      subscribeToCall,
      subscribeToCandidates,
      loadExistingCandidates,
      handleCallUpdate,
      cleanup,
    ],
  );

  const acceptCall = useCallback(
    async (incoming) => {
      if (!incoming?.id || startingRef.current || activeCallIdRef.current)
        return;

      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Your browser does not support microphone access.");
        return;
      }

      startingRef.current = true;
      setError("");

      try {
        // Read the latest row in case the offer has not arrived yet.
        const latestCall = await callService.getCall(incoming.id);

        if (latestCall.status !== "ringing" || !latestCall.offer) {
          throw new Error("The call is not ready yet. Please try again.");
        }

        activeCallIdRef.current = latestCall.id;

        if (mountedRef.current) {
          setCall(latestCall);
          setIncomingCall(null);
          setCallStatus("connecting");
        }

        await createPeer(latestCall.id);

        // Listen before applying the offer and creating the answer.
        subscribeToCall(latestCall.id);
        subscribeToCandidates(latestCall.id);

        await loadExistingCandidates(latestCall.id);

        await peerRef.current.setRemoteDescription(
          new RTCSessionDescription(latestCall.offer),
        );

        await flushCandidates();

        const answer = await peerRef.current.createAnswer();

        await peerRef.current.setLocalDescription(answer);

        await callService.acceptCall(
          latestCall.id,
          peerRef.current.localDescription.toJSON(),
        );
      } catch (err) {
        console.error("Unable to accept audio call:", err);

        setError(
          err.message || "Unable to accept the audio call. Please try again.",
        );

        const callId = activeCallIdRef.current || incoming.id;

        await callService.updateCallStatus(callId, "failed").catch(() => {});

        cleanup();
      } finally {
        startingRef.current = false;
      }
    },
    [
      createPeer,
      subscribeToCall,
      subscribeToCandidates,
      loadExistingCandidates,
      flushCandidates,
      cleanup,
    ],
  );

  const declineCall = useCallback(
    async (incoming) => {
      if (!incoming?.id) return;

      try {
        await callService.updateCallStatus(incoming.id, "declined");
      } catch (err) {
        console.error("Unable to decline call:", err);
        setError(err.message || "Unable to decline the call.");
      } finally {
        cleanup();
      }
    },
    [cleanup],
  );

  const hangUp = useCallback(async () => {
    const callId = activeCallIdRef.current;

    try {
      if (callId) {
        await callService.updateCallStatus(callId, "ended");
      }
    } catch (err) {
      console.error("Unable to end call:", err);
      setError(err.message || "Unable to end the call.");
    } finally {
      cleanup();
    }
  }, [cleanup]);

  const toggleMute = useCallback(() => {
    const tracks = streamRef.current?.getAudioTracks() || [];

    if (!tracks.length) return;

    const nextMuted = !muted;

    tracks.forEach((track) => {
      track.enabled = !nextMuted;
    });

    setMuted(nextMuted);
  }, [muted]);

  // Listen for incoming calls and recover ringing calls after a page refresh.
  useEffect(() => {
    mountedRef.current = true;

    if (!userId) return undefined;

    const incomingChannel = callService.subscribeToIncomingCalls(
      userId,
      (payload) => {
        const newCall = payload.new;

        if (
          newCall?.status === "ringing" &&
          (!newCall.expires_at ||
            new Date(newCall.expires_at).getTime() > Date.now())
        ) {
          setIncomingCall(newCall);
        }
      },
    );

    channelsRef.current.push(incomingChannel);

    async function recoverIncomingCall() {
      const { data, error: queryError } = await supabase
        .from("audio_calls")
        .select("*")
        .eq("callee_id", userId)
        .eq("status", "ringing")
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (queryError) {
        console.error("Unable to check incoming calls:", {
          message: queryError.message,
          details: queryError.details,
          hint: queryError.hint,
          code: queryError.code,
        });
        return;
      }

      if (data && mountedRef.current) {
        setIncomingCall((current) => current || data);
      }
    }

    recoverIncomingCall();

    return () => {
      mountedRef.current = false;

      channelsRef.current.forEach((channel) => {
        supabase.removeChannel(channel);
      });

      channelsRef.current = [];

      if (peerRef.current) {
        peerRef.current.close();
        peerRef.current = null;
      }

      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;

      if (remoteAudioRef.current) {
        remoteAudioRef.current.pause();
        remoteAudioRef.current.srcObject = null;
        remoteAudioRef.current = null;
      }

      pendingCandidatesRef.current = [];
      processedCandidatesRef.current.clear();
      remoteDescriptionReadyRef.current = false;
      activeCallIdRef.current = null;
      startingRef.current = false;
    };
  }, [userId]);

  // Mark unanswered incoming calls as missed after their expiry time.
  useEffect(() => {
    if (!incomingCall?.expires_at) return undefined;

    const remaining = new Date(incomingCall.expires_at).getTime() - Date.now();

    const timeout = setTimeout(
      async () => {
        try {
          const latestCall = await callService.getCall(incomingCall.id);

          if (latestCall.status === "ringing") {
            await callService.updateCallStatus(incomingCall.id, "missed");
          }
        } catch (err) {
          console.error("Unable to update missed call:", {
            message: err.message,
            details: err.details,
            hint: err.hint,
            code: err.code,
          });
        }

        setIncomingCall((current) =>
          current?.id === incomingCall.id ? null : current,
        );
      },
      Math.max(0, remaining) + 1000,
    );

    return () => clearTimeout(timeout);
  }, [incomingCall]);

  return {
    call,
    callStatus,
    incomingCall,
    muted,
    error,
    startCall,
    acceptCall,
    declineCall,
    hangUp,
    toggleMute,
  };
}
