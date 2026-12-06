import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  LoaderCircle,
  MessageCircle,
  Mic,
  Phone,
  PhoneMissed,
  PhoneOutgoing,
  Search,
  Send,
  Gamepad2,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useConversations } from "../hooks/useConversations";
import { useMessages } from "../hooks/useMessages";
import { useAudioCall } from "../hooks/useAudioCall";

import { supabase } from "../lib/supabase";

import VoiceRecorder from "../components/messages/VoiceRecorder";
import VoiceNotePlayer from "../components/messages/VoiceNotePlayer";
import AudioCallModal from "../components/messages/AudioCallModal";

const NEAR_BOTTOM_PX = 120;

function getName(profile) {
  return profile?.display_name || profile?.username || "Campus Gamer";
}

function sameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

// Relative label for the inbox: time today, "Yesterday", weekday this week, date otherwise.
function formatListTime(date) {
  if (!date) return "";

  const value = new Date(date);
  const now = new Date();

  if (sameDay(value, now)) {
    return value.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (sameDay(value, yesterday)) return "Yesterday";

  const daysAgo = (now - value) / 86400000;

  if (daysAgo < 7) {
    return value.toLocaleDateString([], { weekday: "short" });
  }

  return value.toLocaleDateString([], { day: "numeric", month: "short" });
}

function formatTime(date) {
  if (!date) return "";

  return new Date(date).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDayDivider(date) {
  const value = new Date(date);
  const now = new Date();

  if (sameDay(value, now)) return "Today";

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (sameDay(value, yesterday)) return "Yesterday";

  return value.toLocaleDateString([], {
    weekday: "long",
    day: "numeric",
    month: "short",
  });
}

function formatCallDuration(start, end) {
  if (!start || !end) return null;

  const seconds = Math.max(
    0,
    Math.floor((new Date(end).getTime() - new Date(start).getTime()) / 1000),
  );

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function getCallDetails(item, userId) {
  const isOutgoing = item.caller_id === userId;

  const expired =
    item.status === "ringing" &&
    item.expires_at &&
    new Date(item.expires_at).getTime() <= Date.now();

  const isMissed = item.status === "missed" || expired;

  if (isMissed) {
    return {
      title: isOutgoing ? "No answer" : "Missed call",
      description: isOutgoing ? "Outgoing call" : "Incoming call",
      tone: "missed",
      icon: PhoneMissed,
    };
  }

  if (item.status === "declined") {
    return {
      title: isOutgoing ? "Call declined" : "Declined call",
      description: isOutgoing ? "Outgoing call" : "Incoming call",
      tone: "missed",
      icon: PhoneMissed,
    };
  }

  if (item.status === "failed") {
    return {
      title: "Call failed",
      description: isOutgoing ? "Outgoing call" : "Incoming call",
      tone: "muted",
      icon: PhoneMissed,
    };
  }

  if (item.status === "ended" && item.answered_at) {
    return {
      title: "Voice call",
      description: isOutgoing ? "Outgoing call" : "Incoming call",
      tone: "success",
      icon: isOutgoing ? PhoneOutgoing : Phone,
      duration: formatCallDuration(item.answered_at, item.ended_at),
    };
  }

  if (item.status === "accepted") {
    return {
      title: "Voice call",
      description: isOutgoing
        ? "Outgoing call · In progress"
        : "Incoming call · In progress",
      tone: "success",
      icon: Phone,
    };
  }

  return {
    title: "Voice call",
    description: isOutgoing ? "Outgoing call" : "Incoming call",
    tone: "neutral",
    icon: Phone,
  };
}

const toneClasses = {
  missed: {
    row: "border-red-500/25 bg-red-500/[0.06]",
    icon: "bg-red-500/15 text-red-400",
    title: "text-red-400",
  },
  success: {
    row: "border-border bg-surface-elevated/60",
    icon: "bg-emerald-500/10 text-emerald-400",
    title: "text-text-primary",
  },
  neutral: {
    row: "border-border bg-surface-elevated/60",
    icon: "bg-primary/10 text-primary",
    title: "text-text-primary",
  },
  muted: {
    row: "border-border bg-surface-elevated/60",
    icon: "bg-surface text-text-muted",
    title: "text-text-secondary",
  },
};

function CallHistoryItem({ item, userId }) {
  const details = getCallDetails(item, userId);
  const tone = toneClasses[details.tone];
  const Icon = details.icon;

  return (
    <div className="flex justify-center py-1">
      <div
        role="status"
        aria-label={`${details.title}. ${details.description}${
          details.duration ? `, ${details.duration}` : ""
        }`}
        className={`flex w-full max-w-[320px] items-center gap-3 rounded-xl border px-3.5 py-2.5 ${tone.row}`}
      >
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tone.icon}`}
        >
          <Icon size={17} aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1">
          <p className={`text-[13px] font-semibold ${tone.title}`}>
            {details.title}
          </p>

          <p className="mt-0.5 truncate text-[11px] text-text-secondary">
            {details.description}
            {details.duration ? ` · ${details.duration}` : ""}
          </p>
        </div>

        <span className="shrink-0 text-[11px] tabular-nums text-text-muted">
          {formatTime(item.created_at)}
        </span>
      </div>
    </div>
  );
}

function Avatar({ profile, size = "h-11 w-11" }) {
  if (profile?.avatar_url) {
    return (
      <img
        src={profile.avatar_url}
        alt=""
        className={`${size} shrink-0 rounded-full object-cover ring-1 ring-white/10`}
      />
    );
  }

  return (
    <div
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500/25 to-blue-500/20 text-violet-300 ring-1 ring-white/10`}
    >
      <Gamepad2 size={18} aria-hidden="true" />
    </div>
  );
}

function ConversationList({
  conversations,
  selectedId,
  onSelect,
  search,
  setSearch,
  loading,
}) {
  const filtered = conversations.filter((conversation) =>
    getName(conversation.otherUser)
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <aside
      className={`min-h-0 min-w-0 flex-col border-r border-border bg-background/30 ${
        selectedId ? "hidden md:flex" : "flex"
      }`}
    >
      <div className="shrink-0 px-4 pb-4 pt-5 sm:px-5">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold tracking-tight text-text-primary">
            Messages
          </h1>
        </div>

        <label className="mt-4 flex items-center gap-2 rounded-xl border border-border bg-background/80 px-3 py-2.5 transition-colors focus-within:border-primary/60">
          <Search size={16} className="shrink-0 text-text-muted" aria-hidden="true" />
          <span className="sr-only">Search conversations</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search conversations"
            className="min-w-0 w-full bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
          />
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {loading ? (
          <div className="flex justify-center py-12">
            <LoaderCircle className="animate-spin text-primary" aria-label="Loading conversations" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
              <MessageCircle size={22} className="text-primary" aria-hidden="true" />
            </div>

            <p className="mt-4 text-sm font-semibold text-text-primary">
              {search ? "No matches" : "No conversations yet"}
            </p>

            <p className="mx-auto mt-2 max-w-[230px] text-xs leading-relaxed text-text-secondary">
              {search
                ? "Try a different name."
                : "Accept a challenge to unlock private messaging with another player."}
            </p>
          </div>
        ) : (
          <ul className="space-y-0.5">
            {filtered.map((conversation) => {
              const profile = conversation.otherUser;
              const name = getName(profile);
              const lastMessage = conversation.lastMessage;
              const isSelected = selectedId === conversation.id;
              const hasUnread = conversation.unreadCount > 0;

              return (
                <li key={conversation.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(conversation)}
                    aria-current={isSelected ? "true" : undefined}
                    className={`group flex w-full min-w-0 items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors ${
                      isSelected
                        ? "bg-primary/12 ring-1 ring-primary/25"
                        : "hover:bg-surface-elevated/70"
                    }`}
                  >
                    <Avatar profile={profile} />

                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-baseline justify-between gap-2">
                        <p
                          className={`truncate text-sm ${
                            hasUnread
                              ? "font-bold text-text-primary"
                              : "font-semibold text-text-primary"
                          }`}
                        >
                          {name}
                        </p>

                        <span
                          className={`shrink-0 text-[11px] tabular-nums ${
                            hasUnread ? "text-primary" : "text-text-muted"
                          }`}
                        >
                          {formatListTime(lastMessage?.created_at)}
                        </span>
                      </div>

                      <div className="mt-0.5 flex min-w-0 items-center justify-between gap-2">
                        <p
                          className={`flex min-w-0 items-center gap-1 truncate text-[13px] ${
                            hasUnread ? "text-text-primary" : "text-text-secondary"
                          }`}
                        >
                          {lastMessage?.message_type === "audio" ? (
                            <>
                              <Mic size={13} className="shrink-0" aria-hidden="true" />
                              <span>Voice note</span>
                            </>
                          ) : (
                            lastMessage?.content || "Start a conversation"
                          )}
                        </p>

                        {hasUnread && (
                          <span
                            aria-label={`${conversation.unreadCount} unread`}
                            className="flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-white"
                          >
                            {conversation.unreadCount > 99
                              ? "99+"
                              : conversation.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}

function StatusTick({ isRead }) {
  if (isRead) {
    return (
      <CheckCheck
        size={14}
        className="text-cyan-300"
        aria-label="Read"
      />
    );
  }

  return <Check size={14} className="text-white/60" aria-label="Sent" />;
}

// Groups consecutive messages from the same sender within a day.
function isSameGroup(prev, current) {
  if (!prev || !current) return false;
  if (prev.timelineType !== "message" || current.timelineType !== "message") {
    return false;
  }
  if (prev.sender_id !== current.sender_id) return false;

  const gap =
    new Date(current.created_at).getTime() - new Date(prev.created_at).getTime();

  return gap < 5 * 60 * 1000 && sameDay(new Date(prev.created_at), new Date(current.created_at));
}

function ChatWindow({
  conversation,
  userId,
  onBack,
  refreshConversations,
  callStatus,
  incomingCall,
  startCall,
}) {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [callHistory, setCallHistory] = useState([]);

  const scrollRef = useRef(null);
  const bottomRef = useRef(null);
  const nearBottomRef = useRef(true);
  const initialScrollRef = useRef(true);

  const { messages, loading, error, sendMessage, sendVoiceNote } = useMessages(
    conversation?.id,
    userId,
  );

  const profile = conversation?.otherUser;

  // Load saved calls and listen for call changes in this conversation.
  useEffect(() => {
    if (!conversation?.id) return;

    let active = true;

    async function loadCallHistory() {
      const { data, error: historyError } = await supabase
        .from("audio_calls")
        .select("*")
        .eq("conversation_id", conversation.id)
        .order("created_at", { ascending: true });

      if (historyError) {
        console.error("Unable to load call history:", {
          message: historyError.message,
          details: historyError.details,
          hint: historyError.hint,
          code: historyError.code,
        });
        return;
      }

      if (active) {
        setCallHistory(data || []);
      }
    }

    loadCallHistory();

    const channel = supabase
      .channel(`chat-call-history:${conversation.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "audio_calls",
          filter: `conversation_id=eq.${conversation.id}`,
        },
        (payload) => {
          if (!active) return;

          if (payload.eventType === "INSERT") {
            setCallHistory((previous) => {
              if (previous.some((item) => item.id === payload.new.id)) {
                return previous.map((item) =>
                  item.id === payload.new.id ? payload.new : item,
                );
              }

              return [...previous, payload.new].sort(
                (a, b) =>
                  new Date(a.created_at).getTime() -
                  new Date(b.created_at).getTime(),
              );
            });
          }

          if (payload.eventType === "UPDATE") {
            setCallHistory((previous) =>
              previous.map((item) =>
                item.id === payload.new.id ? payload.new : item,
              ),
            );
          }

          if (payload.eventType === "DELETE") {
            setCallHistory((previous) =>
              previous.filter((item) => item.id !== payload.old.id),
            );
          }
        },
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [conversation?.id]);

  // Combine messages and calls into one chronological timeline.
  const timeline = useMemo(() => {
    const combined = [
      ...messages.map((item) => ({ ...item, timelineType: "message" })),
      ...callHistory.map((item) => ({ ...item, timelineType: "call" })),
    ];

    return combined.sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );
  }, [messages, callHistory]);

  // Track whether the reader is near the bottom so new messages do not
  // pull them away from older content they are reading.
  function handleScroll() {
    const node = scrollRef.current;
    if (!node) return;

    const distance = node.scrollHeight - node.scrollTop - node.clientHeight;
    nearBottomRef.current = distance < NEAR_BOTTOM_PX;
  }

  // Jump to the latest message on first open; afterwards only follow new
  // content when the reader is already near the bottom.
  useEffect(() => {
    if (loading) return;

    if (initialScrollRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: "auto" });
      initialScrollRef.current = false;
      return;
    }

    if (nearBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [timeline, loading]);

  async function handleSend(event) {
    event.preventDefault();

    const content = message.trim();

    if (!content || sending) return;

    try {
      setSending(true);
      setSendError("");

      await sendMessage(content);

      setMessage("");
      nearBottomRef.current = true;
      await refreshConversations();
    } catch (err) {
      setSendError(err.message || "Message could not be sent. Try again.");
    } finally {
      setSending(false);
    }
  }

  async function handleVoiceNoteSend(audioBlob, durationMs) {
    await sendVoiceNote(audioBlob, durationMs);
    nearBottomRef.current = true;
    await refreshConversations();
  }

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-surface/80 px-3 py-3 backdrop-blur-sm sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="shrink-0 rounded-lg p-1.5 text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary md:hidden"
            aria-label="Back to conversations"
          >
            <ArrowLeft size={20} />
          </button>

          <Avatar profile={profile} size="h-10 w-10" />

          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-text-primary">
              {getName(profile)}
            </h2>

            {profile?.school ? (
              <p className="truncate text-xs text-text-secondary">
                {profile.school}
              </p>
            ) : (
              <p className="text-xs text-text-muted">Private conversation</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => startCall(conversation.id, profile?.id)}
          disabled={
            !profile?.id || callStatus !== "idle" || Boolean(incomingCall)
          }
          className="flex shrink-0 items-center gap-2 rounded-xl border border-primary/25 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Start audio call"
          title="Start audio call"
        >
          <Phone size={15} aria-hidden="true" />
          <span className="hidden sm:inline">Call</span>
        </button>
      </header>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-6"
      >
        {loading && timeline.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <LoaderCircle className="animate-spin text-primary" aria-label="Loading messages" />
          </div>
        ) : error ? (
          <div className="flex h-full items-center justify-center">
            <p className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-center text-sm text-red-300">
              {error}
            </p>
          </div>
        ) : timeline.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
              <MessageCircle size={24} className="text-primary" aria-hidden="true" />
            </div>

            <p className="mt-4 text-sm font-semibold text-text-primary">
              Say hello
            </p>

            <p className="mt-1 text-xs text-text-secondary">
              Your conversation with {getName(profile)} starts here.
            </p>
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col">
            {timeline.map((item, index) => {
              const previous = timeline[index - 1];
              const dayChanged =
                !previous ||
                !sameDay(new Date(previous.created_at), new Date(item.created_at));

              const showDivider = dayChanged;

              if (item.timelineType === "call") {
                return (
                  <div key={`call-${item.id}`}>
                    {showDivider && <DayDivider date={item.created_at} />}
                    <div className="my-2">
                      <CallHistoryItem item={item} userId={userId} />
                    </div>
                  </div>
                );
              }

              const isMine = item.sender_id === userId;
              const isAudio = item.message_type === "audio";
              const groupedWithPrevious = isSameGroup(previous, item);
              const next = timeline[index + 1];
              const isLastInGroup = !isSameGroup(item, next);

              return (
                <div key={`message-${item.id}`}>
                  {showDivider && <DayDivider date={item.created_at} />}

                  <div
                    className={`flex min-w-0 ${
                      isMine ? "justify-end" : "justify-start"
                    } ${groupedWithPrevious ? "mt-0.5" : "mt-3"}`}
                  >
                    <div
                      className={`flex max-w-[85%] flex-col sm:max-w-[72%] ${
                        isMine ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`min-w-0 px-3.5 py-2.5 shadow-sm ${
                          isMine
                            ? "bg-gradient-to-br from-violet-600 to-indigo-600 text-white"
                            : "border border-white/[0.06] bg-surface-elevated text-text-primary"
                        } ${bubbleRadius(isMine, groupedWithPrevious, isLastInGroup)}`}
                      >
                        {isAudio ? (
                          <VoiceNotePlayer
                            audioUrl={item.audio_url}
                            durationMs={item.audio_duration_ms}
                            isMine={isMine}
                          />
                        ) : (
                          <p className="whitespace-pre-wrap break-words text-[14px] leading-[1.45]">
                            {item.content}
                          </p>
                        )}
                      </div>

                      {isLastInGroup && (
                        <div
                          className={`mt-1 flex items-center gap-1 px-1 text-[10px] tabular-nums ${
                            isMine ? "text-text-muted" : "text-text-muted"
                          }`}
                        >
                          <span>{formatTime(item.created_at)}</span>
                          {isMine && <StatusTick isRead={Boolean(item.read_at)} />}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {sendError && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-red-500/20 bg-red-500/5 px-4 py-2">
          <p className="text-xs text-red-300">{sendError}</p>
          <button
            type="button"
            onClick={() => setSendError("")}
            className="text-xs font-semibold text-red-300 hover:text-red-200"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="shrink-0 border-t border-border bg-surface/80 px-3 py-3 backdrop-blur-sm sm:px-4">
        <div className="mx-auto flex w-full max-w-3xl items-end gap-2">
          <form
            onSubmit={handleSend}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl border border-border bg-background/80 pl-4 pr-1.5 transition-colors focus-within:border-primary/60"
          >
            <input
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Write a message"
              maxLength={5000}
              aria-label="Message"
              className="min-w-0 flex-1 bg-transparent py-3 text-sm text-text-primary outline-none placeholder:text-text-muted"
            />

            <button
              type="submit"
              disabled={!message.trim() || sending}
              className="my-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-md shadow-violet-900/30 transition-all hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-surface-elevated disabled:text-text-muted disabled:shadow-none"
              aria-label="Send message"
            >
              {sending ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Send size={17} />
              )}
            </button>
          </form>

          <VoiceRecorder onSend={handleVoiceNoteSend} disabled={sending} />
        </div>
      </div>
    </section>
  );
}

// Sharp on the side where the bubble joins its group, rounded elsewhere.
function bubbleRadius(isMine, grouped, lastInGroup) {
  const base = "rounded-2xl";

  if (isMine) {
    if (grouped && lastInGroup) return "rounded-2xl rounded-tr-md";
    if (grouped) return "rounded-2xl rounded-tr-md rounded-br-md";
    if (lastInGroup) return "rounded-2xl rounded-br-md";
    return base;
  }

  if (grouped && lastInGroup) return "rounded-2xl rounded-tl-md";
  if (grouped) return "rounded-2xl rounded-tl-md rounded-bl-md";
  if (lastInGroup) return "rounded-2xl rounded-bl-md";
  return base;
}

function DayDivider({ date }) {
  return (
    <div className="my-4 flex items-center gap-3">
      <div className="h-px flex-1 bg-white/[0.06]" />
      <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-text-muted">
        {formatDayDivider(date)}
      </span>
      <div className="h-px flex-1 bg-white/[0.06]" />
    </div>
  );
}

export default function Messages() {
  const { user } = useAuth();

  const {
    call,
    callStatus,
    incomingCall,
    muted,
    error: callError,
    startCall,
    acceptCall,
    declineCall,
    hangUp,
    toggleMute,
  } = useAudioCall(user?.id);

  const { conversations, loading, error, refreshConversations } =
    useConversations(user?.id);

  const [selectedConversation, setSelectedConversation] = useState(null);
  const [search, setSearch] = useState("");

  const [searchParams, setSearchParams] = useSearchParams();

  const requestedConversationId = searchParams.get("conversation");

  const activeConversation = useMemo(
    () =>
      conversations.find((item) => item.id === selectedConversation?.id) ||
      null,
    [conversations, selectedConversation],
  );

  const callConversation = useMemo(() => {
    const conversationId =
      incomingCall?.conversation_id || call?.conversation_id;

    if (!conversationId) return null;

    return conversations.find((item) => item.id === conversationId) || null;
  }, [conversations, incomingCall, call]);

  useEffect(() => {
    if (!requestedConversationId || loading) return;

    const targetConversation = conversations.find(
      (conversation) => conversation.id === requestedConversationId,
    );

    if (targetConversation) {
      setSelectedConversation(targetConversation);
    }

    const updatedParams = new URLSearchParams(searchParams);
    updatedParams.delete("conversation");

    setSearchParams(updatedParams, { replace: true });
  }, [
    requestedConversationId,
    loading,
    conversations,
    searchParams,
    setSearchParams,
  ]);

  return (
    <div className="flex h-[calc(100dvh-13rem)] min-h-[360px] max-h-[850px] min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl shadow-black/30 md:h-[calc(100vh-11rem)] md:min-h-[500px]">
      <div className="grid min-h-0 min-w-0 flex-1 md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[340px_minmax(0,1fr)]">
        <ConversationList
          conversations={conversations}
          selectedId={selectedConversation?.id}
          onSelect={setSelectedConversation}
          search={search}
          setSearch={setSearch}
          loading={loading}
        />

        <div
          className={`min-h-0 min-w-0 flex-col ${
            selectedConversation ? "flex" : "hidden md:flex"
          }`}
        >
          {activeConversation && user?.id ? (
            <ChatWindow
              key={activeConversation.id}
              conversation={activeConversation}
              userId={user.id}
              onBack={() => setSelectedConversation(null)}
              refreshConversations={refreshConversations}
              callStatus={callStatus}
              incomingCall={incomingCall}
              startCall={startCall}
            />
          ) : (
            <div className="flex h-full min-h-0 flex-col items-center justify-center p-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10">
                <MessageCircle size={28} className="text-primary" aria-hidden="true" />
              </div>

              <h2 className="mt-5 text-base font-semibold text-text-primary">
                Your gaming conversations
              </h2>

              <p className="mt-2 max-w-xs text-sm leading-relaxed text-text-secondary">
                Select a conversation to start chatting. Conversations open
                after a challenge is accepted.
              </p>
            </div>
          )}
        </div>
      </div>

      {error && (
        <p className="shrink-0 border-t border-border px-4 py-2 text-xs text-red-300">
          {error}
        </p>
      )}

      <AudioCallModal
        call={call}
        incomingCall={incomingCall}
        callStatus={callStatus}
        muted={muted}
        profile={callConversation?.otherUser}
        incomingProfile={callConversation?.otherUser}
        error={callError}
        onAccept={() => acceptCall(incomingCall)}
        onDecline={() => declineCall(incomingCall)}
        onHangUp={hangUp}
        onToggleMute={toggleMute}
      />
    </div>
  );
}