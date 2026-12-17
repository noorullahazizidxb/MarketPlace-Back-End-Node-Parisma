-- Additive only: nullable WGS84 coordinates for the listing map and location picker. Existing rows keep NULL.
ALTER TABLE `Listing` ADD COLUMN `latitude` DOUBLE NULL;
ALTER TABLE `Listing` ADD COLUMN `longitude` DOUBLE NULL;
