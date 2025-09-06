import { WebSocket } from "ws";
import { nanoid } from "nanoid";

export interface ChatMessage {
  id: string;
  userId: string;
  username: string;
  displayName?: string;
  avatar?: string;
  content: string;
  timestamp: Date;
  type: "message" | "system" | "join" | "leave";
  role?: "user" | "streamer" | "moderator" | "admin";
}

export interface ChatUser {
  id: string;
  userId: string;
  username: string;
  displayName?: string;
  avatar?: string;
  role: "user" | "streamer" | "moderator" | "admin";
  joinedAt: Date;
  lastActivity: Date;
  ws: WebSocket;
}

export interface ChatRoom {
  id: string;
  name: string;
  users: Map<string, ChatUser>;
  messages: ChatMessage[];
  maxMessages: number;
  settings: {
    slowMode: boolean;
    slowModeDelay: number;
    moderationEnabled: boolean;
    emojisEnabled: boolean;
  };
}

export class ChatManager {
  private static instance: ChatManager;
  private rooms: Map<string, ChatRoom> = new Map();
  private userConnections: Map<string, Set<string>> = new Map(); // userId -> Set of connectionIds

  static getInstance(): ChatManager {
    if (!ChatManager.instance) {
      ChatManager.instance = new ChatManager();
    }
    return ChatManager.instance;
  }

  /**
   * Create or get a chat room
   */
  getOrCreateRoom(roomId: string, name: string = "General Chat"): ChatRoom {
    if (!this.rooms.has(roomId)) {
      const room: ChatRoom = {
        id: roomId,
        name,
        users: new Map(),
        messages: [],
        maxMessages: parseInt(process.env.MAX_CHAT_MESSAGES ?? "1000"),
        settings: {
          slowMode: false,
          slowModeDelay: parseInt(process.env.SLOW_MODE_DURATION ?? "30"),
          moderationEnabled: true,
          emojisEnabled: true,
        },
      };
      this.rooms.set(roomId, room);
    }
    return this.rooms.get(roomId)!;
  }

  /**
   * Add user to chat room
   */
  addUserToRoom(
    roomId: string,
    connectionId: string,
    user: {
      userId: string;
      username: string;
      displayName?: string;
      avatar?: string;
      role: "user" | "streamer" | "moderator" | "admin";
    },
    ws: WebSocket
  ): void {
    const room = this.getOrCreateRoom(roomId);

    const chatUser: ChatUser = {
      id: connectionId,
      userId: user.userId,
      username: user.username,
      displayName: user.displayName,
      avatar: user.avatar,
      role: user.role,
      joinedAt: new Date(),
      lastActivity: new Date(),
      ws,
    };

    room.users.set(connectionId, chatUser);

    // Track user connections
    if (!this.userConnections.has(user.userId)) {
      this.userConnections.set(user.userId, new Set());
    }
    this.userConnections.get(user.userId)!.add(connectionId);

    // Send join message
    const joinMessage: ChatMessage = {
      id: nanoid(),
      userId: user.userId,
      username: user.username,
      displayName: user.displayName,
      content: `${user.displayName ?? user.username} joined the chat`,
      timestamp: new Date(),
      type: "join",
      role: user.role,
    };

    this.addMessageToRoom(roomId, joinMessage);
    this.broadcastToRoom(roomId, {
      type: "user_joined",
      user: chatUser,
      message: joinMessage,
    });

    // Send current room state to the new user
    this.sendRoomState(roomId, connectionId);
  }

  /**
   * Remove user from chat room
   */
  removeUserFromRoom(roomId: string, connectionId: string): void {
    const room = this.rooms.get(roomId);
    if (!room) {
      return;
    }

    const user = room.users.get(connectionId);
    if (!user) {
      return;
    }

    room.users.delete(connectionId);

    // Update user connections tracking
    const userConnections = this.userConnections.get(user.userId);
    if (userConnections) {
      userConnections.delete(connectionId);
      if (userConnections.size === 0) {
        this.userConnections.delete(user.userId);
      }
    }

    // Send leave message
    const leaveMessage: ChatMessage = {
      id: nanoid(),
      userId: user.userId,
      username: user.username,
      displayName: user.displayName,
      content: `${user.displayName ?? user.username} left the chat`,
      timestamp: new Date(),
      type: "leave",
      role: user.role,
    };

    this.addMessageToRoom(roomId, leaveMessage);
    this.broadcastToRoom(roomId, {
      type: "user_left",
      userId: user.userId,
      message: leaveMessage,
    });
  }

