-- Add rmtv broadcast type to schedule_slots CHECK constraint

ALTER TABLE public.schedule_slots
  DROP CONSTRAINT IF EXISTS schedule_slots_broadcast_type_check;

ALTER TABLE public.schedule_slots
  ADD CONSTRAINT schedule_slots_broadcast_type_check
  CHECK (broadcast_type IN (
    'live-stream','vod-replay','documentary','news',
    'radio','community-event','special-event','off-air','rmtv'
  ));
