-- D1 initial schema for untelevised-live
-- Replaces KV storage for users, chat messages, moderation, filters, and appeals

-- ── Users ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  username      TEXT UNIQUE NOT NULL,
  email         TEXT UNIQUE,
  display_name  TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'viewer',
  permissions   TEXT NOT NULL DEFAULT '[]',
  password_hash TEXT NOT NULL,
  avatar        TEXT,
  is_guest      INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL,
  last_active_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_username      ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email         ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role          ON users(role);

-- ── Chat messages ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS chat_messages (
  id           TEXT PRIMARY KEY,
  room_id      TEXT NOT NULL DEFAULT 'main',
  user_id      TEXT NOT NULL,
  username     TEXT NOT NULL,
  display_name TEXT,
  avatar       TEXT,
  role         TEXT DEFAULT 'viewer',
  content      TEXT NOT NULL,
  type         TEXT NOT NULL DEFAULT 'message',
  metadata     TEXT NOT NULL DEFAULT '{}',
  is_deleted   INTEGER NOT NULL DEFAULT 0,
  deleted_by   TEXT,
  timestamp    TEXT NOT NULL,
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_chat_room_time ON chat_messages(room_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_chat_user      ON chat_messages(user_id);

-- ── Moderation log ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS moderation_log (
  id                  TEXT PRIMARY KEY,
  type                TEXT NOT NULL,
  target_type         TEXT NOT NULL DEFAULT 'user',
  target_id           TEXT NOT NULL,
  moderator_id        TEXT NOT NULL,
  moderator_username  TEXT,
  reason              TEXT,
  duration            INTEGER,
  expires_at          TEXT,
  metadata            TEXT NOT NULL DEFAULT '{}',
  created_at          TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_mod_log_target  ON moderation_log(target_id);
CREATE INDEX IF NOT EXISTS idx_mod_log_type    ON moderation_log(type);
CREATE INDEX IF NOT EXISTS idx_mod_log_created ON moderation_log(created_at);

-- ── Moderation profiles (per-user ban/warn state) ─────────────────────────────
CREATE TABLE IF NOT EXISTS moderation_profiles (
  user_id           TEXT PRIMARY KEY,
  warnings          INTEGER NOT NULL DEFAULT 0,
  moderation_score  INTEGER NOT NULL DEFAULT 100,
  is_banned         INTEGER NOT NULL DEFAULT 0,
  ban_expires_at    TEXT,
  is_muted          INTEGER NOT NULL DEFAULT 0,
  mute_expires_at   TEXT,
  last_moderated_at TEXT,
  notes             TEXT NOT NULL DEFAULT '[]'
);

-- ── Chat filters ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS chat_filters (
  id         TEXT PRIMARY KEY,
  type       TEXT NOT NULL DEFAULT 'word',
  pattern    TEXT NOT NULL,
  action     TEXT NOT NULL DEFAULT 'block',
  severity   TEXT NOT NULL DEFAULT 'low',
  is_active  INTEGER NOT NULL DEFAULT 1,
  duration   INTEGER,
  reason     TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_filters_pattern_type ON chat_filters(pattern, type);

-- ── Moderation appeals ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS moderation_appeals (
  id             TEXT PRIMARY KEY,
  user_id        TEXT NOT NULL,
  username       TEXT NOT NULL,
  ban_id         TEXT NOT NULL,
  reason         TEXT NOT NULL,
  message        TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'pending',
  reviewed_at    TEXT,
  reviewed_by    TEXT,
  reviewer_notes TEXT,
  submitted_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_appeals_user   ON moderation_appeals(user_id);
CREATE INDEX IF NOT EXISTS idx_appeals_status ON moderation_appeals(status);
CREATE INDEX IF NOT EXISTS idx_appeals_ban    ON moderation_appeals(ban_id);
