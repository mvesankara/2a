-- AlterTable
ALTER TABLE "articles" ALTER COLUMN "tags" DROP DEFAULT;

-- AlterTable
ALTER TABLE "events" ALTER COLUMN "format" DROP NOT NULL;
