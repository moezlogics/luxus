-- The live database already has these (they were added with `prisma db push`,
-- never as a migration). On a database created from the earlier migrations
-- they are missing, and the migrations after this one need them.
-- On the live server this migration is marked as applied, not run.

-- AlterTable
ALTER TABLE "blogs" ADD COLUMN     "canonical" TEXT,
ADD COLUMN     "seo_description" TEXT,
ADD COLUMN     "seo_title" TEXT;

-- AlterTable
ALTER TABLE "car_brands" ADD COLUMN     "canonical" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "car_categories" ADD COLUMN     "canonical" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "cars" ADD COLUMN     "canonical" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "metadata" ADD COLUMN     "canonical" TEXT;

-- CreateTable
CREATE TABLE "pages" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "excerpt" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "seo_title" TEXT NOT NULL DEFAULT '',
    "seo_description" TEXT NOT NULL DEFAULT '',
    "seo_keywords" TEXT NOT NULL DEFAULT '',
    "canonical" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "pages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "pages_slug_key" ON "pages"("slug");

-- CreateIndex
CREATE INDEX "pages_slug_idx" ON "pages"("slug");

-- CreateIndex
CREATE INDEX "pages_isPublished_idx" ON "pages"("isPublished");

-- CreateIndex
CREATE INDEX "pages_deletedAt_idx" ON "pages"("deletedAt");

