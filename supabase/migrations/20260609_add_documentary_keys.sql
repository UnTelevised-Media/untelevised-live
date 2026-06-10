-- Add documentary_keys column to schedule_slots
-- Stores an array of R2 object keys (e.g. ["Documentaries/Title [Director] (YYYY).mp4"])
-- for documentary-type broadcast slots.
-- Run via Supabase Management API (CLI is broken).

ALTER TABLE schedule_slots
  ADD COLUMN IF NOT EXISTS documentary_keys text[] DEFAULT NULL;
