-- Migrate custom grid layouts from KV to D1
-- Default layouts (1x1, 2x2, 3x3) remain computed in code; only custom layouts are stored.
CREATE TABLE IF NOT EXISTS grid_layouts (
  id         TEXT PRIMARY KEY,
  name       TEXT    NOT NULL,
  rows       INTEGER NOT NULL,
  cols       INTEGER NOT NULL,
  cells      TEXT    NOT NULL, -- JSON GridCell[]
  created_at TEXT    NOT NULL,
  updated_at TEXT    NOT NULL
);
