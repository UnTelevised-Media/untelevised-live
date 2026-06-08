-- Rename broadcast type 'live-stream' → 'protest-live-stream' to match app code,
-- then replace the CHECK constraint with the authoritative list from values.ts.
-- ORDER MATTERS: drop constraint first so the UPDATE isn't rejected by the old CHECK.

-- 1. Drop the old constraint so the data migration can proceed
ALTER TABLE public.schedule_slots
  DROP CONSTRAINT IF EXISTS schedule_slots_broadcast_type_check;

-- 2. Migrate any existing rows that still carry the old value
UPDATE public.schedule_slots
  SET broadcast_type = 'protest-live-stream'
  WHERE broadcast_type = 'live-stream';

-- 3. Add the corrected constraint matching BROADCAST_TYPE_VALUES in values.ts
ALTER TABLE public.schedule_slots
  ADD CONSTRAINT schedule_slots_broadcast_type_check
  CHECK (broadcast_type IN (
    'protest-live-stream','vod-replay','documentary','news',
    'radio','community-event','special-event','off-air','rmtv'
  ));
