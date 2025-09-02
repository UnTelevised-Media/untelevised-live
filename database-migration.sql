-- Migration to add password_hash column for local authentication
-- Run this in your Neon DB SQL editor

-- Add password_hash column to users table
ALTER TABLE "users" 
ADD COLUMN IF NOT EXISTS "password_hash" text;

-- Make stack_auth_id nullable (allow local auth without Stack Auth)
ALTER TABLE "users" 
ALTER COLUMN "stack_auth_id" DROP NOT NULL;

-- Verify the changes
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'users' 
ORDER BY ordinal_position;
