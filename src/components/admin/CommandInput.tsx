"use client";

import { useState, useRef, useEffect } from "react";
import { UnTelevisedUserInfo } from "@/types";
import {
  adminCommandProcessor,
  formatCommandResult,
  isAdminCommand,
  AdminCommandResult,
} from "@/lib/admin/command-interface";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Terminal, Send, HelpCircle, Zap } from "lucide-react";

interface CommandInputProps {
  user: UnTelevisedUserInfo;
  onCommandExecuted: (result: AdminCommandResult) => void;
  className?: string;
  placeholder?: string;
}

const CommandInput = ({
  user,
  onCommandExecuted,
  className = "",
  placeholder = "Type / for commands or regular message...",
}: CommandInputProps) => {
  const [input, setInput] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [selectedSuggestion, setSelectedSuggestion] = useState(-1);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isExecuting, setIsExecuting] = useState(false);
  const [lastResult, setLastResult] = useState<AdminCommandResult | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  // Update suggestions when input changes
  useEffect(() => {
    if (input.startsWith("/") && input.length > 1) {
      const newSuggestions = adminCommandProcessor.getCommandSuggestions(
        input,
        user
      );
      setSuggestions(newSuggestions);
      setSelectedSuggestion(-1);
    } else {
      setSuggestions([]);
      setSelectedSuggestion(-1);
    }
  }, [input, user]);

  const executeCommand = async () => {
    if (!input.trim()) {
      return;
    }

    const trimmedInput = input.trim();

    // Add to history if it's a command
    if (isAdminCommand(trimmedInput)) {
      setCommandHistory((prev) => [trimmedInput, ...prev.slice(0, 19)]); // Keep last 20 commands
    }

    setIsExecuting(true);
    setLastResult(null);

    try {
      if (isAdminCommand(trimmedInput)) {
        // Execute admin command
        const result = await adminCommandProcessor.processCommand(
          trimmedInput,
          {
            user,
            roomId: "general", // This could be dynamic
            timestamp: new Date(),
          }
        );

        setLastResult(result);
        onCommandExecuted(result);
      } else {
        // Handle as regular message
        onCommandExecuted({
          success: true,
          message: "Message sent",
          data: { message: trimmedInput },
        });
      }

      setInput("");
      setHistoryIndex(-1);
    } catch (error) {
      const errorResult: AdminCommandResult = {
        success: false,
        message:
          error instanceof Error ? error.message : "Command execution failed",
      };
      setLastResult(errorResult);
      onCommandExecuted(errorResult);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (selectedSuggestion >= 0 && suggestions.length > 0) {
        // Apply selected suggestion
        setInput(suggestions[selectedSuggestion] ?? "");
        setSuggestions([]);
        setSelectedSuggestion(-1);
      } else {
        executeCommand();
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (suggestions.length > 0) {
        setSelectedSuggestion((prev) =>
          prev <= 0 ? suggestions.length - 1 : prev - 1
        );
      } else if (commandHistory.length > 0) {
        const newIndex = Math.min(historyIndex + 1, commandHistory.length - 1);
        setHistoryIndex(newIndex);
        setInput(commandHistory[newIndex] ?? "");
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (suggestions.length > 0) {
        setSelectedSuggestion((prev) =>
          prev >= suggestions.length - 1 ? -1 : prev + 1
        );
      } else if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        setInput(commandHistory[newIndex] ?? "");
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setInput("");
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      if (suggestions.length > 0) {
        setInput(suggestions[0] ?? "");
        setSuggestions([]);
        setSelectedSuggestion(-1);
      }
    } else if (e.key === "Escape") {
      setSuggestions([]);
      setSelectedSuggestion(-1);
      setHistoryIndex(-1);
    }
  };

  const getAvailableCommands = () => {
    return adminCommandProcessor.getAvailableCommands(user);
  };

  const isCommand = isAdminCommand(input);

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Command Result Display */}
      {lastResult && (
        <Card
          className={`border ${lastResult.success ? "border-green-500" : "border-red-500"}`}
        >
          <CardContent className="p-3">
            <div className="flex items-start gap-2">
              <Terminal className="w-4 h-4 mt-0.5 text-muted-foreground" />
              <div className="flex-1">
                <p className="text-sm font-mono whitespace-pre-wrap">
                  {formatCommandResult(lastResult)}
                </p>
                {lastResult.data && (
                  <pre className="text-xs text-muted-foreground mt-1 overflow-x-auto">
                    {JSON.stringify(lastResult.data, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Command Input */}
      <div className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              className={`font-mono ${isCommand ? "border-blue-500" : ""}`}
              disabled={isExecuting}
            />

            {/* Command indicator */}
            {isCommand && (
              <div className="absolute right-2 top-1/2 -translate-y-1/2">
                <Badge variant="secondary" className="text-xs">
                  <Zap className="w-3 h-3 mr-1" />
                  CMD
                </Badge>
              </div>
            )}
          </div>

          <Button
            onClick={executeCommand}
            disabled={!input.trim() || isExecuting}
            size="sm"
          >
            {isExecuting ? (
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>

        {/* Command Suggestions */}
        {suggestions.length > 0 && (
          <Card className="absolute top-full left-0 right-0 z-50 mt-1 border shadow-lg">
            <CardContent className="p-2">
              <div className="space-y-1">
                {suggestions.map((suggestion, index) => (
                  <div
                    key={suggestion}
                    className={`px-2 py-1 rounded text-sm font-mono cursor-pointer transition-colors ${
                      index === selectedSuggestion
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-muted"
                    }`}
                    onClick={() => {
                      setInput(suggestion);
                      setSuggestions([]);
                      setSelectedSuggestion(-1);
                      inputRef.current?.focus();
                    }}
                  >
                    {suggestion}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Command Help */}
      {isCommand && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <HelpCircle className="w-3 h-3" />
          <span>
            Use <kbd className="px-1 py-0.5 bg-muted rounded">↑↓</kbd> for
            history,
            <kbd className="px-1 py-0.5 bg-muted rounded">Tab</kbd> for
            autocomplete,
            <kbd className="px-1 py-0.5 bg-muted rounded">Enter</kbd> to execute
          </span>
        </div>
      )}

      {/* Available Commands Summary */}
      {!isCommand && getAvailableCommands().length > 0 && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Terminal className="w-3 h-3" />
          <span>
            {getAvailableCommands().length} admin commands available. Type{" "}
            <kbd className="px-1 py-0.5 bg-muted rounded">/help</kbd> to see
            them.
          </span>
        </div>
      )}
    </div>
  );
};

export default CommandInput;
