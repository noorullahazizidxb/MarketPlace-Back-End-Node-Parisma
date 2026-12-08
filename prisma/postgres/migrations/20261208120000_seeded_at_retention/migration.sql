-- Additive only: nullable seededAt marks seeded rows for the 365-day cleanup retention. No existing data is touched.
ALTER TABLE "Listing" ADD COLUMN "seededAt" TIMESTAMP(3);
ALTER TABLE "Blog" ADD COLUMN "seededAt" TIMESTAMP(3);
ALTER TABLE "Story" ADD COLUMN "seededAt" TIMESTAMP(3);
CREATE INDEX "Listing_seededAt_idx" ON "Listing"("seededAt");
CREATE INDEX "Blog_seededAt_idx" ON "Blog"("seededAt");
CREATE INDEX "Story_seededAt_idx" ON "Story"("seededAt");
