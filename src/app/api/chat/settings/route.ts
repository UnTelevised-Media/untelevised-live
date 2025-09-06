import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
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
    const apiUrl = new URL("/api/settings", "https://chat.untelevised.live");
    const response = await (
      chatRoom as { fetch: (url: string) => Promise<Response> }
    ).fetch(apiUrl.toString());
    const data = await response.json();

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching chat settings:", error);
    return NextResponse.json(
      { error: "Failed to fetch settings" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const roomId = url.searchParams.get("roomId") ?? "main";
    const body = await request.json();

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
    const apiUrl = new URL("/api/settings", "https://chat.untelevised.live");
    const response = await (
      chatRoom as {
        fetch: (url: string, options?: RequestInit) => Promise<Response>;
      }
    ).fetch(apiUrl.toString(), {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error updating chat settings:", error);
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}
