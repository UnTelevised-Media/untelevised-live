"use client";

import {
  createContext,
  useContext,
  useReducer,
  ReactNode,
  useCallback,
  useMemo,
  useEffect,
  useRef,
} from "react";
import { ChatMessage, User } from "@/types";
import { isSuccessResponse, isErrorResponse } from "@/lib/validation/utils";
import { useUser } from "@/stores/user-store";

interface ChatState {
  messages: ChatMessage[];
  users: Map<string, User>;
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
  roomId: string | null;
  unreadCount: number;
  totalViewers: number;
  activeChatters: number;
}

type ChatAction =
  | { type: "ADD_MESSAGE"; payload: ChatMessage }
  | { type: "ADD_MESSAGES"; payload: ChatMessage[] }
  | { type: "REMOVE_MESSAGE"; payload: string }
  | { type: "MARK_DELETED"; payload: string[] }
  | { type: "CLEAR_MESSAGES" }
  | { type: "ADD_USER"; payload: User }
  | { type: "REMOVE_USER"; payload: string }
  | { type: "UPDATE_USER"; payload: { id: string; updates: Partial<User> } }
  | { type: "SET_CONNECTED"; payload: boolean }
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "SET_ERROR"; payload: string | null }
  | { type: "SET_ROOM_ID"; payload: string | null }
  | { type: "SET_UNREAD_COUNT"; payload: number }
  | { type: "INCREMENT_UNREAD" }
  | { type: "RESET_UNREAD" }
  | { type: "SET_TOTAL_VIEWERS"; payload: number }
  | { type: "SET_ACTIVE_CHATTERS"; payload: number };

const initialState: ChatState = {
  messages: [],
  users: new Map(),
  isConnected: true, // Always connected for polling-based chat
  isLoading: false,
  error: null,
  roomId: "general", // Default room
  unreadCount: 0,
  totalViewers: 0,
  activeChatters: 0,
};

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "ADD_MESSAGE":
      return {
        ...state,
        messages: [...state.messages, action.payload].slice(-1000), // Keep last 1000 messages
        unreadCount: state.unreadCount + 1,
      };

    case "ADD_MESSAGES":
      // Deduplicate messages to prevent duplicate keys
      const existingIds = new Set(state.messages.map((msg) => msg.id));
      const newMessages = action.payload.filter(
        (msg) => !existingIds.has(msg.id)
      );
      return {
        ...state,
        messages: [...state.messages, ...newMessages].slice(-1000),
      };

    case "REMOVE_MESSAGE":
      return {
        ...state,
        messages: state.messages.filter((msg) => msg.id !== action.payload),
      };

    case "MARK_DELETED": {
      const deletedSet = new Set(action.payload);
      return {
        ...state,
        messages: state.messages.map((msg) =>
          deletedSet.has(msg.id) ? { ...msg, isDeleted: true } : msg
        ),
      };
    }

    case "CLEAR_MESSAGES":
      return {
        ...state,
        messages: [],
        unreadCount: 0,
      };

    case "ADD_USER":
      return {
        ...state,
        users: new Map(state.users).set(action.payload.id, action.payload),
      };

    case "REMOVE_USER":
      const newUsers = new Map(state.users);
      newUsers.delete(action.payload);
      return {
        ...state,
        users: newUsers,
      };

    case "UPDATE_USER":
      const existingUser = state.users.get(action.payload.id);
      if (!existingUser) {
        return state;
      }

      const updatedUser = { ...existingUser, ...action.payload.updates };
      return {
        ...state,
        users: new Map(state.users).set(action.payload.id, updatedUser),
      };

    case "SET_CONNECTED":
      return {
        ...state,
        isConnected: action.payload,
        error: action.payload ? null : state.error,
      };

    case "SET_LOADING":
      return {
        ...state,
        isLoading: action.payload,
      };

    case "SET_ERROR":
      return {
        ...state,
        error: action.payload,
        isLoading: false,
        isConnected: false,
      };

    case "SET_ROOM_ID":
      return {
        ...state,
        roomId: action.payload,
      };

    case "SET_UNREAD_COUNT":
      return {
        ...state,
        unreadCount: action.payload,
      };

    case "INCREMENT_UNREAD":
      return {
        ...state,
        unreadCount: state.unreadCount + 1,
      };

    case "RESET_UNREAD":
      return {
        ...state,
        unreadCount: 0,
      };

    case "SET_TOTAL_VIEWERS":
      return {
        ...state,
        totalViewers: action.payload,
      };

    case "SET_ACTIVE_CHATTERS":
      return {
        ...state,
        activeChatters: action.payload,
      };

    default:
      return state;
  }
}

