-- Migrate chat room settings from KV to D1
CREATE TABLE IF NOT EXISTS chat_room_settings (
  room_id             TEXT PRIMARY KEY,
  max_message_length  INTEGER NOT NULL DEFAULT 500,
  slow_mode           INTEGER NOT NULL DEFAULT 0,
  slow_mode_delay     INTEGER NOT NULL DEFAULT 5,
  moderation_enabled  INTEGER NOT NULL DEFAULT 1,
  allow_emotes        INTEGER NOT NULL DEFAULT 1,
  allow_links         INTEGER NOT NULL DEFAULT 0,
  allow_images        INTEGER NOT NULL DEFAULT 0,
  banned_words        TEXT    NOT NULL DEFAULT '["spam","scam","hack"]',
  moderators          TEXT    NOT NULL DEFAULT '[]',
  muted_users         TEXT    NOT NULL DEFAULT '[]',
  room_title          TEXT    NOT NULL,
  room_description    TEXT    NOT NULL DEFAULT 'Live chat for UnTelevised Live',
  is_public           INTEGER NOT NULL DEFAULT 1,
  max_users           INTEGER NOT NULL DEFAULT 1000,
  created_at          TEXT    NOT NULL,
  updated_at          TEXT    NOT NULL,
  updated_by          TEXT
);
