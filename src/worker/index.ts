import { ChatRoom } from "../durable-objects/ChatRoom";

// Export the Durable Object class
export { ChatRoom };

// Environment interface for TypeScript
export interface Env {
  CHAT_ROOM: DurableObjectNamespace;
  STREAM_STATE: DurableObjectNamespace;
  STORAGE: R2Bucket;
  CACHE: KVNamespace;
  ANALYTICS: AnalyticsEngineDataset;
  AI: Ai;
}

// Main Worker fetch handler
export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);

    // Handle chat-related requests
    if (url.pathname.startsWith("/api/chat/")) {
      return handleChatRequest(request, env, ctx);
    }

    // Handle stream-related requests
    if (url.pathname.startsWith("/api/stream/")) {
      return handleStreamRequest(request, env, ctx);
    }

    // Handle static assets and Next.js pages
    return handleNextJSRequest(request, env, ctx);
  },
};

async function handleChatRequest(
  request: Request,
  env: Env,
  _ctx: ExecutionContext
): Promise<Response> {
  const url = new URL(request.url);
  const roomId = url.searchParams.get("roomId") || "main";

  // Get the ChatRoom Durable Object
  const id = env.CHAT_ROOM.idFromName(roomId);
  const chatRoom = env.CHAT_ROOM.get(id);

  // Forward the request to the Durable Object
  return chatRoom.fetch(request);
}

async function handleStreamRequest(
  request: Request,
  env: Env,
  _ctx: ExecutionContext
): Promise<Response> {
  const url = new URL(request.url);
  const streamId = url.searchParams.get("streamId") || "main";

  // Get the StreamState Durable Object
  const id = env.STREAM_STATE.idFromName(streamId);
  const streamState = env.STREAM_STATE.get(id);

  // Forward the request to the Durable Object
  return streamState.fetch(request);
}

async function handleNextJSRequest(
  request: Request,
  _env: Env,
  _ctx: ExecutionContext
): Promise<Response> {
  // This would typically be handled by Next.js on Cloudflare Pages
  // For now, return a simple response
  const url = new URL(request.url);

  if (url.pathname === "/") {
    return new Response(
      `
      <!DOCTYPE html>
      <html>
        <head>
          <title>UnTelevised Live</title>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
        </head>
        <body>
          <div id="__next">
            <h1>UnTelevised Live</h1>
            <p>Modern live streaming platform</p>
            <p>Chat and streaming services are running on Cloudflare Workers!</p>
          </div>
        </body>
      </html>
    `,
      {
        headers: {
          "Content-Type": "text/html",
        },
      }
    );
  }

  return new Response("Not Found", { status: 404 });
}

// WebSocket upgrade helper
export function upgradeWebSocket(request: Request): Response | null {
  const upgradeHeader = request.headers.get("Upgrade");
  if (upgradeHeader !== "websocket") {
    return null;
  }

  const webSocketPair = new WebSocketPair();
  const [client, _server] = Object.values(webSocketPair) as [
    WebSocket,
    WebSocket,
  ];

  return new Response(null, {
    status: 101,
    webSocket: client,
  });
}