interface ChatContextType {
  state: ChatState;
  addMessage: (message: ChatMessage) => void;
  addMessages: (messages: ChatMessage[]) => void;
  removeMessage: (messageId: string) => void;
  markDeleted: (ids: string[]) => void;
  clearMessages: () => void;
  addUser: (user: User) => void;
  removeUser: (userId: string) => void;
  updateUser: (userId: string, updates: Partial<User>) => void;
  setConnected: (connected: boolean) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setRoomId: (roomId: string | null) => void;
  resetUnreadCount: () => void;
  setTotalViewers: (count: number) => void;
  setActiveChatters: (count: number) => void;
  getUser: (userId: string) => User | undefined;
  getAllUsers: () => User[];
  sendMessage: (content: string, opts?: { replyTo?: string; mentions?: string[] }) => Promise<boolean>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(chatReducer, initialState);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastMessageIdRef = useRef<string | null>(null);
  const { state: userState } = useUser();

  // Load initial messages and start polling
  useEffect(() => {
    const loadMessages = async () => {
      try {
        setLoading(true);
        const response = await fetch(
          `/api/chat/messages?roomId=${state.roomId}&limit=50`,
          {
            signal: AbortSignal.timeout(3000), // 3 second timeout
          }
        );
        if (response.ok) {
          const data: unknown = await response.json();
          if (
            isSuccessResponse(data) &&
            (data as { messages?: unknown[] }).messages
          ) {
            // Transform API response to match our ChatMessage type
            const transformedMessages = (
              data as unknown as { messages: unknown[] }
            ).messages.map((msg: unknown) => {
              const typedMsg = msg as {
                id: string;
                content: string;
                user?: { id: string; displayName: string; username?: string };
                timestamp: string;
                createdAt: string;
                roomId: string;
                replyTo?: string;
                mentions?: string[];
                [key: string]: unknown;
              };
              return {
                id: typedMsg.id,
                content: typedMsg.content,
                userId: typedMsg.user?.id ?? "unknown",
                username:
                  typedMsg.user?.username ??
                  typedMsg.user?.displayName ??
                  "Anonymous",
                timestamp: new Date(typedMsg.createdAt),
                type: "message" as const,
                roomId: typedMsg.roomId,
                replyTo: typedMsg.replyTo,
                mentions: typedMsg.mentions ?? [],
              };
            });

            addMessages(transformedMessages);

            // Set the last message ID for polling
            if (transformedMessages.length > 0) {
              lastMessageIdRef.current =
                transformedMessages[transformedMessages.length - 1]!.id;
            }
          }
        }
      } catch (error) {
        console.warn("Failed to load messages, using fallback:", error);
        // Add fallback demo messages for development
        const fallbackMessages = [
          {
            id: "demo-1",
            content: "Welcome to UnTelevised Live! 🎬",
            userId: "system",
            username: "System",
            timestamp: new Date(Date.now() - 60000),
            type: "message" as const,
            roomId: state.roomId,
          },
          {
            id: "demo-2",
            content:
              "Chat is in demo mode. Database connection needed for full functionality.",
            userId: "system",
            username: "System",
            timestamp: new Date(),
            type: "message" as const,
            roomId: state.roomId,
          },
        ];

        addMessages(fallbackMessages);
        setError("Using demo chat mode");
      } finally {
        setLoading(false);
      }
    };

    // Load initial messages
    loadMessages();

    // Start polling for new messages - reduced frequency and with visibility check
    const startPolling = () => {
      pollingIntervalRef.current = setInterval(async () => {
        // Only poll when page is visible and user is active
        if (document.hidden) {
          return;
        }

        try {
          const response = await fetch(
            `/api/chat/messages?roomId=${state.roomId}&limit=10&after=${lastMessageIdRef.current ?? ""}`
          );
          if (response.ok) {
            const data: unknown = await response.json();
            if (
              isSuccessResponse(data) &&
              (data as { messages?: unknown[] }).messages
            ) {
              const transformedMessages = (
                data as unknown as { messages: unknown[] }
              ).messages.map((msg: unknown) => {
                const typedMsg = msg as {
                  id: string;
                  content: string;
                  user?: { id: string; username?: string; displayName: string };
                  timestamp: string;
                  createdAt: string;
                  roomId: string;
                  replyTo?: string;
                  mentions?: string[];
                  [key: string]: unknown;
                };
                return {
                  id: typedMsg.id,
                  content: typedMsg.content,
                  userId: typedMsg.user?.id ?? "unknown",
                  username:
                    typedMsg.user?.username ??
                    typedMsg.user?.displayName ??
                    "Anonymous",
                  timestamp: new Date(typedMsg.createdAt),
                  type: "message" as const,
                  roomId: typedMsg.roomId,
                  replyTo: typedMsg.replyTo,
                  mentions: typedMsg.mentions ?? [],
                };
              });

              // Only add messages that aren't already in our state
              const existingMessageIds = new Set(
                state.messages.map((msg) => msg.id)
              );
              const newMessages = transformedMessages.filter(
                (msg: ChatMessage) => !existingMessageIds.has(msg.id)
              );

              if (newMessages.length > 0) {
                addMessages(newMessages);
                lastMessageIdRef.current =
                  newMessages[newMessages.length - 1]!.id;
              }

              // Sync deletions to all connected clients
              const deletedIds = (data as unknown as { deletedIds?: string[] }).deletedIds ?? [];
              if (deletedIds.length > 0) markDeleted(deletedIds);
            }
          }
        } catch (error) {
          console.debug("Polling error (non-critical):", error);
        }
      }, 10000); // Reduced to every 10 seconds instead of 2
    };

    // Handle visibility change to pause/resume polling
    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }
      } else {
        if (!pollingIntervalRef.current) {
          startPolling();
        }
      }
    };

    startPolling();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Cleanup on unmount
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.roomId]); // Re-run when room changes

  const addMessage = useCallback((message: ChatMessage) => {
    dispatch({ type: "ADD_MESSAGE", payload: message });
  }, []);

  const addMessages = useCallback((messages: ChatMessage[]) => {
    dispatch({ type: "ADD_MESSAGES", payload: messages });
  }, []);

  const removeMessage = useCallback((messageId: string) => {
    dispatch({ type: "REMOVE_MESSAGE", payload: messageId });
  }, []);

  const markDeleted = useCallback((ids: string[]) => {
    if (ids.length > 0) dispatch({ type: "MARK_DELETED", payload: ids });
  }, []);

  const clearMessages = useCallback(() => {
    dispatch({ type: "CLEAR_MESSAGES" });
  }, []);

  const addUser = useCallback((user: User) => {
    dispatch({ type: "ADD_USER", payload: user });
  }, []);

  const removeUser = useCallback((userId: string) => {
    dispatch({ type: "REMOVE_USER", payload: userId });
  }, []);

  const updateUser = useCallback((userId: string, updates: Partial<User>) => {
    dispatch({ type: "UPDATE_USER", payload: { id: userId, updates } });
  }, []);

  const setConnected = useCallback((connected: boolean) => {
    dispatch({ type: "SET_CONNECTED", payload: connected });
  }, []);

  const setLoading = useCallback((loading: boolean) => {
    dispatch({ type: "SET_LOADING", payload: loading });
  }, []);

  const setError = useCallback((error: string | null) => {
    dispatch({ type: "SET_ERROR", payload: error });
  }, []);

  const setRoomId = useCallback((roomId: string | null) => {
    dispatch({ type: "SET_ROOM_ID", payload: roomId });
  }, []);

  const resetUnreadCount = useCallback(() => {
    dispatch({ type: "RESET_UNREAD" });
  }, []);

  const setTotalViewers = useCallback((count: number) => {
    dispatch({ type: "SET_TOTAL_VIEWERS", payload: count });
  }, []);

  const setActiveChatters = useCallback((count: number) => {
    dispatch({ type: "SET_ACTIVE_CHATTERS", payload: count });
  }, []);

  // Generate session ID for viewer tracking
  const sessionId = useCallback(() => {
    let id = localStorage.getItem("viewer_session_id");
    if (!id) {
      id = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem("viewer_session_id", id);
    }
    return id;
  }, []);

  // Fetch real-time statistics from API
  const fetchRealTimeStats = useCallback(async () => {
    try {
      const response = await fetch("/api/chat/stats?roomId=main");
      if (response.ok) {
        const data = (await response.json()) as {
          success: boolean;
          data?: { activeChatters: number; totalViewers: number };
        };
        if (data.success && data.data) {
          setActiveChatters(data.data.activeChatters);
          setTotalViewers(data.data.totalViewers);
        }
      }
    } catch (error) {
      console.error("Failed to fetch real-time stats:", error);
      // Fallback to local user count for active chatters
      const authenticatedUsers = Array.from(state.users.values()).filter(
        (user) => user.id && user.id !== "unknown"
      );
      setActiveChatters(authenticatedUsers.length);
    }
  }, [state.users, setActiveChatters, setTotalViewers]);

  // Send viewer heartbeat to track active sessions
  const sendViewerHeartbeat = useCallback(async () => {
    try {
      const currentUser = userState.currentUser;
      await fetch("/api/chat/stats", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId: sessionId(),
          userId: currentUser?.id,
          isAuthenticated: !!currentUser,
        }),
      });
    } catch (error) {
      console.error("Failed to send viewer heartbeat:", error);
    }
  }, [sessionId, userState.currentUser]);

  // Track viewer metrics with real-time data
  useEffect(() => {
    // Initial fetch
    fetchRealTimeStats();

    // Set up regular updates every 15 seconds
    const statsInterval = setInterval(fetchRealTimeStats, 15000);

    return () => clearInterval(statsInterval);
  }, [fetchRealTimeStats]);

  // Send viewer heartbeat every 30 seconds
  useEffect(() => {
    sendViewerHeartbeat();
    const heartbeatInterval = setInterval(sendViewerHeartbeat, 30000);
    return () => clearInterval(heartbeatInterval);
  }, [sendViewerHeartbeat]);

  // Fast deletion sync — poll every 2 seconds so mod deletions propagate to
  // all viewers in near-real-time without waiting for the message poll cycle.
  const deletionSinceRef = useRef<string>(new Date().toISOString());
  useEffect(() => {
    const poll = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(
          `/api/chat/deletions?roomId=${state.roomId ?? "main"}&since=${deletionSinceRef.current}`
        );
        if (res.ok) {
          const data = await res.json() as { deletedIds?: string[] };
          const ids = data.deletedIds ?? [];
          if (ids.length > 0) {
            dispatch({ type: "MARK_DELETED", payload: ids });
          }
          deletionSinceRef.current = new Date().toISOString();
        }
      } catch { /* non-fatal */ }
    };

    const interval = setInterval(poll, 2000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.roomId]);

  const getUser = useCallback(
    (userId: string) => {
      return state.users.get(userId);
    },
    [state.users]
  );

  const getAllUsers = useCallback(() => {
    return Array.from(state.users.values());
  }, [state.users]);

  const sendMessage = useCallback(
    async (content: string, opts?: { replyTo?: string; mentions?: string[] }): Promise<boolean> => {
      try {
        // Get authentication token from localStorage
        const token = localStorage.getItem("authToken");
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };

        // Add Authorization header if token exists
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }

        const response = await fetch("/api/chat/messages", {
          method: "POST",
          headers,
          credentials: "include", // Include auth cookies
          body: JSON.stringify({
            content,
            roomId: state.roomId,
            replyTo: opts?.replyTo,
            mentions: opts?.mentions ?? [],
          }),
        });

        if (response.ok) {
          const data: unknown = await response.json();
          if (
            isSuccessResponse(data) &&
            (data as { message?: unknown }).message
          ) {
            // Transform and add the new message immediately
            const messageData = (
              data as unknown as {
                message: {
                  id: string;
                  content: string;
                  user: { id: string; username?: string; displayName: string };
                  createdAt: string;
                  roomId: string;
                };
              }
            ).message;
            const newMessage = {
              id: messageData.id,
              content: messageData.content,
              userId: messageData.user.id,
              username:
                messageData.user.username ??
                messageData.user.displayName ??
                "Anonymous",
              timestamp: new Date(messageData.createdAt),
              type: "message" as const,
              roomId: messageData.roomId,
              replyTo: (messageData as { replyTo?: string }).replyTo ?? undefined,
              mentions: (messageData as { mentions?: string[] }).mentions ?? [],
            };

            addMessage(newMessage);
            lastMessageIdRef.current = newMessage.id;
            return true;
          }
        } else {
          const errorData: unknown = await response.json();
          if (isErrorResponse(errorData)) {
            setError(errorData.error ?? "Failed to send message");
          } else {
            setError("Failed to send message");
          }
          return false;
        }
      } catch (error) {
        console.error("Error sending message:", error);
        setError("Failed to send message");
        return false;
      }
      return false;
    },
    [state.roomId, addMessage, setError]
  );

  const value: ChatContextType = useMemo(
    () => ({
      state,
      addMessage,
      addMessages,
      removeMessage,
      markDeleted,
      clearMessages,
      addUser,
      removeUser,
      updateUser,
      setConnected,
      setLoading,
      setError,
      setRoomId,
      resetUnreadCount,
      setTotalViewers,
      setActiveChatters,
      getUser,
      getAllUsers,
      sendMessage,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, addMessage, addMessages, removeMessage, markDeleted, clearMessages, addUser, removeUser, updateUser, setConnected, setLoading, setError, setRoomId, resetUnreadCount, setTotalViewers, setActiveChatters, getUser, getAllUsers, sendMessage]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return context;
}
