import { WebSocketMessage, ChatMessage, User } from "@/types";

// Event handler types
type EventHandlers = {
  joined: (data: { messages?: ChatMessage[]; users?: User[] }) => void;
  message: (message: ChatMessage) => void;
  userUpdate: (data: { type: "joined" | "left"; user: User }) => void;
  typing: (data: { userId: string; isTyping: boolean }) => void;
  settingsUpdate: (settings: { [key: string]: unknown }) => void;
  error: (err: { message?: string }) => void;
};

export class ChatClient {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private isConnecting = false;
  private messageQueue: WebSocketMessage[] = [];
  private listeners: Map<string, Set<(...args: unknown[]) => void>> = new Map();

  constructor(
    private roomId: string,
    private userId: string,
    private token: string,
    private baseUrl: string = ""
  ) {}

  async connect(): Promise<void> {
    if (
      this.isConnecting ??
      (this.ws && this.ws.readyState === WebSocket.OPEN)
    ) {
      return;
    }

    this.isConnecting = true;

    try {
      const wsUrl = new URL("/api/chat/websocket", this.baseUrl);
      wsUrl.protocol = wsUrl.protocol === "https:" ? "wss:" : "ws:";
      wsUrl.searchParams.set("roomId", this.roomId);
      wsUrl.searchParams.set("userId", this.userId);
      wsUrl.searchParams.set("token", this.token);

      this.ws = new WebSocket(wsUrl.toString());

      this.ws.onopen = () => {
        console.log("Chat WebSocket connected");
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        this.emit("connected");
        this.flushMessageQueue();
      };

      this.ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          this.handleMessage(message);
        } catch (error) {
          console.error("Error parsing WebSocket message:", error);
        }
      };

      this.ws.onclose = (event) => {
        console.log("Chat WebSocket disconnected:", event.code, event.reason);
        this.isConnecting = false;
        this.emit("disconnected", { code: event.code, reason: event.reason });

        if (
          !event.wasClean &&
          this.reconnectAttempts < this.maxReconnectAttempts
        ) {
          this.scheduleReconnect();
        }
      };

      this.ws.onerror = (error) => {
        console.error("Chat WebSocket error:", error);
        this.isConnecting = false;
        this.emit("error", error);
      };
    } catch (error) {
      this.isConnecting = false;
      console.error("Failed to connect to chat:", error);
      this.emit("error", error);
      throw error;
    }
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close(1000, "Client disconnect");
      this.ws = null;
    }
    this.reconnectAttempts = this.maxReconnectAttempts; // Prevent reconnection
  }

  sendMessage(content: string): void {
    const message: WebSocketMessage = {
      type: "chat.message",
      payload: { content },
      timestamp: new Date(),
      userId: this.userId,
    };

    this.send(message);
  }

  setTyping(isTyping: boolean): void {
    const message: WebSocketMessage = {
      type: "chat.typing",
      payload: { isTyping },
      timestamp: new Date(),
      userId: this.userId,
    };

    this.send(message);
  }

  private send(message: WebSocketMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      // Queue message for when connection is restored
      this.messageQueue.push(message);
    }
  }

  private flushMessageQueue(): void {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();
      if (message) {
        this.send(message);
      }
    }
  }

  private handleMessage(message: WebSocketMessage): void {
    switch (message.type) {
      case "chat.join":
        this.emit("joined", message.payload);
        break;

      case "chat.message":
        this.emit("message", message.payload);
        break;

      case "chat.typing":
        this.emit("typing", message.payload);
        break;

      case "user.update":
        this.emit("userUpdate", message.payload);
        break;

      case "settings.update":
        this.emit("settingsUpdate", message.payload);
        break;

      case "error":
        this.emit("error", message.payload);
        break;

      default:
        console.warn("Unknown message type:", message.type);
    }
  }

  private scheduleReconnect(): void {
    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

    console.log(
      `Scheduling reconnect attempt ${this.reconnectAttempts} in ${delay}ms`
    );

    setTimeout(() => {
      if (this.reconnectAttempts <= this.maxReconnectAttempts) {
        this.connect().catch(console.error);
      }
    }, delay);
  }

  // Event system with overloads for type safety
  on<K extends keyof EventHandlers>(event: K, callback: EventHandlers[K]): void;
  on(event: string, callback: (...args: unknown[]) => void): void;
  on(event: string, callback: (...args: unknown[]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  off<K extends keyof EventHandlers>(
    event: K,
    callback: EventHandlers[K]
  ): void;
  off(event: string, callback: (...args: unknown[]) => void): void;
  off(event: string, callback: (...args: unknown[]) => void): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.delete(callback);
    }
  }

  private emit(event: string, data?: unknown): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach((callback) => {
        try {
          callback(data);
        } catch (error) {
          console.error("Error in event callback:", error);
        }
      });
    }
  }

  // Getters
  get isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  get connectionState(): string {
    if (!this.ws) {
      return "disconnected";
    }

    switch (this.ws.readyState) {
      case WebSocket.CONNECTING:
        return "connecting";
      case WebSocket.OPEN:
        return "connected";
      case WebSocket.CLOSING:
        return "closing";
      case WebSocket.CLOSED:
        return "disconnected";
      default:
        return "unknown";
    }
  }
}

// Chat service for managing multiple chat clients
export class ChatService {
  private clients: Map<string, ChatClient> = new Map();
  private static instance: ChatService;

  static getInstance(): ChatService {
    if (!ChatService.instance) {
      ChatService.instance = new ChatService();
    }
    return ChatService.instance;
  }

  async joinRoom(
    roomId: string,
    userId: string,
    token: string
  ): Promise<ChatClient> {
    const existingClient = this.clients.get(roomId);
    if (existingClient) {
      return existingClient;
    }

    const client = new ChatClient(roomId, userId, token);
    this.clients.set(roomId, client);

    try {
      await client.connect();
      return client;
    } catch (error) {
      this.clients.delete(roomId);
      throw error;
    }
  }

  leaveRoom(roomId: string): void {
    const client = this.clients.get(roomId);
    if (client) {
      client.disconnect();
      this.clients.delete(roomId);
    }
  }

  getClient(roomId: string): ChatClient | undefined {
    return this.clients.get(roomId);
  }

  disconnectAll(): void {
    for (const [, client] of this.clients) {
      client.disconnect();
    }
    this.clients.clear();
  }
}

// React hook for using chat
import { useState, useEffect } from "react";

export function useChatClient(roomId: string, userId?: string, token?: string) {
  const [client, setClient] = useState<ChatClient | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || !token) {
      return;
    }

    const chatService = ChatService.getInstance();

    const connectToChat = async () => {
      try {
        const chatClient = await chatService.joinRoom(roomId, userId!, token!);
        setClient(chatClient);

        chatClient.on("connected", () => setIsConnected(true));
        chatClient.on("disconnected", () => setIsConnected(false));
        chatClient.on("error", (err: { message?: string }) =>
          setError(err.message ?? "Chat error")
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to connect to chat"
        );
      }
    };

    connectToChat();

    return () => {
      chatService.leaveRoom(roomId);
      setClient(null);
      setIsConnected(false);
      setError(null);
    };
  }, [roomId, userId, token]);

  return {
    client,
    isConnected,
    error,
    sendMessage: (content: string) => client?.sendMessage(content),
    setTyping: (isTyping: boolean) => client?.setTyping(isTyping),
  };
}
