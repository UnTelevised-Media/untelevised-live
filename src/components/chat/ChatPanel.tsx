"use client";

import { useState, useRef, useEffect } from "react";
import { useUser } from "@/stores/user-store";
import Link from "next/link";
import { useChat } from "@/stores/chat-store";
import { cn } from "@/lib/utils";
import { Send, Users, Settings, Smile, Eye, MessageSquare } from "lucide-react";

const ChatPanel = () => {
  const { state } = useUser();
  const user = state.currentUser;
  const isAuthenticated = state.isAuthenticated;
  const { state: chatState, sendMessage, resetUnreadCount } = useChat();
  const [message, setMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [hasInitialLoad, setHasInitialLoad] = useState(false);
  const [isUserScrolling, setIsUserScrolling] = useState(false);

  const isAtBottom = () => {
    if (!messagesContainerRef.current) { return true; }
    const { scrollTop, scrollHeight, clientHeight } =
      messagesContainerRef.current;
    return scrollTop + clientHeight >= scrollHeight - 10;
  };

  const handleScroll = () => {
    if (!hasInitialLoad) { return; }
    setIsUserScrolling(!isAtBottom());
  };

  useEffect(() => {
    if (
      hasInitialLoad &&
      chatState.messages.length > 0 &&
      messagesContainerRef.current &&
      !isUserScrolling
    ) {
      messagesContainerRef.current.scrollTop =
        messagesContainerRef.current.scrollHeight;
    }
  }, [chatState.messages.length, hasInitialLoad, isUserScrolling]);

  useEffect(() => {
    if (chatState.messages.length > 0 && !hasInitialLoad) {
      setTimeout(() => setHasInitialLoad(true), 500);
    }
  }, [chatState.messages.length, hasInitialLoad]);

  useEffect(() => {
    resetUnreadCount();
  }, [resetUnreadCount]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !user || !isAuthenticated) { return; }

    const messageContent = message.trim();
    setMessage("");
    setIsTyping(true);

    try {
      const success = await sendMessage(messageContent);
      if (success) {
        setIsUserScrolling(false);
        setTimeout(() => {
          if (messagesContainerRef.current) {
            messagesContainerRef.current.scrollTop =
              messagesContainerRef.current.scrollHeight;
          }
        }, 100);
      } else {
        setMessage(messageContent);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setMessage(messageContent);
    } finally {
      setIsTyping(false);
      inputRef.current?.focus();
    }
  };

  const formatTime = (date: Date) =>
    date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const getUserColor = (userId: string) => {
    const colors = [
      "text-ruby-400",
      "text-azure-400",
      "text-emerald-400",
      "text-golden-400",
      "text-amethyst-400",
      "text-topaz-400",
      "text-sapphire-400",
      "text-diamond-500",
    ];
    const hash = userId.split("").reduce((a, b) => a + b.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  const getAvatarColor = (userId: string) => {
    const colors = [
      "bg-ruby-600",
      "bg-azure-600",
      "bg-emerald-600",
      "bg-amethyst-600",
      "bg-sapphire-600",
      "bg-copper-600",
      "bg-forest-600",
      "bg-midnight-500",
    ];
    const hash = userId.split("").reduce((a, b) => a + b.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  return (
    <div className="flex flex-col h-full max-h-[calc(100vh-4rem)] min-h-[calc(100vh-4rem)] bg-slate-950 border-l border-slate-800">
      {/* Header — red accent bar at top */}
      <div className="flex-shrink-0">
        <div className="h-0.5 bg-gradient-to-r from-untele via-untele/60 to-transparent" />
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-4 h-4 text-untele" />
            <h2 className="text-sm font-black uppercase tracking-widest text-white">
              Live Chat
            </h2>
            <div
              className={cn(
                "w-1.5 h-1.5",
                chatState.isConnected
                  ? "bg-emerald-400 shadow-[0_0_6px_theme(colors.emerald.400)]"
                  : "bg-slate-500"
              )}
            />
          </div>

          <div className="flex items-center gap-3">
            <div
              className="flex items-center gap-1 text-slate-300 hover:text-slate-100 transition-colors cursor-help"
              title="Active chatters"
            >
              <Users className="w-3.5 h-3.5 text-azure-400" />
              <span className="text-xs font-medium text-slate-300">
                {chatState.activeChatters}
              </span>
            </div>

            <div
              className="flex items-center gap-1 cursor-help"
              title="Total viewers"
            >
              <Eye className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-xs font-medium text-slate-300">
                {chatState.totalViewers}
              </span>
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
          chatState.messages.map((msg) => (
            <div key={msg.id} className="group">
              {msg.type === "system" || msg.type === "announcement" ? (
                <div
                  className={cn(
                    "text-center text-xs py-1.5 px-3 rounded",
                    msg.type === "announcement"
                      ? "bg-untele/10 text-untele/80 border border-untele/20"
                      : "bg-slate-900/60 text-slate-500"
                  )}
                >
                  {msg.content}
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  <div
                    className={cn(
                      "flex-shrink-0 w-7 h-7 flex items-center justify-center text-white text-xs font-bold",
                      getAvatarColor(msg.userId)
                    )}
                  >
                    {msg.username.charAt(0).toUpperCase()}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span
                        className={cn(
                          "font-semibold text-xs",
                          getUserColor(msg.userId)
                        )}
                      >
                        {msg.username}
                      </span>

                      {msg.metadata?.isModerator && (
                        <span className="bg-emerald-600/30 text-emerald-400 border border-emerald-600/40 text-[10px] px-1 font-bold">
                          MOD
                        </span>
                      )}

                      {msg.metadata?.isStreamer && (
                        <span className="bg-purple-600/30 text-purple-400 border border-purple-600/40 text-[10px] px-1 font-bold">
                          LIVE
                        </span>
                      )}

                      <span className="text-[10px] text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        {formatTime(msg.timestamp)}
                      </span>
                    </div>

                    <p className="text-slate-200 text-xs mt-0.5 break-words leading-relaxed">
                      {msg.content}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="flex-shrink-0 border-t border-slate-800 p-3">
        {!isAuthenticated ? (
          <div className="text-center py-4">
            <p className="text-slate-300 text-xs mb-3">
              Sign in to join the conversation
            </p>
            <Link href="/login">
              <button className="px-5 py-2 bg-untele hover:bg-red-700 text-white transition-all font-black uppercase tracking-widest text-xs w-full">
                Sign In
              </button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <div className="flex-1 relative">
              <input
                ref={inputRef}
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Send a message…"
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-untele/60 focus:ring-1 focus:ring-untele/40 pr-9 transition-colors"
                maxLength={500}
                disabled={!chatState.isConnected}
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-100 transition-colors"
              >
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
          <p className="mt-2 text-center text-[10px] text-untele/70">
            Reconnecting…
          </p>
        )}

        {isTyping && (
          <p className="mt-1.5 text-[10px] text-slate-400 italic">
            Sending…
          </p>
        )}
      </div>
    </div>
  );
};

export default ChatPanel;
