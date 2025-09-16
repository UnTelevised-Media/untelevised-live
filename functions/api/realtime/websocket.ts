interface Env {
  // Add any environment variables you need here
}

export async function onRequest(context: EventContext<Env, any, any>) {
  const { request, env } = context;

  if (request.headers.get("Upgrade") !== "websocket") {
    return new Response("Expected websocket", { status: 400 });
  }

  const { 0: client, 1: server } = new WebSocketPair();

  // Store sessions for real-time updates
  const sessions = new Set<WebSocket>();

  server.accept();
  sessions.add(server);

  // Handle incoming messages
  server.addEventListener("message", (event) => {
    try {
      const message = JSON.parse(event.data as string);

      // Handle subscription requests
      if (message.type === "subscribe") {
        // Client is subscribing to updates
        // Send acknowledgment
        server.send(
          JSON.stringify({
            type: "subscribed",
            timestamp: new Date(),
          })
        );
      } else if (message.type === "video.mode.update") {
        // Broadcast video mode update to all connected clients
        const updateMessage = JSON.stringify({
          type: "video.mode.changed",
          payload: message.payload,
          timestamp: new Date(),
        });

        for (const session of sessions) {
          try {
            session.send(updateMessage);
          } catch (error) {
            sessions.delete(session);
          }
        }
      }
    } catch (error) {
      console.error("Error parsing WebSocket message:", error);
    }
  });

  server.addEventListener("close", () => {
    sessions.delete(server);
  });

  server.addEventListener("error", (event) => {
    console.error("WebSocket error:", event);
    sessions.delete(server);
  });

  return new Response(null, {
    status: 101,
    webSocket: client,
  });
}
