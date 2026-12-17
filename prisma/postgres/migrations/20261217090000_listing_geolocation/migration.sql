-- Additive only: nullable WGS84 coordinates for the listing map and location picker. Metadata-only
-- change on PostgreSQL 11+ (no table rewrite, no backfill); existing rows keep NULL. Safe to re-run.
ALTER TABLE "Listing" ADD COLUMN IF NOT EXISTS "latitude" DOUBLE PRECISION;
ALTER TABLE "Listing" ADD COLUMN IF NOT EXISTS "longitude" DOUBLE PRECISION;
