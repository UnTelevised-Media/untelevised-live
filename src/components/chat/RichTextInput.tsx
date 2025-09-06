"use client";

import { useState, useRef, useEffect } from "react";
import { User, UnTelevisedUserInfo } from "@/types";
import { validateMessageContent } from "@/lib/chat/message-formatting";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Send, Bold, Italic, Code, AtSign, X, FileText } from "lucide-react";

interface RichTextInputProps {
  onSendMessage: (content: string, replyTo?: string) => void;
  currentUser: UnTelevisedUserInfo;
  availableUsers: User[];
  replyingTo?: { id: string; username: string; content: string } | null;
  onCancelReply?: () => void;
  placeholder?: string;
  disabled?: boolean;
  maxLength?: number;
}

const RichTextInput = ({
  onSendMessage,
  currentUser: _currentUser,
  availableUsers,
  replyingTo,
  onCancelReply,
  placeholder = "Type a message...",
  disabled = false,
  maxLength = 2000,
}: RichTextInputProps) => {
  const [content, setContent] = useState("");
  const [showUserSuggestions, setShowUserSuggestions] = useState(false);
  const [userSuggestions, setUserSuggestions] = useState<User[]>([]);
  const [selectedSuggestion, setSelectedSuggestion] = useState(-1);
  const [mentionStart, setMentionStart] = useState(-1);
  const [cursorPosition, setCursorPosition] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [content]);

  // Handle user mentions
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }

    const beforeCursor = content.substring(0, cursorPosition);
    const mentionMatch = beforeCursor.match(/@(\w*)$/);

    if (mentionMatch) {
      const query = mentionMatch[1]?.toLowerCase() ?? "";
      const filtered = availableUsers
        .filter(
          (user) =>
            user.username.toLowerCase().includes(query) ||
            user.displayName?.toLowerCase().includes(query)
        )
        .slice(0, 5);

      setUserSuggestions(filtered);
      setShowUserSuggestions(filtered.length > 0);
      setMentionStart(beforeCursor.lastIndexOf("@"));
      setSelectedSuggestion(-1);
    } else {
      setShowUserSuggestions(false);
      setUserSuggestions([]);
      setMentionStart(-1);
    }
  }, [content, cursorPosition, availableUsers]);

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    if (newContent.length <= maxLength) {
      setContent(newContent);
      setCursorPosition(e.target.selectionStart);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (showUserSuggestions && userSuggestions.length > 0) {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedSuggestion((prev) =>
          prev <= 0 ? userSuggestions.length - 1 : prev - 1
        );
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedSuggestion((prev) =>
          prev >= userSuggestions.length - 1 ? 0 : prev + 1
        );
        return;
      }

      if (e.key === "Tab" || e.key === "Enter") {
        e.preventDefault();
        if (selectedSuggestion >= 0) {
          const user = userSuggestions[selectedSuggestion];
          if (user) {
            insertMention(user);
          }
        } else if (userSuggestions.length > 0) {
          const user = userSuggestions[0];
          if (user) {
            insertMention(user);
          }
        }
        return;
      }

      if (e.key === "Escape") {
        setShowUserSuggestions(false);
        return;
      }
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }

    // Format shortcuts
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case "b":
          e.preventDefault();
          insertFormatting("**", "**");
          break;
        case "i":
          e.preventDefault();
          insertFormatting("*", "*");
          break;
        case "e":
          e.preventDefault();
          insertFormatting("`", "`");
          break;
      }
    }
  };

  const insertMention = (user: User) => {
    const beforeMention = content.substring(0, mentionStart);
    const afterCursor = content.substring(cursorPosition);
    const newContent = `${beforeMention}@${user.username} ${afterCursor}`;

    setContent(newContent);
    setShowUserSuggestions(false);

    // Focus and set cursor position
    setTimeout(() => {
      if (textareaRef.current) {
        const newPosition = mentionStart + user.username.length + 2;
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(newPosition, newPosition);
        setCursorPosition(newPosition);
      }
    }, 0);
  };

  const insertFormatting = (before: string, after: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end);

    const beforeSelection = content.substring(0, start);
    const afterSelection = content.substring(end);

    const newContent = `${beforeSelection}${before}${selectedText}${after}${afterSelection}`;
    setContent(newContent);

    // Set cursor position after formatting
    setTimeout(() => {
      const newPosition = selectedText
        ? start + before.length + selectedText.length + after.length
        : start + before.length;
      textarea.focus();
      textarea.setSelectionRange(newPosition, newPosition);
      setCursorPosition(newPosition);
    }, 0);
  };

  const handleSend = () => {
    const trimmedContent = content.trim();
    if (!trimmedContent || disabled) {
      return;
    }

    const validation = validateMessageContent(trimmedContent);
    if (!validation.valid) {
      // Handle validation errors
      console.error("Message validation failed:", validation.errors);
      return;
    }

    onSendMessage(trimmedContent, replyingTo?.id);
    setContent("");
    setCursorPosition(0);
  };

  const characterCount = content.length;
  const isNearLimit = characterCount > maxLength * 0.8;
  const isOverLimit = characterCount > maxLength;

  return (
    <div className="space-y-2">
      {/* Reply indicator */}
      {replyingTo && (
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-3">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <FileText className="w-4 h-4" />
                  <span>Replying to @{replyingTo.username}</span>
                </div>
                <p className="text-sm mt-1 truncate">{replyingTo.content}</p>
              </div>
              {onCancelReply && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onCancelReply}
                  className="h-6 w-6 p-0"
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Input area */}
      <div className="relative">
        <div className="border rounded-lg focus-within:ring-2 focus-within:ring-ring">
          {/* Formatting toolbar */}
          <div className="flex items-center gap-1 p-2 border-b bg-muted/50">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting("**", "**")}
                    className="h-8 w-8 p-0"
                  >
                    <Bold className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Bold (Ctrl+B)</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting("*", "*")}
                    className="h-8 w-8 p-0"
                  >
                    <Italic className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Italic (Ctrl+I)</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting("`", "`")}
                    className="h-8 w-8 p-0"
                  >
                    <Code className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Code (Ctrl+E)</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting("||", "||")}
                    className="h-8 w-8 p-0"
                  >
                    <span className="text-xs font-mono">||</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Spoiler</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <div className="flex-1" />

            {/* Character count */}
            <Badge
              variant={
                isOverLimit
                  ? "destructive"
                  : isNearLimit
                    ? "secondary"
                    : "outline"
              }
              className="text-xs"
            >
              {characterCount}/{maxLength}
            </Badge>
          </div>

          {/* Text input */}
          <div className="relative">
            <Textarea
              ref={textareaRef}
              value={content}
              onChange={handleContentChange}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              disabled={disabled}
              className="min-h-[80px] max-h-[200px] resize-none border-0 focus-visible:ring-0"
              onSelect={(e) =>
                setCursorPosition(e.currentTarget.selectionStart)
              }
            />

            {/* Send button */}
            <Button
              onClick={handleSend}
              disabled={!content.trim() || disabled || isOverLimit}
              size="sm"
              className="absolute bottom-2 right-2"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* User suggestions */}
        {showUserSuggestions && userSuggestions.length > 0 && (
          <Card className="absolute bottom-full left-0 right-0 mb-1 z-50 border shadow-lg">
            <CardContent className="p-2">
              <div className="space-y-1">
                {userSuggestions.map((user, index) => (
                  <div
                    key={user.id}
                    className={`flex items-center gap-2 p-2 rounded cursor-pointer transition-colors ${
                      index === selectedSuggestion
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-muted"
                    }`}
                    onClick={() => insertMention(user)}
                  >
                    <AtSign className="w-4 h-4" />
                    <div className="flex-1">
                      <div className="font-medium">{user.username}</div>
                      {user.displayName &&
                        user.displayName !== user.username && (
                          <div className="text-xs opacity-70">
                            {user.displayName}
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
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Formatting help */}
      <div className="text-xs text-muted-foreground">
        <span>**bold** *italic* `code` ||spoiler|| @mention</span>
        <span className="ml-4">Enter to send, Shift+Enter for new line</span>
      </div>
    </div>
  );
};

export default RichTextInput;
