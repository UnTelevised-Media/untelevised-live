import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const roomId = url.searchParams.get("roomId") ?? "main";
  const userId = url.searchParams.get("userId");
  const token = url.searchParams.get("token");

  if (!userId || !token) {
    return new Response("Missing userId or token", { status: 400 });
  }

  // Get the Durable Object namespace
  const durableObjectNamespace = (
    globalThis as unknown as {
      CHAT_ROOM?: {
        idFromName: (name: string) => unknown;
        get: (id: unknown) => unknown;
      };
    }
  ).CHAT_ROOM;
  if (!durableObjectNamespace) {
    return new Response("Chat service unavailable", { status: 503 });
  }

  // Get the Durable Object ID for this room
  const id = durableObjectNamespace!.idFromName(roomId);
  const chatRoom = durableObjectNamespace!.get(id);

  // Forward the WebSocket request to the Durable Object
  const newUrl = new URL("/websocket", "https://chat.untelevised.live");
  newUrl.searchParams.set("userId", userId!);
  newUrl.searchParams.set("token", token);

  return (
    chatRoom as {
      fetch: (url: string, options?: RequestInit) => Promise<Response>;
    }
  ).fetch(newUrl.toString(), {
    headers: request.headers,
  });
}

// For development/testing without Cloudflare Workers
export async function POST(_request: NextRequest) {
  return new Response("WebSocket upgrade required", { status: 426 });
}
