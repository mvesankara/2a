ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "is_important" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS "notifications_user_id_idx" ON "notifications"("user_id");
