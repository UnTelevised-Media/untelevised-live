-- Migration: Remove Stack Auth and enhance users table for Neon Auth
-- Created: 2025-09-02

-- Remove Stack Auth related columns and add new authentication fields
ALTER TABLE users 
  DROP COLUMN IF EXISTS stack_auth_id,
  ALTER COLUMN username SET NOT NULL,
  ALTER COLUMN password_hash SET NOT NULL,
  ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT FALSE NOT NULL,
  ADD COLUMN IF NOT EXISTS email_verification_token TEXT,
  ADD COLUMN IF NOT EXISTS password_reset_token TEXT,
  ADD COLUMN IF NOT EXISTS password_reset_expires_at TIMESTAMP;

-- Update role enum to use 'viewer' instead of 'user'
ALTER TABLE users 
  ALTER COLUMN role DROP DEFAULT,
  ALTER COLUMN role TYPE TEXT;

-- Update existing 'user' roles to 'viewer'
UPDATE users SET role = 'viewer' WHERE role = 'user';

-- Set new default
ALTER TABLE users 
  ALTER COLUMN role SET DEFAULT 'viewer';

-- Drop old index and create new ones
DROP INDEX IF EXISTS users_stack_auth_id_idx;
CREATE INDEX IF NOT EXISTS users_role_idx ON users(role);

-- Ensure all existing users have required fields
UPDATE users 
SET 
  username = COALESCE(username, 'user_' || SUBSTRING(id::text, 1, 8)),
  password_hash = COALESCE(password_hash, 'temp_hash_' || id::text)
WHERE username IS NULL OR password_hash IS NULL;
