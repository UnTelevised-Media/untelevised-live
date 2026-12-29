"use client";

import { getTokenHeader } from "@/lib/auth-api";
import { useEffect, useCallback } from "react";
import { useChat } from "@/stores/chat-store";
import { useUser } from "@/stores/user-store";
import { useChatClient } from "@/lib/chat-client";
import { ChatMessage, User } from "@/types";

interface UseCloudflareChat {
  roomId?: string;
}

export function useCloudflareChat({ roomId = "main" }: UseCloudflareChat = {}) {
  const { state: userState } = useUser();
  const {
    addMessage,
    addUser,
    removeUser,
    setConnected,
    setError,
    setRoomId,
    clearMessages,
  } = useChat();

  // Generate a simple token for demo purposes
  // In production, this would come from your authentication system
  const token = userState.currentUser
    ? `token_${userState.currentUser.id}`
    : undefined;

  const {
    client,
    isConnected,
    error,
    sendMessage: clientSendMessage,
    setTyping: clientSetTyping,
  } = useChatClient(roomId, userState.currentUser?.id, token);

  // Update chat store connection state
  useEffect(() => {
    setConnected(isConnected);
  }, [isConnected, setConnected]);

  // Update chat store error state
  useEffect(() => {
    setError(error);
  }, [error, setError]);

  // Update room ID
  useEffect(() => {
    setRoomId(roomId);
  }, [roomId, setRoomId]);

  // Set up event listeners
  useEffect(() => {
    if (!client) {
      return;
    }

    const handleJoined = (data: {
      messages?: ChatMessage[];
      users?: User[];
    }) => {
      const { messages, users } = data;

      // Clear existing messages and add new ones
      clearMessages();
      if (messages && Array.isArray(messages)) {
        messages.forEach((message: ChatMessage) => addMessage(message));
      }

      // Add users
      if (users && Array.isArray(users)) {
        users.forEach((user: User) => addUser(user));
      }
    };

    const handleMessage = (message: ChatMessage) => {
      addMessage(message);
    };

    const handleUserUpdate = (data: {
      type: "joined" | "left";
      user: User;
    }) => {
      const { type, user } = data;

      if (type === "joined") {
        addUser(user);
      } else if (type === "left") {
        removeUser(user.id);
      }
    };

    const handleTyping = (data: { userId: string; isTyping: boolean }) => {
      // Handle typing indicators
      console.log("User typing:", data);
    };

    const handleSettingsUpdate = (settings: { [key: string]: unknown }) => {
      // Handle chat settings updates
      console.log("Chat settings updated:", settings);
    };

    // Register event listeners
    client.on("joined", handleJoined);
    client.on("message", handleMessage);
    client.on("userUpdate", handleUserUpdate);
    client.on("typing", handleTyping);
    client.on("settingsUpdate", handleSettingsUpdate);

    // Cleanup
    return () => {
      client.off("joined", handleJoined);
      client.off("message", handleMessage);
      client.off("userUpdate", handleUserUpdate);
      client.off("typing", handleTyping);
      client.off("settingsUpdate", handleSettingsUpdate);
    };
  }, [client, addMessage, addUser, removeUser, clearMessages]);

  // Wrapper functions
  const sendMessage = useCallback(
    (content: string) => {
      if (!userState.currentUser) {
        setError("You must be logged in to send messages");
        return;
      }

      clientSendMessage?.(content);
    },
    [clientSendMessage, userState.currentUser, setError]
  );

  const setTyping = useCallback(
    (isTyping: boolean) => {
      if (!userState.currentUser) {
        return;
      }
      clientSetTyping?.(isTyping);
    },
    [clientSetTyping, userState.currentUser]
  );

  return {
    isConnected,
    error,
    sendMessage,
    setTyping,
    client,
  };
}

// Hook for chat moderation features (temporarily disabled for static export)
export function useChatModeration(roomId: string = "main") {
  // const { isModerator, isAdmin } = useUser();
  const isModerator = () => false;
  const isAdmin = () => false;

  const canModerate = isModerator() ?? isAdmin();

  const updateChatSettings = useCallback(
    async (settings: { [key: string]: unknown }) => {
      if (!canModerate) {
        throw new Error("Insufficient permissions");
      }

      try {
        const response = await fetch(`/api/chat/settings?roomId=${roomId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...getTokenHeader(),
          },
          body: JSON.stringify(settings),
        });

        if (!response.ok) {
          throw new Error("Failed to update settings");
        }

        return await response.json();
      } catch (error) {
        console.error("Error updating chat settings:", error);
        throw error;
      }
    },
    [roomId, canModerate]
  );

  const getChatSettings = useCallback(async () => {
    try {
      const response = await fetch(`/api/chat/settings?roomId=${roomId}`);

      if (!response.ok) {
        throw new Error("Failed to fetch settings");
      }

      return await response.json();
    } catch (error) {
      console.error("Error fetching chat settings:", error);
      throw error;
    }
  }, [roomId]);

  const getChatUsers = useCallback(async () => {
    try {
      const response = await fetch(`/api/chat/users?roomId=${roomId}`);

      if (!response.ok) {
        throw new Error("Failed to fetch users");
      }

      return await response.json();
    } catch (error) {
      console.error("Error fetching chat users:", error);
      throw error;
    }
  }, [roomId]);

  const getChatHistory = useCallback(
    async (limit: number = 50, offset: number = 0) => {
      try {
        const response = await fetch(
          `/api/chat/messages?roomId=${roomId}&limit=${limit}&offset=${offset}`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch chat history");
        }

        return await response.json();
      } catch (error) {
        console.error("Error fetching chat history:", error);
        throw error;
      }
    },
    [roomId]
  );

  return {
    canModerate,
    updateChatSettings,
    getChatSettings,
    getChatUsers,
    getChatHistory,
  };
}
