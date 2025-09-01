"use client";

import { useState, useRef, useEffect } from "react";
import { useChat } from "@/stores/chat-store";
import { useUser } from "@/stores/user-store";
import { cn } from "@/lib/utils";
import { Send, Users, Settings, Smile } from "lucide-react";

export function ChatPanel() {
  const { state: chatState, addMessage, resetUnreadCount } = useChat();
  const { state: userState } = useUser();
  const [message, setMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatState.messages]);

  // Reset unread count when component mounts
  useEffect(() => {
    resetUnreadCount();
  }, []); // Only run on mount, not when resetUnreadCount changes

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();

    if (!message.trim() || !userState.currentUser) return;

    const newMessage = {
      id: `msg-${Date.now()}`,
      userId: userState.currentUser.id,
      username: userState.currentUser.username,
      content: message.trim(),
      timestamp: new Date(),
      type: "message" as const,
      metadata: {
        isModerator:
          userState.currentUser.role === "moderator" ||
          userState.currentUser.role === "admin",
        isStreamer:
          userState.currentUser.role === "streamer" ||
          userState.currentUser.role === "admin",
      },
    };

    addMessage(newMessage);
    setMessage("");
    inputRef.current?.focus();
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const getUserColor = (userId: string) => {
    // Generate consistent color based on user ID
    const colors = [
      "text-red-400",
      "text-blue-400",
      "text-green-400",
      "text-yellow-400",
      "text-purple-400",
      "text-pink-400",
      "text-indigo-400",
      "text-cyan-400",
    ];
    const hash = userId.split("").reduce((a, b) => a + b.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  return (
    <div className="flex flex-col h-full bg-dark-900 rounded-lg border border-dark-700">
      {/* Chat header */}
      <div className="flex items-center justify-between p-4 border-b border-dark-700">
        <div className="flex items-center space-x-2">
          <h2 className="text-lg font-medium text-white">Live Chat</h2>
          <div
            className={cn(
              "w-2 h-2 rounded-full",
              chatState.isConnected ? "bg-green-500" : "bg-red-500"
            )}
          />
        </div>

        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1 text-gray-400">
            <Users className="w-4 h-4" />
            <span className="text-sm">{chatState.users.size}</span>
          </div>
          <button className="p-1 text-gray-400 hover:text-white transition-colors">
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
        {chatState.messages.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          chatState.messages.map((msg) => (
            <div key={msg.id} className="group">
              {msg.type === "system" || msg.type === "announcement" ? (
                <div
                  className={cn(
                    "text-center text-sm py-2 px-3 rounded-lg",
                    msg.type === "announcement"
                      ? "bg-primary-600/20 text-primary-300 border border-primary-600/30"
                      : "bg-gray-600/20 text-gray-400"
                  )}
                >
                  {msg.content}
                </div>
              ) : (
                <div className="flex items-start space-x-2">
                  <div className="flex-shrink-0 w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs font-medium">
                      {msg.username.charAt(0).toUpperCase()}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline space-x-2">
                      <span
                        className={cn(
                          "font-medium text-sm",
                          getUserColor(msg.userId)
                        )}
                      >
                        {msg.username}
                      </span>

                      {msg.metadata?.isModerator && (
                        <span className="bg-green-600 text-white text-xs px-1 rounded">
                          MOD
                        </span>
                      )}

                      {msg.metadata?.isStreamer && (
                        <span className="bg-purple-600 text-white text-xs px-1 rounded">
                          STREAMER
                        </span>
                      )}

                      <span className="text-xs text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        {formatTime(msg.timestamp)}
                      </span>
                    </div>

                    <p className="text-gray-200 text-sm mt-1 break-words">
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

      {/* Chat input */}
      <div className="border-t border-dark-700 p-4">
        {userState.isAuthenticated ? (
          <form onSubmit={handleSendMessage} className="flex space-x-2">
            <div className="flex-1 relative">
              <input
                ref={inputRef}
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type a message..."
                className="w-full px-3 py-2 bg-dark-700 border border-dark-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 pr-10"
                maxLength={500}
                disabled={!chatState.isConnected}
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 transform -translate-y-1/2 p-1 text-gray-400 hover:text-white transition-colors"
              >
                <Smile className="w-4 h-4" />
              </button>
            </div>

            <button
              type="submit"
              disabled={!message.trim() || !chatState.isConnected}
              className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center space-x-1"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <div className="text-center py-4">
            <p className="text-gray-400 text-sm mb-3">
              Sign in to join the conversation
            </p>
            <button className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors">
              Sign In
            </button>
          </div>
        )}

        {/* Connection status */}
        {!chatState.isConnected && (
          <div className="mt-2 text-center">
            <span className="text-xs text-red-400">Disconnected from chat</span>
          </div>
        )}

        {/* Typing indicator */}
        {isTyping && (
          <div className="mt-2 text-xs text-gray-400">Someone is typing...</div>
        )}
      </div>
    </div>
  );
}
