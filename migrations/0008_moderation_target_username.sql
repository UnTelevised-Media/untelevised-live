-- Store target username directly on moderation_log rows so logs can display
-- usernames without a JOIN on every query.
ALTER TABLE moderation_log ADD COLUMN target_username TEXT;
