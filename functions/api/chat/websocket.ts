export async function onRequest(context: EventContext<Env, any, any>) {
  const { request, env } = context;

  if (request.headers.get("Upgrade") !== "websocket") {
    return new Response("Expected websocket", { status: 400 });
  }

  const { 0: client, 1: server } = new WebSocketPair();

  // Store sessions for both chat and video mode updates
  const sessions = new Set<WebSocket>();

  server.accept();
  sessions.add(server);

  server.addEventListener("message", (event) => {
    try {
      const message = JSON.parse(event.data as string);

      // Handle different message types
      if (message.type === "chat.message") {
        // Broadcast chat message to all connected clients
        const messageStr = JSON.stringify({
          type: "chat.message",
          payload: {
            id: crypto.randomUUID(),
            body: message.payload?.body ?? "",
            author: {
              id: "guest",
              displayName: "Guest User",
              isGuest: true,
            },
            timestamp: new Date(),
          },
          timestamp: new Date(),
        });

        for (const session of sessions) {
          try {
            session.send(messageStr);
          } catch (error) {
            sessions.delete(session);
          }
        }
      } else if (message.type === "video.mode.subscribe") {
        // Client subscribing to video mode updates
        // Send current video mode if available
        // This will be handled by the admin panel when it updates the mode
      }
    } catch (error) {
      console.error("Error parsing message:", error);
    }
  });

  server.addEventListener("close", () => {
    sessions.delete(server);
  });

  server.addEventListener("error", () => {
    sessions.delete(server);
  });

  return new Response(null, {
    status: 101,
    webSocket: client,
  });
}

interface Env {
  CACHE?: KVNamespace;
  STORAGE?: R2Bucket;
}

interface EventContext<Env, CfProperties, Data> {
  request: Request;
  env: Env;
  ctx: ExecutionContext;
  data: Data;
  cf: CfProperties;
}
