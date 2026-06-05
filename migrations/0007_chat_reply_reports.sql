-- Add reply threading and mentions to chat messages
ALTER TABLE chat_messages ADD COLUMN reply_to TEXT;
ALTER TABLE chat_messages ADD COLUMN mentions TEXT NOT NULL DEFAULT '[]';

CREATE INDEX IF NOT EXISTS idx_chat_reply ON chat_messages(reply_to);

-- Message reports (user-level flagging)
CREATE TABLE IF NOT EXISTS message_reports (
  id                TEXT PRIMARY KEY,
  message_id        TEXT NOT NULL,
  message_content   TEXT NOT NULL,
  message_author_id TEXT NOT NULL,
  reporter_id       TEXT NOT NULL,
  reporter_username TEXT NOT NULL,
  reason            TEXT NOT NULL DEFAULT 'inappropriate',
  notes             TEXT,
  status            TEXT NOT NULL DEFAULT 'pending',
  reviewed_by       TEXT,
  reviewed_at       TEXT,
  created_at        TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_reports_message  ON message_reports(message_id);
CREATE INDEX IF NOT EXISTS idx_reports_reporter ON message_reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_reports_status   ON message_reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_author   ON message_reports(message_author_id);
