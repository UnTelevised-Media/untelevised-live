-- Video mode configuration stored in D1 instead of KV
-- Single-row config table using a fixed key = 'current'
CREATE TABLE IF NOT EXISTS video_mode_config (
  key        TEXT PRIMARY KEY NOT NULL DEFAULT 'current',
  value      TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT
);
