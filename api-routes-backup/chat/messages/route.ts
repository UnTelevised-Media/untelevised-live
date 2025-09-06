import { NextRequest, NextResponse } from "next/server";
import { validateRequestBody } from "@/lib/validation/utils";
import { ChatMessageSchema } from "@/lib/validation/schemas";

// GET /api/chat/messages - Get chat messages (public endpoint)
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const roomId = url.searchParams.get("roomId") ?? "general";

  try {
    // Get the Durable Object namespace for chat
    const durableObjectNamespace = (
      globalThis as unknown as {
        CHAT_ROOM?: {
          idFromName: (name: string) => unknown;
          get: (id: unknown) => unknown;
        };
      }
    ).CHAT_ROOM;
    if (!durableObjectNamespace) {
      return NextResponse.json(
        {
          success: false,
          error: "Chat service unavailable",
          messages: [],
        },
        { status: 503 }
      );
    }

    // Get the Durable Object ID for this room
    const id = durableObjectNamespace!.idFromName(roomId);
    const chatRoom = durableObjectNamespace!.get(id);

    // Forward the request to the Durable Object
    const apiUrl = new URL("/api/messages", "https://chat.untelevised.live");
    apiUrl.searchParams.set("roomId", roomId);
    apiUrl.searchParams.set("limit", url.searchParams.get("limit") ?? "50");
    apiUrl.searchParams.set("offset", url.searchParams.get("offset") ?? "0");

    const response = await (
      chatRoom as { fetch: (url: string) => Promise<Response> }
    ).fetch(apiUrl.toString());
    const data = await response.json();

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching chat messages:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch messages",
        messages: [],
      },
      { status: 500 }
    );
  }
}

// POST /api/chat/messages - Send a chat message (requires authentication)
export async function POST(request: NextRequest) {
  try {
    // Validate request body
    const validation = await validateRequestBody(request, ChatMessageSchema);
    if ("error" in validation) {
      return validation.error;
    }

    const { roomId = "general", content } = validation.data;

    // Get the Durable Object namespace for chat
    const durableObjectNamespace = (
      globalThis as unknown as {
        CHAT_ROOM?: {
          idFromName: (name: string) => unknown;
          get: (id: unknown) => unknown;
        };
      }
    ).CHAT_ROOM;
    if (!durableObjectNamespace) {
      return NextResponse.json(
        {
          success: false,
          error: "Chat service unavailable",
        },
        { status: 503 }
      );
    }

    // Get the Durable Object ID for this room
    const id = durableObjectNamespace!.idFromName(roomId);
    const chatRoom = durableObjectNamespace!.get(id);

    // Forward the request to the Durable Object
    const apiUrl = new URL("/api/messages", "https://chat.untelevised.live");
    const response = await (
      chatRoom as {
        fetch: (url: string, options?: RequestInit) => Promise<Response>;
      }
    ).fetch(apiUrl.toString(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ roomId, content }),
    });

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error posting chat message:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to post message",
      },
      { status: 500 }
    );
  }
}
