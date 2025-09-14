"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useUser } from "@/stores/user-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Send, Users } from "lucide-react";
import { ChatMessage, ChatUser } from "@/lib/chat/chat-manager";

interface ChatComponentProps {
  roomId?: string;
  className?: string;
}

const ChatComponent = ({
  roomId = "general",
  className = "",
}: ChatComponentProps) => {
  const { state } = useUser();
  const user = state.currentUser;
  const isAuthenticated = state.isAuthenticated;
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const connectWebSocket = useCallback(async () => {
    if (!isAuthenticated || !user || isConnecting) {
      return;
    }

    setIsConnecting(true);

    try {
      // For now, use a simple token based on user ID
      // In production, this would come from a proper authentication system
      const token = `user_token_${user.id}`;

      const wsUrl =
        process.env.NEXT_PUBLIC_WEBSOCKET_URL ?? "ws://localhost:8080";
      const socket = new WebSocket(`${wsUrl}/api/chat/ws`);

      socket.onopen = () => {
        console.warn("WebSocket connected");
        setIsConnected(true);
        setIsConnecting(false);

        // Authenticate
        socket.send(
          JSON.stringify({
            type: "auth",
            token,
            roomId,
          })
        );
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          switch (data.type) {
            case "auth_success":
              console.warn("Authentication successful");
              break;

            case "room_state":
              setMessages(data.messages ?? []);
              setUsers(data.users ?? []);
              break;

            case "new_message":
              setMessages((prev) => [...prev, data.message]);
              break;

            case "user_joined":
              setUsers((prev) => [...prev, data.user]);
              if (data.message) {
                setMessages((prev) => [...prev, data.message]);
              }
              break;

            case "user_left":
              setUsers((prev) => prev.filter((u) => u.userId !== data.userId));
              if (data.message) {
                setMessages((prev) => [...prev, data.message]);
              }
              break;

            case "error":
              console.error("Chat error:", data.message);
              break;

            case "connected":
              console.warn("WebSocket connection established");
              break;

            case "pong":
              // Handle ping/pong
              break;

            default:
              console.warn("Unknown message type:", data.type);
          }
        } catch (error) {
          console.error("Error parsing WebSocket message:", error);
        }
      };

      socket.onclose = () => {
        console.warn("WebSocket disconnected");
        setIsConnected(false);
        setIsConnecting(false);
        setWs(null);

        // Attempt to reconnect after 3 seconds
        setTimeout(() => {
          if (isAuthenticated && user) {
            connectWebSocket();
          }
        }, 3000);
      };

      socket.onerror = (error) => {
        console.error("WebSocket error:", error);
        setIsConnecting(false);
      };

      setWs(socket);
    } catch (error) {
      console.error("Error connecting to WebSocket:", error);
      setIsConnecting(false);
    }
  }, [isAuthenticated, user, roomId, isConnecting]);

  useEffect(() => {
    if (isAuthenticated && user && !ws && !isConnecting) {
      connectWebSocket();
    }

    return () => {
      if (ws) {
        ws.close();
      }
    };
  }, [isAuthenticated, user, connectWebSocket, ws, isConnecting]);

  const sendMessage = () => {
    if (!ws || !isConnected || !inputMessage.trim()) {
      return;
    }

    ws!.send(
      JSON.stringify({
        type: "send_message",
        content: inputMessage.trim(),
      })
    );

    setInputMessage("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-red-500";
      case "moderator":
        return "bg-blue-500";
      case "streamer":
        return "bg-purple-500";
      default:
        return "bg-gray-500";
    }
  };

  const formatTime = (timestamp: Date) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (!isAuthenticated) {
    return (
      <div className={`flex items-center justify-center p-4 ${className}`}>
        <p className="text-muted-foreground">Please sign in to join the chat</p>
      </div>
    );
  }

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Chat Header */}
      <div className="flex items-center justify-between p-3 border-b">
        <h3 className="font-semibold">Chat</h3>
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4" />
          <span className="text-sm text-muted-foreground">{users.length}</span>
          <div
            className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"}`}
          />
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-3">
        <div className="space-y-3">
          {messages.map((message) => (
            <div key={message.id} className="flex gap-3">
              {message.type === "message" && (
                <>
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={message.avatar} />
                    <AvatarFallback>
                      {message.displayName?.charAt(0) ??
                        message.username.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm">
                        {message.displayName ?? message.username}
                      </span>
                      {message.role && message.role !== "user" && (
                        <Badge
                          variant="secondary"
                          className={`text-xs ${getRoleBadgeColor(message.role)} text-white`}
                        >
                          {message.role}
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {formatTime(message.timestamp)}
                      </span>
                    </div>
                    <p className="text-sm break-words">{message.content}</p>
                  </div>
                </>
              )}
              {(message.type === "join" || message.type === "leave") && (
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground italic">
                    {message.content}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
        <div ref={messagesEndRef} />
      </ScrollArea>

      {/* Message Input */}
      <div className="p-3 border-t">
        <div className="flex gap-2">
          <Input
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder={isConnected ? "Type a message..." : "Connecting..."}
            disabled={!isConnected}
            className="flex-1"
          />
          <Button
            onClick={sendMessage}
            disabled={!isConnected || !inputMessage.trim()}
            size="sm"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ChatComponent;
