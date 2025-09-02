-- Migration: Add password_hash column to users table for local authentication
-- This allows users to register and login without Stack Auth

ALTER TABLE "users" 
ADD COLUMN "password_hash" text;

-- Make stackAuthId nullable since we now support local auth
ALTER TABLE "users" 
ALTER COLUMN "stack_auth_id" DROP NOT NULL;
