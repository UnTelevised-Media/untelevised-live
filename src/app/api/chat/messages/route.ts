import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { chatMessages, users } from "@/lib/db/schema";
import { desc, eq, and } from "drizzle-orm";

// GET /api/chat/messages - Get chat messages (public endpoint)
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const roomId = url.searchParams.get("roomId") || "general";
  const limit = parseInt(url.searchParams.get("limit") || "50");
  const offset = parseInt(url.searchParams.get("offset") || "0");

  try {
    // Fetch messages with user information
    const messages = await db
      .select({
        id: chatMessages.id,
        content: chatMessages.content,
        roomId: chatMessages.roomId,
        createdAt: chatMessages.createdAt,
        user: {
          id: users.id,
          username: users.username,
          displayName: users.displayName,
          avatar: users.avatar,
          role: users.role,
        },
      })
      .from(chatMessages)
      .leftJoin(users, eq(chatMessages.userId, users.id))
      .where(eq(chatMessages.roomId, roomId))
      .orderBy(desc(chatMessages.createdAt))
      .limit(limit)
      .offset(offset);

    // Reverse to get chronological order (oldest first)
    const chronologicalMessages = messages.reverse();

    return NextResponse.json({
      success: true,
      messages: chronologicalMessages,
      roomId,
      total: messages.length,
    });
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
    const body = await request.json();
    const { roomId = "general", content } = body;

    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Message content is required",
        },
        { status: 400 }
      );
    }

    if (content.length > 500) {
      return NextResponse.json(
        {
          success: false,
          error: "Message too long (max 500 characters)",
        },
        { status: 400 }
      );
    }

    // Get user from auth token cookie
    const authToken = request.cookies.get("auth-token")?.value;
    if (!authToken) {
      return NextResponse.json(
        {
          success: false,
          error: "Authentication required",
        },
        { status: 401 }
      );
    }

    // Verify JWT token and get user
    const jwt = require("jsonwebtoken");
    let userId: string;
    try {
      const decoded = jwt.verify(authToken, process.env.JWT_SECRET) as any;
      userId = decoded.userId;
    } catch (error) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid authentication token",
        },
        { status: 401 }
      );
    }

    // Get user details
    const user = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (user.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "User not found",
        },
        { status: 404 }
      );
    }

    // Insert message into database
    const [newMessage] = await db
      .insert(chatMessages)
      .values({
        content: content.trim(),
        roomId,
        userId,
        createdAt: new Date(),
      })
      .returning();

    // Return the message with user info
    const messageWithUser = {
      id: newMessage.id,
      content: newMessage.content,
      roomId: newMessage.roomId,
      createdAt: newMessage.createdAt,
      user: {
        id: user[0].id,
        username: user[0].username,
        displayName: user[0].displayName,
        avatar: user[0].avatar,
        role: user[0].role,
      },
    };

    return NextResponse.json({
      success: true,
      message: messageWithUser,
    });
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
