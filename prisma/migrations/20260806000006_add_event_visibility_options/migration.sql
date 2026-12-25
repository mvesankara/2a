-- AlterTable: visibility and publication/registration flags on events
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "visibility" TEXT NOT NULL DEFAULT 'public';
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "allow_registrations" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "is_published" BOOLEAN NOT NULL DEFAULT false;
