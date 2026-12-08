import { outsideSeedRetention, withSeedRetention } from './seedRetention.js';

// Where-clauses for every listing, story and blog cleanup path (Vercel cron inline cleanup,
// cleanupService and the BullMQ workers). Kept pure so each path is testable without a
// database; each one excludes seeded rows still inside their retention window.

/** Non-approved listings created before `cutoff` (moderation purge). */
export function unapprovedListingsWhere(cutoff, now) {
  return withSeedRetention({ status: { not: 'APPROVED' }, createdAt: { lt: cutoff } }, now);
}

/** Listings in a stale status, neither PENDING nor APPROVED (daily purge). */
export function staleListingsWhere(now) {
  return withSeedRetention({ status: { notIn: ['PENDING', 'APPROVED'] } }, now);
}

/** Listings past `expiresAt` that are not marked EXPIRED yet (renewal cleanup). */
export function listingsToExpireWhere(now) {
  return withSeedRetention({ expiresAt: { lt: now }, status: { not: 'EXPIRED' } }, now);
}

/** Listings in `status` (one status or a list) last updated before `cutoff` (status cleanup). */
export function listingsInStatusBeforeWhere(status, cutoff, now) {
  const statusFilter = Array.isArray(status) ? { in: status } : status;
  return withSeedRetention({ status: statusFilter, updatedAt: { lt: cutoff } }, now);
}

/** Renew tokens already expired whose listing may be auto-drafted (renewal reminder). */
export function expiredRenewTokensWhere(now) {
  return { expiresAt: { lt: now }, listing: outsideSeedRetention(now) };
}

/** Renew tokens expiring by `until` whose listing owner gets a reminder (renewal reminder). */
export function renewTokensExpiringWhere(now, until) {
  return { expiresAt: { gt: now, lte: until }, listing: outsideSeedRetention(now) };
}

/** Stories created before `cutoff` (content cleanup). */
export function oldStoriesWhere(cutoff, now) {
  return withSeedRetention({ createdAt: { lt: cutoff } }, now);
}

/** Blogs created before `cutoff` (content cleanup worker). */
export function oldBlogsWhere(cutoff, now) {
  return withSeedRetention({ createdAt: { lt: cutoff } }, now);
}

/** Blogs created before `cutoff` or already past `expiresAt` (Vercel cron inline cleanup). */
export function oldOrExpiredBlogsWhere(cutoff, now) {
  return withSeedRetention({ OR: [{ createdAt: { lt: cutoff } }, { expiresAt: { lte: now } }] }, now);
}

/** Approved blogs expiring by `until` whose author gets a reminder (blog expiry phase 1). */
export function blogsExpiringWhere(now, until) {
  return withSeedRetention({ status: 'APPROVED', expiresAt: { gt: now, lte: until } }, now);
}

/** Non-pending blogs past `expiresAt` (blog expiry phase 2). */
export function expiredBlogsWhere(now) {
  return withSeedRetention({ expiresAt: { lte: now }, status: { not: 'PENDING' } }, now);
}
