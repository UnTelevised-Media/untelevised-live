import { NextRequest } from "next/server";
import { WebSocketServer, WebSocket } from "ws";
import { ChatManager } from "@/lib/chat/chat-manager";
import { nanoid } from "nanoid";
import {
  validateRequestBody,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/validation/utils";
import { z } from "zod";

const RoomStatsSchema = z.object({
  roomId: z.string().optional(),
});

// Global WebSocket server instance
let wss: WebSocketServer | null = null;

// Initialize WebSocket server
function initWebSocketServer() {
  if (!wss) {
    wss = new WebSocketServer({
      port: parseInt(process.env.WS_PORT || "8080"),
      path: "/api/chat/ws",
    });

    const chatManager = ChatManager.getInstance();

    // Cleanup interval
    setInterval(() => {
      chatManager.cleanup();
    }, 30000); // Every 30 seconds

    wss.on("connection", async (ws: WebSocket, request) => {
      const connectionId = nanoid();
      let userId: string | null = null;
      let roomId = "general"; // Default room

      console.log(`New WebSocket connection: ${connectionId}`);

      ws.on("message", async (data) => {
        try {
          const message = JSON.parse(data.toString());

          switch (message.type) {
            case "auth":
              try {
                // TODO: Implement Stack Auth token verification
                // For now, allow anonymous connections
                const user = {
                  id: "anonymous",
                  username: "Anonymous",
                  displayName: "Anonymous User",
                  role: "user",
                };

                userId = user.id;
                roomId = message.roomId || "general";

                // Add user to chat room
                chatManager.addUserToRoom(
                  roomId,
                  connectionId,
                  {
                    userId: user.id,
                    username: user.username,
                    displayName: user.displayName,
                    avatar: undefined,
                    role: "user" as const,
                  },
                  ws
                );

                ws.send(
                  JSON.stringify({
                    type: "auth_success",
                    connectionId,
                    roomId,
                  })
                );
              } catch (error) {
                console.error("Authentication error:", error);
                ws.send(
                  JSON.stringify({
                    type: "error",
                    message: "Authentication failed",
                  })
                );
                ws.close();
              }
              break;

            case "send_message":
              if (!userId) {
                ws.send(
                  JSON.stringify({
                    type: "error",
                    message: "Not authenticated",
                  })
                );
                return;
              }

              const success = chatManager.sendMessage(
                roomId,
                connectionId,
                message.content
              );

              if (!success) {
                ws.send(
                  JSON.stringify({
                    type: "error",
                    message: "Message rate limited or failed to send",
                  })
                );
              }
              break;

            case "join_room":
              if (!userId) {
                ws.send(
                  JSON.stringify({
                    type: "error",
                    message: "Not authenticated",
                  })
                );
                return;
              }

              // Leave current room
              if (roomId) {
                chatManager.removeUserFromRoom(roomId, connectionId);
              }

              // Join new room
              roomId = message.roomId;
              // TODO: Get user info from Stack Auth
              const user = {
                userId: userId,
                username: "Anonymous",
                displayName: "Anonymous User",
                avatar: undefined,
                role: "user" as const,
              };

              chatManager.addUserToRoom(roomId, connectionId, user, ws);
              break;

            case "ping":
              ws.send(JSON.stringify({ type: "pong" }));
              break;

            default:
              ws.send(
                JSON.stringify({
                  type: "error",
                  message: "Unknown message type",
                })
              );
          }
        } catch (error) {
          console.error("Error processing WebSocket message:", error);
          ws.send(
            JSON.stringify({
              type: "error",
              message: "Invalid message format",
            })
          );
        }
      });

      ws.on("close", () => {
        console.log(`WebSocket connection closed: ${connectionId}`);
        if (roomId) {
          chatManager.removeUserFromRoom(roomId, connectionId);
        }
      });

      ws.on("error", (error) => {
        console.error(`WebSocket error for connection ${connectionId}:`, error);
        if (roomId) {
          chatManager.removeUserFromRoom(roomId, connectionId);
        }
      });

      // Send initial ping
      ws.send(JSON.stringify({ type: "connected", connectionId }));
    });

    console.log(
      `WebSocket server started on port ${process.env.WS_PORT || "8080"}`
    );
  }

  return wss;
}

// HTTP endpoint for WebSocket upgrade (Next.js App Router)
export async function GET(request: NextRequest) {
  // Initialize WebSocket server if not already done
  initWebSocketServer();

  // For development, we'll return connection info
  return new Response(
    JSON.stringify({
      message: "WebSocket server is running",
      port: process.env.WS_PORT || "8080",
      path: "/api/chat/ws",
    }),
    {
      headers: { "Content-Type": "application/json" },
    }
  );
}

// Chat room statistics endpoint
export async function POST(request: NextRequest) {
  try {
    // Validate request body
    const validation = await validateRequestBody(request, RoomStatsSchema);
    if ("error" in validation) {
      return validation.error;
    }

    const { roomId } = validation.data;

    const chatManager = ChatManager.getInstance();
    const stats = chatManager.getRoomStats(roomId || "general");

    return new Response(
      JSON.stringify({
        success: true,
        stats,
      }),
      {
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error getting chat stats:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: "Failed to get chat statistics",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
