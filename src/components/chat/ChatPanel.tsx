"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useUser } from "@/stores/user-store";
import Link from "next/link";
import { useChat } from "@/stores/chat-store";
import { cn } from "@/lib/utils";
import {
  Send, Users, Settings, Smile, Eye, MessageSquare,
  Flag, Trash2, CornerDownLeft, X, AtSign,
} from "lucide-react";
import { ChatMessage } from "@/types";
import ChatUsersDrawer from "./ChatUsersDrawer";

// ── helpers ───────────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  "bg-ruby-600", "bg-azure-600", "bg-emerald-600", "bg-amethyst-600",
  "bg-sapphire-600", "bg-copper-600", "bg-forest-600", "bg-midnight-500",
];
const USER_COLORS = [
  "text-ruby-400", "text-azure-400", "text-emerald-400", "text-golden-400",
  "text-amethyst-400", "text-topaz-400", "text-sapphire-400", "text-diamond-500",
];

function hashId(id: string) {
  return id.split("").reduce((a, b) => a + b.charCodeAt(0), 0);
}
const getAvatarColor = (id: string) => AVATAR_COLORS[hashId(id) % AVATAR_COLORS.length];
const getUserColor   = (id: string) => USER_COLORS[hashId(id) % USER_COLORS.length];

function formatTime(date: Date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// extract @mentions from message text → list of usernames
function extractMentions(text: string): string[] {
  return (text.match(/@(\w+)/g) ?? []).map(m => m.slice(1));
}

// ── sub-components ────────────────────────────────────────────────────────────

interface ReplyPreviewProps {
  msg: ChatMessage;
  onClear: () => void;
}
function ReplyPreview({ msg, onClear }: ReplyPreviewProps) {
  return (
    <div className="flex items-start gap-2 px-3 py-2 bg-slate-900 border-b border-slate-700 border-l-2 border-l-azure-500">
      <CornerDownLeft className="w-3.5 h-3.5 text-azure-400 mt-0.5 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <span className="text-[10px] text-azure-400 font-semibold">Replying to {msg.username}</span>
        <p className="text-[11px] text-slate-400 truncate mt-0.5">{msg.content}</p>
      </div>
      <button onClick={onClear} className="flex-shrink-0 p-0.5 text-slate-500 hover:text-white transition-colors">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

interface MentionDropdownProps {
  suggestions: string[];
  onSelect: (username: string) => void;
}
function MentionDropdown({ suggestions, onSelect }: MentionDropdownProps) {
  if (suggestions.length === 0) return null;
  return (
    <div className="absolute bottom-full left-0 right-0 mb-1 bg-slate-900 border border-slate-700 max-h-40 overflow-y-auto z-10 shadow-lg">
      {suggestions.map(username => (
        <button
          key={username}
          onClick={() => onSelect(username)}
          className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 hover:text-white transition-colors text-left"
        >
          <AtSign className="w-3 h-3 text-azure-400" />
          {username}
        </button>
      ))}
    </div>
  );
}

// ── main component ────────────────────────────────────────────────────────────

const ChatPanel = () => {
  const { state } = useUser();
  const user = state.currentUser;
  const isAuthenticated = state.isAuthenticated;
  const isModerator = !!(user && (
    user.role === "moderator" || user.role === "admin" || user.role === "owner"
  ));

  const { state: chatState, sendMessage, removeMessage, resetUnreadCount } = useChat();

  const [message, setMessage]       = useState("");
  const [isTyping, setIsTyping]     = useState(false);
  const [hasInitialLoad, setHasInitialLoad] = useState(false);
  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [replyTo, setReplyTo]       = useState<ChatMessage | null>(null);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("inappropriate");
  const [mentionSearch, setMentionSearch] = useState("");
  const [activeUsernames, setActiveUsernames] = useState<string[]>([]);

  const messagesEndRef       = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef             = useRef<HTMLInputElement>(null);
  const panelRef             = useRef<HTMLDivElement>(null);

  // ── scroll helpers ──────────────────────────────────────────────────────────
  const isAtBottom = () => {
    if (!messagesContainerRef.current) return true;
    const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
    return scrollTop + clientHeight >= scrollHeight - 10;
  };

  const handleScroll = () => {
    if (!hasInitialLoad) return;
    setIsUserScrolling(!isAtBottom());
  };

  useEffect(() => {
    if (hasInitialLoad && chatState.messages.length > 0 && messagesContainerRef.current && !isUserScrolling) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [chatState.messages.length, hasInitialLoad, isUserScrolling]);

  useEffect(() => {
    if (chatState.messages.length > 0 && !hasInitialLoad) {
      setTimeout(() => setHasInitialLoad(true), 500);
    }
  }, [chatState.messages.length, hasInitialLoad]);

  useEffect(() => { resetUnreadCount(); }, [resetUnreadCount]);

  // ── active usernames for @mention autocomplete ──────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`/api/chat/users?roomId=${chatState.roomId ?? "main"}`);
        if (res.ok) {
          const data = await res.json() as { success: boolean; users?: { username: string }[] };
          if (data.success && data.users) {
            setActiveUsernames(data.users.map(u => u.username));
          }
        }
      } catch { /* non-fatal */ }
    };
    load();
    const interval = setInterval(load, 60000);
    return () => clearInterval(interval);
  }, [chatState.roomId]);

  // ── @mention input handling ─────────────────────────────────────────────────
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setMessage(val);

    // detect trailing @word
    const match = val.match(/@(\w*)$/);
    if (match) {
      setMentionSearch(match[1] ?? "");
    } else {
      setMentionSearch("");
    }
  };

  const mentionSuggestions = mentionSearch !== "" || message.endsWith("@")
    ? activeUsernames.filter(u =>
        u.toLowerCase().startsWith(mentionSearch.toLowerCase()) &&
        u !== user?.username
      ).slice(0, 6)
    : [];

  const handleSelectMention = (username: string) => {
    setMessage(prev => prev.replace(/@(\w*)$/, `@${username} `));
    setMentionSearch("");
    inputRef.current?.focus();
  };

  // ── send message ────────────────────────────────────────────────────────────
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !user || !isAuthenticated) return;

    const content = message.trim();
    const mentions = extractMentions(content);
    setMessage("");
    setMentionSearch("");
    setIsTyping(true);

    try {
      const success = await sendMessage(content, {
        replyTo: replyTo?.id,
        mentions,
      });
      if (success) {
        setReplyTo(null);
        setIsUserScrolling(false);
        setTimeout(() => {
          if (messagesContainerRef.current) {
            messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
          }
        }, 100);
      } else {
        setMessage(content);
      }
    } catch {
      setMessage(content);
    } finally {
      setIsTyping(false);
      inputRef.current?.focus();
    }
  };

  // ── moderation: delete message ──────────────────────────────────────────────
  const handleDeleteMessage = useCallback(async (msgId: string) => {
    const token = localStorage.getItem("authToken");
    if (!token || !isModerator) return;
    try {
      const res = await fetch("/api/chat/moderation", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ action: "message.delete", targetType: "message", targetId: msgId }),
      });
      if (res.ok) removeMessage(msgId);
    } catch { /* non-fatal */ }
  }, [isModerator, removeMessage]);

  // ── report message ──────────────────────────────────────────────────────────
  const handleReport = useCallback(async (msg: ChatMessage) => {
    const token = localStorage.getItem("authToken");
    if (!token) return;
    try {
      await fetch("/api/chat/report", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({
          messageId: msg.id,
          messageContent: msg.content,
          messageAuthorId: msg.userId,
          reason: reportReason,
        }),
      });
    } finally {
      setReportingId(null);
    }
  }, [reportReason]);

  // ── render reply header inside a message ────────────────────────────────────
  const renderReplyContext = (msg: ChatMessage) => {
    if (!msg.replyTo) return null;
    const parent = chatState.messages.find(m => m.id === msg.replyTo);
    if (!parent) return null;
    return (
      <div className="flex items-center gap-1 mb-1 pl-1 border-l-2 border-slate-600">
        <CornerDownLeft className="w-2.5 h-2.5 text-slate-500 flex-shrink-0" />
        <span className="text-[10px] text-slate-500 truncate">
          <span className="text-slate-400 font-semibold">{parent.username}</span>: {parent.content}
        </span>
      </div>
    );
  };

  // ── render mentions inside content ──────────────────────────────────────────
  const renderContent = (content: string) => {
    const parts = content.split(/(@\w+)/g);
    return parts.map((part, i) =>
      /^@\w+$/.test(part) ? (
        <span key={i} className="text-azure-400 font-semibold">{part}</span>
      ) : (
        <span key={i}>{part}</span>
      )
    );
  };

  return (
    <div ref={panelRef} className="flex flex-col h-full max-h-[calc(100vh-4rem)] min-h-[calc(100vh-4rem)] bg-slate-950 border-l border-slate-800 relative overflow-hidden">

      {/* Users Drawer */}
      <ChatUsersDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        roomId={chatState.roomId ?? "main"}
        currentUserId={user?.id ?? null}
        isModerator={isModerator}
      />

      {/* Header */}
      <div className="flex-shrink-0 z-10">
        <div className="h-0.5 bg-gradient-to-r from-untele via-untele/60 to-transparent" />
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            {/* Users drawer toggle */}
            <button
              onClick={() => setDrawerOpen(prev => !prev)}
              className={cn(
                "p-1 -ml-1 transition-colors",
                drawerOpen ? "text-azure-400" : "text-slate-400 hover:text-slate-100"
              )}
              title="Show chatters"
            >
              <Users className="w-4 h-4" />
            </button>
            <MessageSquare className="w-4 h-4 text-untele" />
            <h2 className="text-sm font-black uppercase tracking-widest text-white">
              Live Chat
            </h2>
            <div className={cn(
              "w-1.5 h-1.5",
              chatState.isConnected
                ? "bg-emerald-400 shadow-[0_0_6px_theme(colors.emerald.400)]"
                : "bg-slate-500"
            )} />
          </div>

          <div className="flex items-center gap-3">
            <div
              className="flex items-center gap-1 text-slate-300 hover:text-slate-100 transition-colors cursor-help"
              title="Active chatters"
            >
              <Users className="w-3.5 h-3.5 text-azure-400" />
              <span className="text-xs font-medium text-slate-300">{chatState.activeChatters}</span>
            </div>
            <div className="flex items-center gap-1 cursor-help" title="Total viewers">
              <Eye className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-xs font-medium text-slate-300">{chatState.totalViewers}</span>
            </div>
            <Link
              href="/settings"
              className="p-1 text-slate-400 hover:text-slate-100 transition-colors"
              title="Settings"
            >
              <Settings className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5 min-h-0 scrollbar-hide"
      >
        {chatState.messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <MessageSquare className="w-8 h-8 text-slate-500 mb-3" />
            <p className="text-slate-300 text-sm">No messages yet.</p>
            <p className="text-slate-400 text-xs mt-1">Start the conversation!</p>
          </div>
        ) : (
          chatState.messages.map(msg => (
            <div key={msg.id} className="group relative">
              {msg.type === "system" || msg.type === "announcement" ? (
                <div className={cn(
                  "text-center text-xs py-1.5 px-3 rounded",
                  msg.type === "announcement"
                    ? "bg-untele/10 text-untele/80 border border-untele/20"
                    : "bg-slate-900/60 text-slate-500"
                )}>
                  {msg.content}
                </div>
              ) : msg.isDeleted ? (
                <div className="flex items-center gap-2 opacity-40 italic">
                  <div className="w-7 h-7 bg-slate-800 flex items-center justify-center">
                    <Trash2 className="w-3 h-3 text-slate-500" />
                  </div>
                  <p className="text-slate-500 text-xs">Message removed</p>
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  {/* Avatar */}
                  <div className={cn(
                    "flex-shrink-0 w-7 h-7 flex items-center justify-center text-white text-xs font-bold",
                    getAvatarColor(msg.userId)
                  )}>
                    {msg.username.charAt(0).toUpperCase()}
                  </div>

                  <div className="flex-1 min-w-0">
                    {/* Reply context */}
                    {renderReplyContext(msg)}

                    {/* Username + badges */}
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className={cn("font-semibold text-xs", getUserColor(msg.userId))}>
                        {msg.username}
                      </span>
                      {msg.metadata?.isModerator && (
                        <span className="bg-emerald-600/30 text-emerald-400 border border-emerald-600/40 text-[10px] px-1 font-bold">MOD</span>
                      )}
                      {msg.metadata?.isStreamer && (
                        <span className="bg-purple-600/30 text-purple-400 border border-purple-600/40 text-[10px] px-1 font-bold">LIVE</span>
                      )}
                      <span className="text-[10px] text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        {formatTime(msg.timestamp)}
                      </span>
                    </div>

                    {/* Content */}
                    <p className="text-slate-200 text-xs mt-0.5 break-words leading-relaxed">
                      {renderContent(msg.content)}
                    </p>
                  </div>

                  {/* Hover actions */}
                  {isAuthenticated && (
                    <div className="flex-shrink-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {/* Reply */}
                      <button
                        onClick={() => { setReplyTo(msg); inputRef.current?.focus(); }}
                        className="p-1 text-slate-500 hover:text-azure-400 transition-colors"
                        title="Reply"
                      >
                        <CornerDownLeft className="w-3.5 h-3.5" />
                      </button>

                      {/* Report (non-mods, not own message) */}
                      {!isModerator && msg.userId !== user?.id && (
                        <button
                          onClick={() => setReportingId(msg.id)}
                          className="p-1 text-slate-500 hover:text-amber-400 transition-colors"
                          title="Report"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {/* Delete (mods only) */}
                      {isModerator && (
                        <button
                          onClick={() => handleDeleteMessage(msg.id)}
                          className="p-1 text-slate-500 hover:text-red-400 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {/* Report (mods see it too for logging) */}
                      {isModerator && msg.userId !== user?.id && (
                        <button
                          onClick={() => setReportingId(msg.id)}
                          className="p-1 text-slate-500 hover:text-amber-400 transition-colors"
                          title="Flag"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Inline report dialog */}
              {reportingId === msg.id && (
                <div className="mt-1.5 ml-9 p-2.5 bg-slate-900 border border-amber-800/50 rounded">
                  <p className="text-[10px] text-amber-400 font-semibold mb-2">Report this message</p>
                  <select
                    value={reportReason}
                    onChange={e => setReportReason(e.target.value)}
                    className="w-full mb-2 px-2 py-1 bg-slate-800 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-amber-600/60"
                  >
                    <option value="inappropriate">Inappropriate content</option>
                    <option value="harassment">Harassment</option>
                    <option value="spam">Spam</option>
                    <option value="hate_speech">Hate speech</option>
                    <option value="other">Other</option>
                  </select>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => handleReport(msg)}
                      className="flex-1 py-1 bg-amber-700 hover:bg-amber-600 text-white text-[10px] font-bold uppercase tracking-wider transition-colors"
                    >
                      Submit
                    </button>
                    <button
                      onClick={() => setReportingId(null)}
                      className="flex-1 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="flex-shrink-0 border-t border-slate-800">
        {/* Reply preview */}
        {replyTo && <ReplyPreview msg={replyTo} onClear={() => setReplyTo(null)} />}

        <div className="p-3">
          {!isAuthenticated ? (
            <div className="text-center py-4">
              <p className="text-slate-300 text-xs mb-3">Sign in to join the conversation</p>
              <Link href="/login">
                <button className="px-5 py-2 bg-untele hover:bg-red-700 text-white transition-all font-black uppercase tracking-widest text-xs w-full">
                  Sign In
                </button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSendMessage} className="flex gap-2">
              <div className="flex-1 relative">
                {/* @mention dropdown */}
                <MentionDropdown
                  suggestions={mentionSuggestions}
                  onSelect={handleSelectMention}
                />
                <input
                  ref={inputRef}
                  type="text"
                  value={message}
                  onChange={handleInputChange}
                  placeholder={replyTo ? `Reply to ${replyTo.username}…` : "Send a message…"}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-untele/60 focus:ring-1 focus:ring-untele/40 pr-9 transition-colors"
                  maxLength={500}
                  disabled={!chatState.isConnected}
                />
                <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-100 transition-colors">
                  <Smile className="w-4 h-4" />
                </button>
              </div>
              <button
                type="submit"
                disabled={!message.trim() || !chatState.isConnected}
                className="px-3 py-2 bg-untele hover:bg-red-700 disabled:bg-slate-900 disabled:text-slate-600 disabled:cursor-not-allowed text-white transition-all"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}

          {!chatState.isConnected && (
            <p className="mt-2 text-center text-[10px] text-untele/70">Reconnecting…</p>
          )}
          {isTyping && (
            <p className="mt-1.5 text-[10px] text-slate-400 italic">Sending…</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatPanel;
