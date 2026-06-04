-- Migrate composition engine config from KV to D1
-- composition:status remains in KV (transient machine state)
-- composition:config moves here (persistent admin configuration)
CREATE TABLE IF NOT EXISTS composition_config (
  key        TEXT PRIMARY KEY NOT NULL DEFAULT 'current',
  value      TEXT NOT NULL,         -- JSON CompositionConfig
  updated_at TEXT NOT NULL
);