  /**
   * Send message to chat room
   */
  sendMessage(roomId: string, connectionId: string, content: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) {
      return false;
    }

    const user = room.users.get(connectionId);
    if (!user) {
      return false;
    }

    // Check rate limiting (simple implementation)
    const now = new Date();
    const timeSinceLastActivity = now.getTime() - user.lastActivity.getTime();
    const rateLimit = parseInt(process.env.CHAT_RATE_LIMIT ?? "5") * 1000; // Convert to milliseconds

    if (timeSinceLastActivity < rateLimit && user.role === "user") {
      return false; // Rate limited
    }

    // Update user activity
    user.lastActivity = now;

    // Create message
    const message: ChatMessage = {
      id: nanoid(),
      userId: user.userId,
      username: user.username,
      displayName: user.displayName,
      avatar: user.avatar,
      content: content.trim(),
      timestamp: now,
      type: "message",
      role: user.role,
    };

    this.addMessageToRoom(roomId, message);
    this.broadcastToRoom(roomId, {
      type: "new_message",
      message,
    });

    return true;
  }

  /**
   * Add message to room (with message limit)
   */
  private addMessageToRoom(roomId: string, message: ChatMessage): void {
    const room = this.rooms.get(roomId);
    if (!room) {
      return;
    }

    room.messages.push(message);

    // Maintain message limit
    if (room.messages.length > room.maxMessages) {
      room.messages = room.messages.slice(-room.maxMessages);
    }
  }

  /**
   * Broadcast message to all users in room
   */
  private broadcastToRoom(roomId: string, data: Record<string, unknown>): void {
    const room = this.rooms.get(roomId);
    if (!room) {
      return;
    }

    const message = JSON.stringify(data);

    room.users.forEach((user) => {
      if (user.ws.readyState === WebSocket.OPEN) {
        try {
          user.ws.send(message);
        } catch (error) {
          console.error("Error sending message to user:", error);
        }
      }
    });
  }

  /**
   * Send room state to specific user
   */
  private sendRoomState(roomId: string, connectionId: string): void {
    const room = this.rooms.get(roomId);
    if (!room) {
      return;
    }

    const user = room.users.get(connectionId);
    if (!user || user.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    // Only send messages that were sent after the user joined
    const messagesAfterJoin = room.messages.filter(
      (msg) => msg.timestamp >= user!.joinedAt
    );

    const roomState = {
      type: "room_state",
      room: {
        id: room.id,
        name: room.name,
        userCount: room.users.size,
        settings: room.settings,
      },
      messages: messagesAfterJoin,
      users: Array.from(room.users.values()).map((u) => ({
        id: u.id,
        userId: u.userId,
        username: u.username,
        displayName: u.displayName,
        avatar: u.avatar,
        role: u.role,
        joinedAt: u.joinedAt,
      })),
    };

    try {
      user!.ws.send(JSON.stringify(roomState));
    } catch (error) {
      console.error("Error sending room state:", error);
    }
  }

  /**
   * Get room statistics
   */
  getRoomStats(roomId: string) {
    const room = this.rooms.get(roomId);
    if (!room) {
      return null;
    }

    return {
      id: room.id,
      name: room.name,
      userCount: room.users.size,
      messageCount: room.messages.length,
      settings: room.settings,
    };
  }

  /**
   * Cleanup inactive connections
   */
  cleanup(): void {
    this.rooms.forEach((room, roomId) => {
      const inactiveUsers: string[] = [];

      room.users.forEach((user, connectionId) => {
        if (user.ws.readyState !== WebSocket.OPEN) {
          inactiveUsers.push(connectionId);
        }
      });

      inactiveUsers.forEach((connectionId) => {
        this.removeUserFromRoom(roomId, connectionId);
      });
    });
  }
}
