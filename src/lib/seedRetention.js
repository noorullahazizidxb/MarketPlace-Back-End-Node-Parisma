// Seeded demo content (rows with a non-null `seededAt`) must stay visible for a full year,
// so every cleanup path composes `withSeedRetention` into its where-clause. Real user
// content has `seededAt = null` and keeps the normal cleanup rules.

const DAY_MS = 24 * 60 * 60 * 1000;

/** Number of days a seeded row is protected from every cleanup path. */
export const SEED_RETENTION_DAYS = 365;

/**
 * Instant at which the retention window of a row seeded at `seededAt` ends.
 * @param {Date} seededAt
 * @returns {Date}
 */
export function seedRetentionEnd(seededAt) {
  return new Date(seededAt.getTime() + SEED_RETENTION_DAYS * DAY_MS);
}

/**
 * Rows seeded at or before the returned instant are past retention and follow the normal rules.
 * @param {Date} [now]
 * @returns {Date}
 */
export function seedRetentionCutoff(now = new Date()) {
  return new Date(now.getTime() - SEED_RETENTION_DAYS * DAY_MS);
}

/**
 * Prisma where-fragment matching rows that cleanup may touch: real user rows and
 * seeded rows whose retention window has ended.
 * @param {Date} [now]
 * @returns {{ OR: object[] }}
 */
export function outsideSeedRetention(now = new Date()) {
  return { OR: [{ seededAt: null }, { seededAt: { lte: seedRetentionCutoff(now) } }] };
}

/**
 * Combines a cleanup where-clause with the seed retention rule without mutating it.
 * @param {object} where
 * @param {Date} [now]
 * @returns {{ AND: object[] }}
 */
export function withSeedRetention(where, now = new Date()) {
  return { AND: [where, outsideSeedRetention(now)] };
}
