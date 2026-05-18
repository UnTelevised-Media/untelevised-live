-- Drop old timestamp-based schedule and replace with day-of-week + hour schema.
-- The schedule repeats weekly; each slot belongs to a day (0=Sun…6=Sat) and
-- a start/end hour (0-23 / 1-24, where 24 = midnight end-of-day).

DROP TABLE IF EXISTS public.schedule_slots;

CREATE TABLE public.schedule_slots (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  title          TEXT        NOT NULL,
  description    TEXT,
  broadcast_type TEXT        NOT NULL
    CHECK (broadcast_type IN (
      'live-stream','vod-replay','documentary','news',
      'radio','community-event','special-event','off-air'
    )),
  day_of_week    SMALLINT    NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_hour     SMALLINT    NOT NULL CHECK (start_hour BETWEEN 0 AND 23),
  end_hour       SMALLINT    NOT NULL CHECK (end_hour BETWEEN 1 AND 24),
  stream_id      TEXT,
  tags           TEXT[],
  is_active      BOOLEAN     NOT NULL DEFAULT true,
  sort_order     INTEGER,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_end_after_start CHECK (end_hour > start_hour)
);

CREATE INDEX idx_schedule_active_day ON public.schedule_slots (day_of_week, start_hour)
  WHERE is_active = true;

ALTER TABLE public.schedule_slots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read access"
  ON public.schedule_slots FOR SELECT
  USING (true);

CREATE POLICY "Service role full access"
  ON public.schedule_slots
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_schedule_slots_updated_at ON public.schedule_slots;
CREATE TRIGGER trg_schedule_slots_updated_at
  BEFORE UPDATE ON public.schedule_slots
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
