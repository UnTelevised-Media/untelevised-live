-- Schedule slots table for UnTelevised Live weekly programming guide

CREATE TABLE IF NOT EXISTS schedule_slots (
  id           UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  title        TEXT        NOT NULL,
  description  TEXT,
  broadcast_type TEXT      NOT NULL,
  start_time   TIMESTAMPTZ NOT NULL,
  end_time     TIMESTAMPTZ NOT NULL,
  stream_id    TEXT,
  tags         TEXT[],
  recurring    JSONB,
  is_active    BOOLEAN     DEFAULT true NOT NULL,
  created_at   TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at   TIMESTAMPTZ DEFAULT now() NOT NULL,

  CONSTRAINT valid_broadcast_type CHECK (
    broadcast_type IN (
      'live-stream', 'vod-replay', 'documentary', 'news',
      'radio', 'community-event', 'special-event', 'off-air'
    )
  ),
  CONSTRAINT end_after_start CHECK (end_time > start_time)
);

-- Index for fast time-range queries (the primary access pattern)
CREATE INDEX IF NOT EXISTS idx_schedule_slots_time_range
  ON schedule_slots (start_time, end_time)
  WHERE is_active = true;

-- Index for finding the current/next slot quickly
CREATE INDEX IF NOT EXISTS idx_schedule_slots_start_active
  ON schedule_slots (start_time)
  WHERE is_active = true;

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER schedule_slots_updated_at
  BEFORE UPDATE ON schedule_slots
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row-level security
ALTER TABLE schedule_slots ENABLE ROW LEVEL SECURITY;

-- Public read of active slots (anon + authenticated)
CREATE POLICY "public_read_active_slots"
  ON schedule_slots FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

-- Service role gets full access (used by admin/seed operations)
CREATE POLICY "service_role_all"
  ON schedule_slots FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
