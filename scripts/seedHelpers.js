import { seedRetentionEnd } from '../src/lib/seedRetention.js';

/**
 * Lifecycle fields every (re)seeded listing and blog gets so it stays active for the whole
 * retention window (stories only use `seededAt`).
 * @param {Date} runStart
 * @returns {{ seededAt: Date, expiresAt: Date }}
 */
export function seedLifecycle(runStart) {
  return { seededAt: runStart, expiresAt: seedRetentionEnd(runStart) };
}

/**
 * Natural key of a seeded listing, blog or story: its title among rows owned by seed accounts.
 * Rows owned by real users never match, so a reseed cannot modify them.
 * @param {string} ownerField - `userId` for listings/stories, `authorId` for blogs
 * @param {string[]} seedOwnerIds
 * @param {string} title
 */
export function seedOwnedWhere(ownerField, seedOwnerIds, title) {
  return { title, [ownerField]: { in: seedOwnerIds } };
}

/**
 * Vercel Blob `put` options: a stable pathname per entity, overwritten on every reseed.
 * @param {string} token
 */
export function blobPutOptions(token) {
  return { access: 'public', token, addRandomSuffix: false, allowOverwrite: true };
}

/**
 * @param {Date} date
 * @param {number} days
 * @returns {Date}
 */
export function addDays(date, days) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

/**
 * Counts created / updated / unchanged rows per model for the end-of-run summary.
 */
export function createSeedTally() {
  const counts = new Map();
  return {
    record(model, outcome) {
      const entry = counts.get(model) ?? { created: 0, updated: 0, unchanged: 0 };
      entry[outcome] += 1;
      counts.set(model, entry);
    },
    lines() {
      return [...counts].map(
        ([model, c]) => `${model}: created ${c.created}, updated ${c.updated}, unchanged ${c.unchanged}`,
      );
    },
  };
}

/**
 * Builds the find-then-update-or-create helper the seed uses for every model.
 * `ensure(model, where, { create, update })` returns the existing row untouched when no
 * `update` is given, updates it by `id` otherwise, or creates it from `create`. Composite-key
 * link rows (no `id` column) must therefore be create-only, which never reads `id`.
 * @param {object} prisma - Prisma client (injected so tests can pass a fake)
 * @param {ReturnType<typeof createSeedTally>} tally
 */
export function createEnsure(prisma, tally) {
  return async function ensure(model, where, { create, update }) {
    const delegate = prisma[model];
    const existing = await delegate.findFirst({ where });
    if (!existing) {
      tally.record(model, 'created');
      return delegate.create({ data: create });
    }
    if (!update) {
      tally.record(model, 'unchanged');
      return existing;
    }
    tally.record(model, 'updated');
    return delegate.update({ where: { id: existing.id }, data: update });
  };
}
