ALTER TABLE "Listing" ADD COLUMN "seededAt" DATETIME;
ALTER TABLE "Blog" ADD COLUMN "seededAt" DATETIME;
ALTER TABLE "Story" ADD COLUMN "seededAt" DATETIME;
CREATE INDEX "Listing_seededAt_idx" ON "Listing"("seededAt");
CREATE INDEX "Blog_seededAt_idx" ON "Blog"("seededAt");
CREATE INDEX "Story_seededAt_idx" ON "Story"("seededAt");
