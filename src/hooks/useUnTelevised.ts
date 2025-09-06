import { useEffect, useState, useCallback, useRef } from "react";
import {
  ViewData,
  UnTelevisedActions,
  UnTelevisedUserInfo,
  ChatMessage,
  GuestUser,
  WebSocketMessage,
  UserRole,
  Permission,
} from "@/types";
import { createDefaultViewData, validateViewData } from "@/lib/view-data";

/**
 * useUnTelevised Hook - Inspired by Anchor's useAnchor pattern
 *
 * Provides centralized state management for UnTelevised Live platform
 * using WebSocket connections instead of Matrix protocol.
 */

interface UseUnTelevisedReturn {
  // State
  userInfo: UnTelevisedUserInfo | null;
  announcement: string | null;
  view: ViewData | null;
  timeline: ChatMessage[];
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  actions: UnTelevisedActions;
}

interface UseUnTelevisedOptions {
  roomId?: string;
  autoConnect?: boolean;
  reconnectAttempts?: number;
}

function useUnTelevised(
  options: UseUnTelevisedOptions = {}
): UseUnTelevisedReturn {
  const {
    roomId = "general",
    autoConnect = true,
    reconnectAttempts = 5,
  } = options;

  // State
  const [userInfo, setUserInfo] = useState<UnTelevisedUserInfo | null>(null);
  const [announcement, setAnnouncement] = useState<string | null>(null);
  const [view, setView] = useState<ViewData | null>(null);
  const [timeline, setTimeline] = useState<ChatMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // WebSocket connection
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectCountRef = useRef(0);

  // Initialize with stored user data
  useEffect(() => {
    const storedUserMode =
      localStorage.getItem("untelevised_user_mode") ?? "guest";
    const storedUserId = localStorage.getItem("untelevised_user_id");
    const storedToken = localStorage.getItem("untelevised_access_token");
    const storedDisplayName = localStorage.getItem("untelevised_display_name");

    if (storedUserId && storedToken && storedDisplayName) {
      setUserInfo({
        userId: storedUserId,
        displayName: storedDisplayName,
        isGuest: storedUserMode === "guest",
        role: "viewer",
        permissions: ["chat.send"],
      });
    }
  }, []);

  // Handle incoming WebSocket messages
  const handleWebSocketMessage = useCallback((message: WebSocketMessage) => {
    switch (message.type) {
      case "chat.message":
        setTimeline((prev) => [...prev, message.payload as ChatMessage]);
        break;

      case "chat.join":
        const joinPayload = message.payload as { messages: ChatMessage[] };
        setTimeline((prev) => [...prev, ...joinPayload.messages]);
        break;

      case "announcement.update":
        const announcementPayload = message.payload as { message: string };
        setAnnouncement(announcementPayload.message);
        break;

      case "view.update":
        const viewPayload = message.payload as { view: ViewData };
        const viewData = viewPayload.view;
        const validation = validateViewData(viewData);
        if (validation.valid) {
          setView(viewData);
        } else {
          console.error("Invalid view data received:", validation.errors);
        }
        break;

      case "user.update":
        const userPayload = message.payload as {
          type: string;
          user: UnTelevisedUserInfo;
        };
        if (userPayload.type === "info") {
          setUserInfo(userPayload.user);
        }
        break;

      case "error":
        const errorPayload = message.payload as { message: string };
        setError(errorPayload.message);
        break;

      default:
        console.log("Unhandled message type:", message.type);
    }
  }, []);

  // WebSocket connection management
  const connect = useCallback(async () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const wsUrl = new URL("/api/chat/websocket", window.location.origin);
      wsUrl.protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      wsUrl.searchParams.set("roomId", roomId);

      if (userInfo) {
        wsUrl.searchParams.set("userId", userInfo.userId);
        wsUrl.searchParams.set(
          "token",
          localStorage.getItem("untelevised_access_token") ?? ""
        );
      }

      const ws = new WebSocket(wsUrl.toString());
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        setIsLoading(false);
        reconnectCountRef.current = 0;

        // Request initial state
        ws.send(
          JSON.stringify({
            type: "request.initial_state",
            timestamp: new Date(),
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          handleWebSocketMessage(message);
        } catch (err) {
          console.error("Failed to parse WebSocket message:", err);
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        wsRef.current = null;

        // Attempt reconnection
        if (reconnectCountRef.current < reconnectAttempts) {
          reconnectCountRef.current++;
          const delay = Math.min(
            1000 * Math.pow(2, reconnectCountRef.current),
            30000
          );

          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, delay);
        }
      };

      ws.onerror = (_error) => {
        setError("WebSocket connection failed");
        setIsLoading(false);
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connection failed");
      setIsLoading(false);
    }
  }, [roomId, userInfo, reconnectAttempts, handleWebSocketMessage]);

  // Actions implementation
  const actions: UnTelevisedActions = {
    register: async (username: string, password: string) => {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) {
        throw new Error("Registration failed");
      }

      const data = (await response.json()) as {
        user: UnTelevisedUserInfo;
        token: string;
      };

      // Store credentials
      localStorage.setItem("untelevised_user_mode", "registered");
      localStorage.setItem("untelevised_user_id", data.user.userId);
      localStorage.setItem("untelevised_access_token", data.token);
      localStorage.setItem("untelevised_display_name", data.user.displayName);

      setUserInfo(data.user);
    },

    login: async (username: string, password: string) => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) {
        throw new Error("Login failed");
      }

      const data = (await response.json()) as {
        user: UnTelevisedUserInfo;
        token: string;
      };

      // Store credentials
      localStorage.setItem("untelevised_user_mode", "registered");
      localStorage.setItem("untelevised_user_id", data.user.userId);
      localStorage.setItem("untelevised_access_token", data.token);
      localStorage.setItem("untelevised_display_name", data.user.displayName);

      setUserInfo(data.user);
    },

    logout: async () => {
      // Clear stored credentials
      localStorage.removeItem("untelevised_user_mode");
      localStorage.removeItem("untelevised_user_id");
      localStorage.removeItem("untelevised_access_token");
      localStorage.removeItem("untelevised_display_name");

      setUserInfo(null);

      // Close WebSocket connection
      if (wsRef.current) {
        wsRef.current.close();
      }
    },

    sendMessage: async (body: string) => {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        throw new Error("Not connected to chat");
      }

      wsRef.current.send(
        JSON.stringify({
          type: "chat.send",
          payload: { body },
          timestamp: new Date(),
        })
      );
    },

    updateView: async (newView: ViewData) => {
      const validation = validateViewData(newView);
      if (!validation.valid) {
        throw new Error(`Invalid view data: ${validation.errors.join(", ")}`);
      }

      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        throw new Error("Not connected");
      }

      wsRef.current.send(
        JSON.stringify({
          type: "view.update",
          payload: { view: newView },
          timestamp: new Date(),
        })
      );
    },

    updateAnnouncement: async (message: string) => {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        throw new Error("Not connected");
      }

      wsRef.current.send(
        JSON.stringify({
          type: "announcement.update",
          payload: { message },
          timestamp: new Date(),
        })
      );
    },

    createGuestSession: async (displayName: string) => {
      const response = await fetch("/api/auth/guest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName }),
      });

      if (!response.ok) {
        const errorData = (await response.json()) as { error?: string };
        throw new Error(errorData.error ?? "Failed to create guest session");
      }

      const data = (await response.json()) as { user: GuestUser };
      const guestUser: GuestUser = data.user;

      // Store guest credentials
      localStorage.setItem("untelevised_user_mode", "guest");
      localStorage.setItem("untelevised_user_id", guestUser.id);
      localStorage.setItem("untelevised_access_token", guestUser.token);
      localStorage.setItem("untelevised_display_name", guestUser.displayName);
      localStorage.setItem(
        "untelevised_expires_at",
        guestUser.expiresAt.toISOString()
      );

      setUserInfo({
        userId: guestUser.id,
        displayName: guestUser.displayName,
        isGuest: true,
        role: "viewer",
        permissions: ["chat.send"],
      });

      return guestUser;
    },

    upgradeGuestToUser: async (
      username: string,
      password: string,
      email?: string
    ) => {
      if (!userInfo?.isGuest) {
        throw new Error("Not a guest user");
      }

      const response = await fetch("/api/auth/upgrade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestId: userInfo.userId,
          username,
          password,
          email,
        }),
      });

      if (!response.ok) {
        const errorData = (await response.json()) as { error?: string };
        throw new Error(errorData.error ?? "Failed to upgrade guest account");
      }

      const data = (await response.json()) as {
        user: {
          id: string;
          username: string;
          displayName: string;
          role?: string;
          permissions?: string[];
        };
        token: string;
      };

      // Update stored credentials
      localStorage.setItem("untelevised_user_mode", "registered");
      localStorage.setItem("untelevised_user_id", data.user.id);
      localStorage.setItem("untelevised_access_token", data.token);
      localStorage.setItem("untelevised_display_name", data.user.displayName);
      localStorage.removeItem("untelevised_expires_at"); // Remove guest expiration

      setUserInfo({
        userId: data.user.id,
        username: data.user.username,
        displayName: data.user.displayName,
        isGuest: false,
        role: (data.user.role as UserRole) ?? "viewer",
        permissions: (data.user.permissions as Permission[]) ?? ["chat.send"],
      });

      // Return a proper User object with all required properties
      return {
        id: data.user.id,
        username: data.user.username,
        displayName: data.user.displayName,
        role: (data.user.role as UserRole) ?? "viewer",
        permissions: (data.user.permissions as Permission[]) ?? ["chat.send"],
        preferences: {
          theme: "dark",
          chatNotifications: true,
          streamNotifications: true,
          autoplay: true,
          defaultVolume: 0.8,
          preferredQuality: "auto",
        },
        createdAt: new Date(),
        lastActiveAt: new Date(),
      };
    },
  };

  // Auto-connect on mount
  useEffect(() => {
    if (autoConnect && userInfo) {
      connect();
    }

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [autoConnect, userInfo, connect]);

  // Load initial view data
  useEffect(() => {
    if (!view) {
      setView(createDefaultViewData("offline"));
    }
  }, [view]);

  return {
    userInfo,
    announcement,
    view,
    timeline,
    isConnected,
    isLoading,
    error,
    actions,
  };
}

export default useUnTelevised;
