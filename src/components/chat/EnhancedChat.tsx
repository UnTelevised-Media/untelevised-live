"use client";

import { useState, useRef, useEffect } from "react";
import { ChatMessage, User, UnTelevisedUserInfo } from "@/types";
import {
  FormattedMessage,
  MessageFormatter,
} from "@/lib/chat/message-formatting";
import EnhancedChatMessage from "./EnhancedChatMessage";
import RichTextInput from "./RichTextInput";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { MessageCircle, Users, Settings, Pin } from "lucide-react";

interface EnhancedChatProps {
  messages: ChatMessage[];
  currentUser: UnTelevisedUserInfo;
  availableUsers: User[];
  onSendMessage: (content: string, replyTo?: string) => void;
  onReaction: (messageId: string, emoji: string) => void;
  onEditMessage?: (messageId: string, newContent: string) => void;
  onDeleteMessage?: (messageId: string) => void;
  onReportMessage?: (messageId: string) => void;
  className?: string;
  showUserList?: boolean;
  maxHeight?: string;
}

const EnhancedChat = ({
  messages,
  currentUser,
  availableUsers,
  onSendMessage,
  onReaction,
  onEditMessage,
  onDeleteMessage,
  onReportMessage,
  className = "",
  showUserList = true,
  maxHeight = "600px",
}: EnhancedChatProps) => {
  const [replyingTo, setReplyingTo] = useState<{
    id: string;
    username: string;
    content: string;
  } | null>(null);
  const [searchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "mentions" | "system">(
    "all"
  );
  const [pinnedMessages] = useState<string[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Format messages with rich text features
  const formattedMessages: FormattedMessage[] = messages.map((message) =>
    MessageFormatter.formatMessage(message, availableUsers)
  );

  // Filter messages based on search and filter type
  const filteredMessages = formattedMessages.filter((message) => {
    // Search filter
    if (searchQuery) {
      const searchLower = searchQuery.toLowerCase();
      const matchesContent = message.content
        .toLowerCase()
        .includes(searchLower);
      const matchesUser = message.username.toLowerCase().includes(searchLower);
      if (!matchesContent && !matchesUser) {
        return false;
      }
    }

    // Type filter
    switch (filterType) {
      case "mentions":
        return MessageFormatter.mentionsUser(message, currentUser.userId);
      case "system":
        return message.type === "system" || message.type === "announcement";
      default:
        return true;
    }
  });

  const handleReply = (messageId: string) => {
    const message = messages.find((m) => m.id === messageId);
    if (message) {
      setReplyingTo({
        id: messageId,
        username: message.username,
        content: message.content,
      });
    }
  };

  const handleCancelReply = () => {
    setReplyingTo(null);
  };

  const handleSendMessage = (content: string, replyTo?: string) => {
    onSendMessage(content, replyTo);
    setReplyingTo(null);
  };

  const onlineUsers = availableUsers.filter((user) => user.status === "online");
  const mentionCount = filteredMessages.filter((message) =>
    MessageFormatter.mentionsUser(message, currentUser.userId)
  ).length;

  return (
    <div className={`flex h-full ${className}`}>
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Chat Header */}
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5" />
              Chat
              {mentionCount > 0 && (
                <Badge variant="destructive" className="text-xs">
                  {mentionCount} mentions
                </Badge>
              )}
            </CardTitle>

            <div className="flex items-center gap-2">
              {/* Filter buttons */}
              <Button
                variant={filterType === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterType("all")}
              >
                All
              </Button>
              <Button
                variant={filterType === "mentions" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterType("mentions")}
              >
                Mentions
              </Button>
              <Button
                variant={filterType === "system" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterType("system")}
              >
                System
              </Button>

              <Button variant="outline" size="sm">
                <Settings className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        {/* Pinned Messages */}
        {pinnedMessages.length > 0 && (
          <div className="px-6 pb-3">
            <div className="bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
              <div className="flex items-center gap-2 text-sm font-medium text-yellow-800 dark:text-yellow-200 mb-2">
                <Pin className="w-4 h-4" />
                Pinned Messages
              </div>
              <div className="space-y-2">
                {pinnedMessages.map((messageId) => {
                  const message = formattedMessages.find(
                    (m) => m.id === messageId
                  );
                  if (!message) {
                    return null;
                  }

                  return (
                    <div key={messageId} className="text-sm">
                      <span className="font-medium">{message.username}:</span>{" "}
                      <span>{MessageFormatter.renderToPlainText(message)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Messages Area */}
        <CardContent className="flex-1 p-0">
          <div
            ref={scrollAreaRef}
            className="h-full px-6 overflow-y-auto"
            style={{ maxHeight }}
          >
            <div className="space-y-1">
              {filteredMessages.length === 0 ? (
                <div className="flex items-center justify-center h-32 text-muted-foreground">
                  <div className="text-center">
                    <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No messages yet</p>
                    <p className="text-sm">Start the conversation!</p>
                  </div>
                </div>
              ) : (
                filteredMessages.map((message, index) => {
                  const prevMessage =
                    index > 0 ? filteredMessages[index - 1] : null;
                  const isCompact =
                    prevMessage?.userId === message.userId &&
                    message.timestamp.getTime() -
                      prevMessage.timestamp.getTime() <
                      300000; // 5 minutes

                  return (
                    <EnhancedChatMessage
                      key={message.id}
                      message={message}
                      currentUser={currentUser}
                      onReaction={onReaction}
                      onReply={handleReply}
                      onEdit={onEditMessage}
                      onDelete={onDeleteMessage}
                      onReport={onReportMessage}
                      compact={isCompact}
                      showAvatar={!isCompact}
                    />
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>
        </CardContent>

        <Separator />

        {/* Message Input */}
        <CardContent className="p-4">
          <RichTextInput
            onSendMessage={handleSendMessage}
            currentUser={currentUser}
            availableUsers={availableUsers}
            replyingTo={replyingTo}
            onCancelReply={handleCancelReply}
            placeholder="Type a message..."
          />
        </CardContent>
      </div>

      {/* User List Sidebar */}
      {showUserList && (
        <>
          <Separator orientation="vertical" />
          <div className="w-64 flex flex-col">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Users className="w-4 h-4" />
                Online ({onlineUsers.length})
              </CardTitle>
            </CardHeader>

            <CardContent className="flex-1 p-0">
              <div className="h-full px-4 overflow-y-auto">
                <div className="space-y-2">
                  {onlineUsers.map((user) => (
                    <div
                      key={user.id}
                      className="flex items-center gap-2 p-2 rounded hover:bg-muted/50 transition-colors"
                    >
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm truncate">
                          {user.displayName ?? user.username}
                        </div>
                        {user.displayName &&
                          user.displayName !== user.username && (
                            <div className="text-xs text-muted-foreground truncate">
                              @{user.username}
                            </div>
                          )}
                      </div>
                      {user.role !== "viewer" && (
                        <Badge variant="secondary" className="text-xs">
                          {user.role}
                        </Badge>
                      )}
                    </div>
                  ))}

                  {onlineUsers.length === 0 && (
                    <div className="text-center text-muted-foreground py-8">
                      <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No users online</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </div>
        </>
      )}
    </div>
  );
};

export default EnhancedChat;
