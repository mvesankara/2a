-- AlterTable: editorial detail fields on events (all nullable, no data impact)
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "objectives" TEXT;
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "target_audience" TEXT;
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "recommended_equipment" TEXT;
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "contact_email" TEXT;
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "contact_phone" TEXT;

-- AlterTable: role of a participant within an event (default 'Participant')
ALTER TABLE "event_participants" ADD COLUMN IF NOT EXISTS "role" TEXT DEFAULT 'Participant';

-- CreateTable: event_schedule_items (programme horaire d'un événement)
CREATE TABLE IF NOT EXISTS "event_schedule_items" (
    "id" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "start_time" TEXT NOT NULL,
    "end_time" TEXT,
    "title" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_schedule_items_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "event_schedule_items" DROP CONSTRAINT IF EXISTS "event_schedule_items_event_id_fkey";
ALTER TABLE "event_schedule_items" ADD CONSTRAINT "event_schedule_items_event_id_fkey"
  FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable: documents can now also belong to an event (nullable, mirrors project_id)
ALTER TABLE "documents" ADD COLUMN IF NOT EXISTS "event_id" TEXT;

ALTER TABLE "documents" DROP CONSTRAINT IF EXISTS "documents_event_id_fkey";
ALTER TABLE "documents" ADD CONSTRAINT "documents_event_id_fkey"
  FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE SET NULL ON UPDATE CASCADE;
