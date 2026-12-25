-- AlterTable
ALTER TABLE "documents" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "job_title" TEXT,
ADD COLUMN     "locale" TEXT NOT NULL DEFAULT 'fr',
ADD COLUMN     "theme_preference" TEXT NOT NULL DEFAULT 'clair',
ADD COLUMN     "two_factor_enabled" BOOLEAN NOT NULL DEFAULT false;
