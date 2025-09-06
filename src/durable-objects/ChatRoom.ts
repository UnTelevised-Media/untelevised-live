import {
  ChatMessage,
  User,
  ChatRoomState,
  ChatRoomSettings,
  WebSocketMessage,
  ViewData,
  UnTelevisedUserInfo,
} from "@/types";
import { AnnouncementManager } from "@/lib/announcements";
import { validateViewData } from "@/lib/view-data";
import {
  adminCommandProcessor,
  isAdminCommand,
} from "@/lib/admin/command-interface";

// Import Env interface from worker
interface Env {
  CHAT_ROOM: DurableObjectNamespace;
  STREAM_STATE: DurableObjectNamespace;
  STORAGE: R2Bucket;
  CACHE: KVNamespace;
  ANALYTICS: AnalyticsEngineDataset;
  AI: Ai;
}

class ChatRoom {
  private ctx: DurableObjectState;
  private env: Env;
  private state: ChatRoomState;
  private sessions: Map<WebSocket, { userId: string; user: User }> = new Map();
  private messageHistory: ChatMessage[] = [];
  private settings: ChatRoomSettings = {
    maxMessages: 1000,
    slowMode: 0,
    subscribersOnly: false,
    moderatorsOnly: false,
    allowEmotes: true,
    allowLinks: true,
  };
  private announcementManager: AnnouncementManager;
  private currentView: ViewData | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    this.ctx = ctx;
    this.env = env;
    this.announcementManager = new AnnouncementManager(env);

    this.state = {
      id: ctx.id.toString(),
      name: "Main Chat",
      users: new Map(),
      messages: [],
      settings: this.settings,
    };

