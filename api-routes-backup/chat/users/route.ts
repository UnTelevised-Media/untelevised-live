import { NextRequest, NextResponse } from "next/server";

export default async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const roomId = url.searchParams.get("roomId") ?? "main";

  try {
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
      return NextResponse.json(
        { error: "Chat service unavailable" },
        { status: 503 }
      );
    }

    // Get the Durable Object ID for this room
    const id = durableObjectNamespace!.idFromName(roomId);
    const chatRoom = durableObjectNamespace!.get(id);

    // Forward the request to the Durable Object
    const apiUrl = new URL("/api/users", "https://chat.untelevised.live");
    const response = await (
      chatRoom as { fetch: (url: string) => Promise<Response> }
    ).fetch(apiUrl.toString());
    const data = await response.json();

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching chat users:", error);
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 }
    );
  }
}
