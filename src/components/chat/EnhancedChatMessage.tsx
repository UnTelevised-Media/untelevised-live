"use client";

import { useState } from "react";
import {
  FormattedMessage,
  MessageFormatter,
  COMMON_REACTIONS,
} from "@/lib/chat/message-formatting";
import { UnTelevisedUserInfo } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  MoreHorizontal,
  Reply,
  Edit,
  Trash2,
  Flag,
  Copy,
  Heart,
  ThumbsUp,
} from "lucide-react";

interface EnhancedChatMessageProps {
  message: FormattedMessage;
  currentUser: UnTelevisedUserInfo;
  onReaction: (messageId: string, emoji: string) => void;
  onReply: (messageId: string) => void;
  onEdit?: (messageId: string, newContent: string) => void;
  onDelete?: (messageId: string) => void;
  onReport?: (messageId: string) => void;
  className?: string;
  showAvatar?: boolean;
  compact?: boolean;
}

const EnhancedChatMessage = ({
  message,
  currentUser,
  onReaction,
  onReply,
  onEdit,
  onDelete,
  onReport,
  className = "",
  showAvatar = true,
  compact = false,
}: EnhancedChatMessageProps) => {
  const [showReactions, setShowReactions] = useState(false);
  const [hovering, setHovering] = useState(false);

  const isOwnMessage = message.userId === currentUser.userId;
  const mentionsCurrentUser = MessageFormatter.mentionsUser(
    message,
    currentUser.userId
  );

  const handleReaction = (emoji: string) => {
    onReaction(message.id, emoji);
    setShowReactions(false);
  };

  const handleCopyMessage = () => {
    const plainText = MessageFormatter.renderToPlainText(message);
    navigator.clipboard.writeText(plainText);
  };

  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) {
      return "now";
    }
    if (minutes < 60) {
      return `${minutes}m`;
    }
    if (hours < 24) {
      return `${hours}h`;
    }
    if (days < 7) {
      return `${days}d`;
    }
    return date.toLocaleDateString();
  };

  const getUserInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const renderMessageContent = () => {
    const html = MessageFormatter.renderToHtml(message);
    return (
      <div
        className="message-content prose prose-sm max-w-none dark:prose-invert"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  };

  return (
    <div
      className={`group relative flex gap-3 p-3 hover:bg-muted/50 transition-colors ${
        mentionsCurrentUser
          ? "bg-blue-50 dark:bg-blue-950/20 border-l-2 border-l-blue-500"
          : ""
      } ${className}`}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      {/* Avatar */}
      {showAvatar && !compact && (
        <Avatar className="w-8 h-8 mt-0.5">
          <AvatarImage src={`/api/avatar/${message.userId}`} />
          <AvatarFallback className="text-xs">
            {getUserInitials(message.user?.displayName ?? message.username)}
          </AvatarFallback>
        </Avatar>
      )}

      {/* Message Content */}
      <div className="flex-1 min-w-0">
        {/* Header */}
        {!compact && (
          <div className="flex items-center gap-2 mb-1">
            <span className="font-semibold text-sm">
              {message.user?.displayName ?? message.username}
            </span>

            {message.user?.isGuest && (
              <Badge variant="secondary" className="text-xs">
                Guest
              </Badge>
            )}

            {message.edited && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Badge variant="outline" className="text-xs">
                      edited
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>
                      Edited{" "}
                      {message.editedAt
                        ? formatTimestamp(message.editedAt)
                        : "recently"}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}

            <span className="text-xs text-muted-foreground">
              {formatTimestamp(message.timestamp)}
            </span>
          </div>
        )}

        {/* Reply indicator */}
        {message.replyTo && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
            <Reply className="w-3 h-3" />
            <span>Replying to message</span>
          </div>
        )}

        {/* Message content */}
        {renderMessageContent()}

        {/* Reactions */}
        {message.reactions.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {message.reactions.map((reaction) => {
              const hasReacted = reaction.users.includes(currentUser.userId);
              return (
                <TooltipProvider key={reaction.emoji}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant={hasReacted ? "default" : "outline"}
                        size="sm"
                        className="h-6 px-2 text-xs"
                        onClick={() => handleReaction(reaction.emoji)}
                      >
                        <span className="mr-1">{reaction.emoji}</span>
                        <span>{reaction.count}</span>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>
                        {reaction.users.length === 1
                          ? "1 person reacted"
                          : `${reaction.users.length} people reacted`}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              );
            })}
          </div>
        )}
      </div>

      {/* Message Actions */}
      {hovering && (
        <div className="absolute top-2 right-2 flex items-center gap-1 bg-background border rounded-md shadow-sm">
          {/* Quick reactions */}
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0"
            onClick={() => handleReaction("👍")}
          >
            <ThumbsUp className="w-3 h-3" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0"
            onClick={() => handleReaction("❤️")}
          >
            <Heart className="w-3 h-3" />
          </Button>

          {/* More reactions */}
          <DropdownMenu open={showReactions} onOpenChange={setShowReactions}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                😊
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-48">
              <div className="grid grid-cols-5 gap-1 p-2">
                {COMMON_REACTIONS.map((emoji) => (
                  <Button
                    key={emoji}
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => handleReaction(emoji)}
                  >
                    {emoji}
                  </Button>
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Reply */}
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0"
            onClick={() => onReply(message.id)}
          >
            <Reply className="w-3 h-3" />
          </Button>

          {/* More actions */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                <MoreHorizontal className="w-3 h-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleCopyMessage}>
                <Copy className="w-4 h-4 mr-2" />
                Copy message
              </DropdownMenuItem>

              {isOwnMessage && onEdit && (
                <DropdownMenuItem
                  onClick={() => onEdit(message.id, message.content)}
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Edit message
                </DropdownMenuItem>
              )}

              {(isOwnMessage ||
                currentUser.permissions.includes("chat.moderate")) &&
                onDelete && (
                  <DropdownMenuItem
                    onClick={() => onDelete(message.id)}
                    className="text-destructive"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete message
                  </DropdownMenuItem>
                )}

              {!isOwnMessage && onReport && (
                <DropdownMenuItem onClick={() => onReport(message.id)}>
                  <Flag className="w-4 h-4 mr-2" />
                  Report message
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </div>
  );
};

export default EnhancedChatMessage;
