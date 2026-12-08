-- Additive only: nullable seededAt marks seeded rows for the 365-day cleanup retention.
ALTER TABLE `Listing` ADD COLUMN `seededAt` DATETIME(3) NULL;
ALTER TABLE `Blog` ADD COLUMN `seededAt` DATETIME(3) NULL;
ALTER TABLE `Story` ADD COLUMN `seededAt` DATETIME(3) NULL;
CREATE INDEX `Listing_seededAt_idx` ON `Listing`(`seededAt`);
CREATE INDEX `Blog_seededAt_idx` ON `Blog`(`seededAt`);
CREATE INDEX `Story_seededAt_idx` ON `Story`(`seededAt`);
