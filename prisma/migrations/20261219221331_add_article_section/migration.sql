-- AlterTable
ALTER TABLE "articles" ADD COLUMN     "section" TEXT NOT NULL DEFAULT 'vie_associative';

-- CreateIndex
CREATE INDEX "articles_published_visibility_section_idx" ON "articles"("published", "visibility", "section");
