import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  uuid,
  varchar,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Users table - enhanced for Neon Auth
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").unique().notNull(),
    username: text("username").unique().notNull(),
    displayName: text("display_name"),
    avatar: text("avatar"),
    passwordHash: text("password_hash").notNull(), // Required for authentication
    role: text("role", { enum: ["viewer", "streamer", "moderator", "admin"] })
      .default("viewer")
      .notNull(),
    permissions: jsonb("permissions").$type<string[]>().default([]),
    preferences: jsonb("preferences")
      .$type<{
        theme?: string;
        notifications?: boolean;
        chatSettings?: {
          showTimestamps?: boolean;
          showEmotes?: boolean;
          fontSize?: "small" | "medium" | "large";
        };
      }>()
      .default({}),
    isActive: boolean("is_active").default(true).notNull(),
    lastLoginAt: timestamp("last_login_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    emailVerificationToken: text("email_verification_token"),
    passwordResetToken: text("password_reset_token"),
    passwordResetExpiresAt: timestamp("password_reset_expires_at"),
  },
  (table) => ({
    emailIdx: index("users_email_idx").on(table.email),
    usernameIdx: index("users_username_idx").on(table.username),
    roleIdx: index("users_role_idx").on(table.role),
  })
);

// Streams table - for user-submitted and admin-managed streams
export const streams = pgTable(
  "streams",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    description: text("description"),
    url: text("url").notNull(),
    type: text("type", {
      enum: ["hls", "dash", "rtmp", "youtube", "twitch"],
    }).notNull(),
    platform: text("platform"), // e.g., 'youtube', 'twitch', 'custom'
    platformId: text("platform_id"), // Platform-specific ID
    thumbnailUrl: text("thumbnail_url"),
    status: text("status", {
      enum: ["pending", "approved", "rejected", "live", "offline", "archived"],
    })
      .default("pending")
      .notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    isOnStreamWall: boolean("is_on_stream_wall").default(false).notNull(),
    streamWallPosition: integer("stream_wall_position"), // Position in stream wall grid
    submittedById: uuid("submitted_by_id").references(() => users.id),
    approvedById: uuid("approved_by_id").references(() => users.id),
    metadata: jsonb("metadata")
      .$type<{
        quality?: string;
        bitrate?: number;
        resolution?: string;
        duration?: number;
        viewerCount?: number;
        tags?: string[];
        language?: string;
      }>()
      .default({}),
    archivedAt: timestamp("archived_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    statusIdx: index("streams_status_idx").on(table.status),
    submittedByIdx: index("streams_submitted_by_idx").on(table.submittedById),
    streamWallIdx: index("streams_stream_wall_idx").on(table.isOnStreamWall),
    platformIdx: index("streams_platform_idx").on(
      table.platform,
      table.platformId
    ),
  })
);

// Stream submissions - tracking user stream submissions
export const streamSubmissions = pgTable(
  "stream_submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    streamId: uuid("stream_id").references(() => streams.id),
    originalUrl: text("original_url").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    status: text("status", { enum: ["pending", "approved", "rejected"] })
      .default("pending")
      .notNull(),
    rejectionReason: text("rejection_reason"),
    reviewedById: uuid("reviewed_by_id").references(() => users.id),
    reviewedAt: timestamp("reviewed_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("stream_submissions_user_idx").on(table.userId),
    statusIdx: index("stream_submissions_status_idx").on(table.status),
  })
);

// Stream wall layouts - for admin configuration
export const streamWallLayouts = pgTable(
  "stream_wall_layouts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    description: text("description"),
    gridConfig: jsonb("grid_config")
      .$type<{
        rows: number;
        columns: number;
        aspectRatio?: string;
        gaps?: number;
      }>()
      .notNull(),
    streamPositions: jsonb("stream_positions")
      .$type<{
        [key: string]: {
          streamId: string;
          x: number;
          y: number;
          width: number;
          height: number;
        };
      }>()
      .default({}),
    isActive: boolean("is_active").default(false).notNull(),
    createdById: uuid("created_by_id")
      .references(() => users.id)
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    activeIdx: index("stream_wall_layouts_active_idx").on(table.isActive),
  })
);

// Chat messages - for storing chat messages
export const chatMessages = pgTable(
  "chat_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    content: text("content").notNull(),
    roomId: text("room_id").default("general").notNull(),
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    roomIdx: index("chat_messages_room_idx").on(table.roomId),
    userIdx: index("chat_messages_user_idx").on(table.userId),
    createdAtIdx: index("chat_messages_created_at_idx").on(table.createdAt),
  })
);

// User sessions - for tracking active users
export const userSessions = pgTable(
  "user_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    sessionToken: text("session_token").unique().notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    isActive: boolean("is_active").default(true).notNull(),
    lastActivityAt: timestamp("last_activity_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    expiresAt: timestamp("expires_at").notNull(),
  },
  (table) => ({
    userIdx: index("user_sessions_user_idx").on(table.userId),
    tokenIdx: index("user_sessions_token_idx").on(table.sessionToken),
    activeIdx: index("user_sessions_active_idx").on(table.isActive),
  })
);

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  submittedStreams: many(streams, { relationName: "submittedStreams" }),
  approvedStreams: many(streams, { relationName: "approvedStreams" }),
  streamSubmissions: many(streamSubmissions),
  createdLayouts: many(streamWallLayouts),
  sessions: many(userSessions),
  chatMessages: many(chatMessages),
}));

export const streamsRelations = relations(streams, ({ one }) => ({
  submittedBy: one(users, {
    fields: [streams.submittedById],
    references: [users.id],
    relationName: "submittedStreams",
  }),
  approvedBy: one(users, {
    fields: [streams.approvedById],
    references: [users.id],
    relationName: "approvedStreams",
  }),
}));

export const streamSubmissionsRelations = relations(
  streamSubmissions,
  ({ one }) => ({
    user: one(users, {
      fields: [streamSubmissions.userId],
      references: [users.id],
    }),
    stream: one(streams, {
      fields: [streamSubmissions.streamId],
      references: [streams.id],
    }),
    reviewedBy: one(users, {
      fields: [streamSubmissions.reviewedById],
      references: [users.id],
    }),
  })
);

export const streamWallLayoutsRelations = relations(
  streamWallLayouts,
  ({ one }) => ({
    createdBy: one(users, {
      fields: [streamWallLayouts.createdById],
      references: [users.id],
    }),
  })
);

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  user: one(users, {
    fields: [chatMessages.userId],
    references: [users.id],
  }),
}));

export const userSessionsRelations = relations(userSessions, ({ one }) => ({
  user: one(users, {
    fields: [userSessions.userId],
    references: [users.id],
  }),
}));

// Export types
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Stream = typeof streams.$inferSelect;
export type NewStream = typeof streams.$inferInsert;
export type StreamSubmission = typeof streamSubmissions.$inferSelect;
export type NewStreamSubmission = typeof streamSubmissions.$inferInsert;
export type StreamWallLayout = typeof streamWallLayouts.$inferSelect;
export type NewStreamWallLayout = typeof streamWallLayouts.$inferInsert;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type NewChatMessage = typeof chatMessages.$inferInsert;
export type UserSession = typeof userSessions.$inferSelect;
export type NewUserSession = typeof userSessions.$inferInsert;
