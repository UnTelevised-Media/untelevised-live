-- Migrate streams and stream submissions from KV to D1
CREATE TABLE IF NOT EXISTS streams (
  id            TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  url           TEXT NOT NULL,
  type          TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'offline',
  quality       TEXT,
  thumbnail     TEXT,
  metadata      TEXT,         -- JSON StreamMetadata
  submitted_by  TEXT,
  approved_at   TEXT,         -- NULL means not via submission workflow
  is_on_wall    INTEGER NOT NULL DEFAULT 0,
  wall_position INTEGER,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_streams_status     ON streams(status);
CREATE INDEX IF NOT EXISTS idx_streams_type       ON streams(type);
CREATE INDEX IF NOT EXISTS idx_streams_updated_at ON streams(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_streams_wall       ON streams(is_on_wall, wall_position);

CREATE TABLE IF NOT EXISTS stream_submissions (
  id               TEXT PRIMARY KEY,
  url              TEXT NOT NULL,
  title            TEXT NOT NULL,
  type             TEXT NOT NULL,
  submitted_by     TEXT,
  submitted_at     TEXT NOT NULL,
  status           TEXT NOT NULL DEFAULT 'pending',
  reviewed_by      TEXT,
  reviewed_at      TEXT,
  rejection_reason TEXT
);

CREATE INDEX IF NOT EXISTS idx_stream_submissions_status ON stream_submissions(status);