    // Load persisted state
    this.ctx.blockConcurrencyWhile(async () => {
      const stored = await this.ctx.storage.get<ChatRoomState>("state");
      if (stored) {
        this.state = stored;
        this.messageHistory = stored.messages;
        this.settings = stored.settings;
      }

      // Load current view state
      const storedView = await this.ctx.storage.get<ViewData>("currentView");
      if (storedView) {
        this.currentView = storedView;
      }
    });
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/websocket") {
      return this.handleWebSocket(request);
    }

    if (url.pathname === "/api/messages") {
      return this.handleMessagesAPI(request);
    }

    if (url.pathname === "/api/users") {
      return this.handleUsersAPI(request);
    }

    if (url.pathname === "/api/settings") {
      return this.handleSettingsAPI(request);
    }

    if (url.pathname === "/broadcast") {
      return this.handleBroadcast(request);
    }

    return new Response("Not found", { status: 404 });
  }

  private async handleWebSocket(request: Request): Promise<Response> {
    const upgradeHeader = request.headers.get("Upgrade");
    if (upgradeHeader !== "websocket") {
      return new Response("Expected websocket", { status: 400 });
    }

    const url = new URL(request.url);
    const userId = url.searchParams.get("userId");
    const userToken = url.searchParams.get("token");

    if (!userId || !userToken) {
      return new Response("Missing userId or token", { status: 400 });
    }

    // Validate user token (in production, verify JWT or session)
    const user = await this.validateUser(userId, userToken);
    if (!user) {
      return new Response("Invalid user", { status: 401 });
    }

    const webSocketPair = new WebSocketPair();
    const [client, server] = Object.values(webSocketPair) as [
      WebSocket,
      WebSocket,
    ];

    await this.handleSession(server, user);

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  private async handleSession(websocket: WebSocket, user: User) {
    websocket.accept();

    this.sessions.set(websocket, { userId: user.id, user });
    this.state.users.set(user.id, user);

    // Send initial state
    this.sendToClient(websocket, {
      type: "chat.join",
      payload: {
        user,
        messages: this.messageHistory.slice(-50), // Send last 50 messages
        users: Array.from(this.state.users.values()),
        settings: this.settings,
      },
      timestamp: new Date(),
    });

    // Broadcast user joined
    this.broadcast(
      {
        type: "user.update",
        payload: { type: "joined", user },
        timestamp: new Date(),
      },
      websocket
    );

    websocket.addEventListener("message", async (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data as string);
        await this.handleMessage(websocket, message);
      } catch (error) {
        console.error("Error handling message:", error);
        this.sendError(websocket, "Invalid message format");
      }
    });

    websocket.addEventListener("close", () => {
      this.handleDisconnect(websocket);
    });

    websocket.addEventListener("error", () => {
      this.handleDisconnect(websocket);
    });
  }

  private async handleMessage(websocket: WebSocket, message: WebSocketMessage) {
    const session = this.sessions.get(websocket);
    if (!session) {
      return;
    }

    const { user } = session;

    switch (message.type) {
      case "chat.message":
      case "chat.send":
        await this.handleChatMessage(
          user,
          message.payload as { content: string }
        );
        break;

      case "chat.typing":
        this.broadcast(
          {
            type: "chat.typing",
            payload: {
              userId: user.id,
              isTyping: (message.payload as { isTyping: boolean }).isTyping,
            },
            timestamp: new Date(),
          },
          websocket
        );
        break;

      case "request.initial_state":
        await this.sendInitialState(websocket);
        break;

      case "announcement.update":
        await this.handleAnnouncementUpdate(
          user,
          message.payload as { message: string; type?: string }
        );
        break;

      case "view.update":
        await this.handleViewUpdate(
          user,
          message.payload as { viewData: unknown }
        );
        break;

      default:
        this.sendError(websocket, `Unknown message type: ${message.type}`);
    }
  }

  private async handleChatMessage(user: User, payload: { content: string }) {
    const { content } = payload;

    if (!content || typeof content !== "string") {
      return;
    }

    // Check if this is an admin command
    if (isAdminCommand(content)) {
      await this.handleAdminCommand(user, content);
      return;
    }

    // Rate limiting and validation
    if (content.length > 500) {
      return;
    }

    if (this.settings.moderatorsOnly && !this.isModerator(user)) {
      return;
    }

    if (!this.settings.allowLinks && this.containsLinks(content)) {
      return;
    }

    // Create message
    const chatMessage: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substring(2)}`,
      userId: user.id,
      username: user.username,
      content: content.trim(),
      timestamp: new Date(),
      type: "message",
      metadata: {
        isModerator: this.isModerator(user),
        isStreamer: user.role === "streamer",
      },
    };

    // Add to history
    this.messageHistory.push(chatMessage);
    this.state.messages.push(chatMessage);

    // Trim history if too long
    if (this.messageHistory.length > this.settings.maxMessages) {
      this.messageHistory = this.messageHistory.slice(
        -this.settings.maxMessages
      );
      this.state.messages = this.state.messages.slice(
        -this.settings.maxMessages
      );
    }

    // Broadcast message
    this.broadcast({
      type: "chat.message",
      payload: chatMessage,
      timestamp: new Date(),
    });

    // Persist state
    await this.persistState();
  }

  private handleDisconnect(websocket: WebSocket) {
    const session = this.sessions.get(websocket);
    if (session) {
      const { user } = session;
      this.sessions.delete(websocket);
      this.state.users.delete(user.id);

      // Broadcast user left
      this.broadcast({
        type: "user.update",
        payload: { type: "left", user },
        timestamp: new Date(),
      });
    }
  }

  private broadcast(message: WebSocketMessage, exclude?: WebSocket) {
    const messageStr = JSON.stringify(message);

    for (const [websocket] of this.sessions) {
      if (websocket !== exclude && websocket.readyState === WebSocket.OPEN) {
        try {
          websocket.send(messageStr);
        } catch (error) {
          console.error("Error broadcasting message:", error);
          this.handleDisconnect(websocket);
        }
      }
    }
  }

  private sendToClient(websocket: WebSocket, message: WebSocketMessage) {
    if (websocket.readyState === WebSocket.OPEN) {
      try {
        websocket.send(JSON.stringify(message));
      } catch (error) {
        console.error("Error sending to client:", error);
        this.handleDisconnect(websocket);
      }
    }
  }

  private sendError(websocket: WebSocket, error: string) {
    this.sendToClient(websocket, {
      type: "error",
      payload: { error },
      timestamp: new Date(),
    });
  }

  private async validateUser(
    userId: string,
    _token: string
  ): Promise<User | null> {
    // In production, validate JWT token or session
    // For now, return a mock user
    return {
      id: userId,
      username: `User${userId.slice(-4)}`,
      displayName: `User ${userId.slice(-4)}`,
      role: "viewer",
      permissions: ["chat.send"],
      preferences: {
        theme: "dark",
        chatNotifications: true,
        streamNotifications: true,
        autoplay: true,
        defaultVolume: 0.7,
        preferredQuality: "auto",
      },
      createdAt: new Date(),
      lastActiveAt: new Date(),
    };
  }

  private isModerator(user: User): boolean {
    return user.role === "moderator" || user.role === "admin";
  }

  private containsLinks(content: string): boolean {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return urlRegex.test(content);
  }

  private async persistState() {
    await this.ctx.storage.put("state", this.state);
  }

  private async handleMessagesAPI(request: Request): Promise<Response> {
    if (request.method === "GET") {
      const url = new URL(request.url);
      const limit = parseInt(url.searchParams.get("limit") ?? "50");
      const offset = parseInt(url.searchParams.get("offset") ?? "0");

      const messages = this.messageHistory.slice(offset, offset + limit);

      return new Response(JSON.stringify({ messages }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response("Method not allowed", { status: 405 });
  }

  private async handleUsersAPI(request: Request): Promise<Response> {
    if (request.method === "GET") {
      const users = Array.from(this.state.users.values());

      return new Response(JSON.stringify({ users }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response("Method not allowed", { status: 405 });
  }

  private async handleSettingsAPI(request: Request): Promise<Response> {
    if (request.method === "GET") {
      return new Response(JSON.stringify({ settings: this.settings }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    if (request.method === "PUT") {
      // Only allow moderators to update settings
      const newSettings = (await request.json()) as Partial<ChatRoomSettings>;
      this.settings = { ...this.settings, ...newSettings };
      this.state.settings = this.settings;

      await this.persistState();

      // Broadcast settings update
      this.broadcast({
        type: "settings.update",
        payload: this.settings,
        timestamp: new Date(),
      });

      return new Response(JSON.stringify({ settings: this.settings }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response("Method not allowed", { status: 405 });
  }

  // Enhanced methods for new features
  private async sendInitialState(websocket: WebSocket) {
    const session = this.sessions.get(websocket);
    if (!session) {
      return;
    }

    // Send current announcement
    const currentAnnouncement =
      await this.announcementManager.getCurrentAnnouncement();
    if (currentAnnouncement) {
      this.sendToClient(websocket, {
        type: "announcement.update",
        payload: {
          announcement: currentAnnouncement,
          message: currentAnnouncement.message,
        },
        timestamp: new Date(),
      });
    }

    // Send current view
    if (this.currentView) {
      this.sendToClient(websocket, {
        type: "view.update",
        payload: { view: this.currentView },
        timestamp: new Date(),
      });
    }

    // Send user info
    this.sendToClient(websocket, {
      type: "user.update",
      payload: {
        type: "info",
        user: {
          userId: session.user.id,
          displayName: session.user.displayName,
          isGuest: session.user.role === "viewer", // Simplified guest detection
          role: session.user.role,
          permissions: session.user.permissions,
        } as UnTelevisedUserInfo,
      },
      timestamp: new Date(),
    });
  }

  private async handleAnnouncementUpdate(
    user: User,
    payload: { message: string; type?: string }
  ) {
    // Check if user has permission to update announcements
    if (!user.permissions.includes("admin.access")) {
      return;
    }

    try {
      const { message } = payload;
      if (!message || typeof message !== "string") {
        return;
      }

      await this.announcementManager.setAnnouncement(message, user.id, {
        priority: "normal",
      });
    } catch (error) {
      console.error("Failed to update announcement:", error);
    }
  }

  private async handleViewUpdate(user: User, payload: { viewData: unknown }) {
    // Check if user has permission to update view
    if (!user.permissions.includes("video.mode.switch")) {
      return;
    }

    try {
      const { viewData: view } = payload;
      if (!view) {
        return;
      }

      const validation = validateViewData(view as ViewData);
      if (!validation.valid) {
        console.error("Invalid view data:", validation.errors);
        return;
      }

      this.currentView = view as ViewData;
      await this.ctx.storage.put("currentView", view);

      // Broadcast view update to all clients
      this.broadcast({
        type: "view.update",
        payload: { view },
        timestamp: new Date(),
      });
    } catch (error) {
      console.error("Failed to update view:", error);
    }
  }

  // Handle broadcast requests from AnnouncementManager
  async handleBroadcast(request: Request): Promise<Response> {
    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    try {
      const message: WebSocketMessage = await request.json();
      this.broadcast(message);
      return new Response("OK");
    } catch (error) {
      console.error("Failed to handle broadcast:", error);
      return new Response("Internal Server Error", { status: 500 });
    }
  }

  // Handle admin commands
  private async handleAdminCommand(user: User, command: string) {
    try {
      // Convert User to UnTelevisedUserInfo
      const userInfo: UnTelevisedUserInfo = {
        userId: user.id,
        username: user.username,
        displayName: user.displayName ?? user.username,
        isGuest: user.role === "viewer", // Simplified guest detection
        role: user.role,
        permissions: user.permissions,
      };

      // Process the command
      const result = await adminCommandProcessor.processCommand(command, {
        user: userInfo,
        roomId: this.state.id,
        timestamp: new Date(),
      });

      // Send result back to the user who executed the command
      const commandSession = Array.from(this.sessions.entries()).find(
        ([_, session]) => session.userId === user.id
      );

      if (commandSession) {
        this.sendToClient(commandSession[0], {
          type: "system.announcement",
          payload: {
            message: result.message,
            success: result.success,
            data: result.data,
          },
          timestamp: new Date(),
        });
      }

      // Handle command results that affect the room state
      if (result.success && result.data) {
        if (
          result.data.announcement &&
          typeof result.data.announcement === "string"
        ) {
          // Update announcement
          await this.announcementManager.setAnnouncement(
            result.data.announcement,
            user.id,
            { priority: "normal" }
          );
        }

        if (result.data.view) {
          // Update view
          const validation = validateViewData(result.data.view as ViewData);
          if (validation.valid) {
            this.currentView = result.data.view as ViewData;
            await this.ctx.storage.put("currentView", result.data.view);

            // Broadcast view update if specified
            if (result.broadcast) {
              this.broadcast({
                type: "view.update",
                payload: { view: result.data.view },
                timestamp: new Date(),
              });
            }
          }
        }

        // Handle user moderation actions
        if (
          result.data.action &&
          (result.data.action === "kick" || result.data.action === "ban") &&
          result.data.username &&
          typeof result.data.username === "string"
        ) {
          // Find and disconnect the target user
          const targetUsername = result.data.username;
          const targetSession = Array.from(this.sessions.entries()).find(
            ([_, session]) => session.user.username === targetUsername
          );

          if (targetSession) {
            const [targetWs] = targetSession;

            // Send notification to target user
            this.sendToClient(targetWs, {
              type: "system.announcement",
              payload: {
                message: `You have been ${result.data.action}ed. Reason: ${result.data.reason}`,
                success: false,
              },
              timestamp: new Date(),
            });

            // Disconnect the user
            setTimeout(() => {
              targetWs.close();
            }, 1000);
          }

          // Broadcast moderation action if specified
          if (result.broadcast) {
            this.broadcast({
              type: "system.announcement",
              payload: {
                message: `${result.data.username} has been ${result.data.action}ed by ${user.username}`,
                success: true,
              },
              timestamp: new Date(),
            });
          }
        }
      }
    } catch (error) {
      console.error("Failed to handle admin command:", error);

      // Send error back to the user
      const commandSession = Array.from(this.sessions.entries()).find(
        ([_, session]) => session.userId === user.id
      );

      if (commandSession) {
        this.sendToClient(commandSession[0], {
          type: "system.announcement",
          payload: {
            message: "Command execution failed",
            success: false,
          },
          timestamp: new Date(),
        });
      }
    }
  }
}

export default ChatRoom;
