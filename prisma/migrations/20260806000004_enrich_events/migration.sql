-- AlterTable: enrich events with image, category, format, capacity, featured flag
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "image_url" TEXT;
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "category" TEXT;
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "format" TEXT NOT NULL DEFAULT 'presentiel';
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "capacity" INTEGER;
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "is_featured" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex: speed up date-range filtering/sorting on events
CREATE INDEX IF NOT EXISTS "events_start_date_idx" ON "events"("start_date");

-- AlterTable: default participant status, avoid duplicate registrations
ALTER TABLE "event_participants" ALTER COLUMN "status" SET DEFAULT 'inscrit';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'event_participants_event_id_profile_id_key'
  ) THEN
    ALTER TABLE "event_participants" ADD CONSTRAINT "event_participants_event_id_profile_id_key" UNIQUE ("event_id", "profile_id");
  END IF;
END $$;
