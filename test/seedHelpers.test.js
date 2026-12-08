import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, blobPutOptions, createEnsure, createSeedTally, seedLifecycle, seedOwnedWhere } from '../scripts/seedHelpers.js';
import { seedRetentionEnd } from '../src/lib/seedRetention.js';
import {
  expiredBlogsWhere,
  listingsToExpireWhere,
  oldOrExpiredBlogsWhere,
  oldStoriesWhere,
} from '../src/lib/cleanupCriteria.js';
import { matchesWhere } from './helpers/matchesWhere.js';

const runStart = new Date('2026-12-08T10:00:00.000Z');

test('seedLifecycle stamps seededAt and expires at the end of the retention window', () => {
  assert.deepEqual(seedLifecycle(runStart), { seededAt: runStart, expiresAt: seedRetentionEnd(runStart) });
  assert.deepEqual(seedLifecycle(runStart).expiresAt, addDays(runStart, 365));
});

test('freshly seeded listings, blogs and stories survive every cleanup path for the whole window', () => {
  const lastDay = addDays(runStart, 364);
  const listing = { ...seedLifecycle(runStart), status: 'APPROVED', createdAt: runStart };
  const blog = { ...seedLifecycle(runStart), status: 'APPROVED', createdAt: runStart };
  const story = { seededAt: runStart, createdAt: runStart };
  assert.equal(matchesWhere(listing, listingsToExpireWhere(lastDay)), false);
  assert.equal(matchesWhere(blog, oldOrExpiredBlogsWhere(addDays(lastDay, -30), lastDay)), false);
  assert.equal(matchesWhere(blog, expiredBlogsWhere(lastDay)), false);
  assert.equal(matchesWhere(story, oldStoriesWhere(addDays(lastDay, -30), lastDay)), false);
});

test('seedOwnedWhere only matches rows owned by seed accounts', () => {
  const where = seedOwnedWhere('authorId', ['seed-1', 'seed-2'], 'Laptop checks every buyer should do before pickup');
  assert.equal(matchesWhere({ title: 'Laptop checks every buyer should do before pickup', authorId: 'seed-2' }, where), true);
  assert.equal(matchesWhere({ title: 'Laptop checks every buyer should do before pickup', authorId: 'real-user' }, where), false);
  assert.equal(matchesWhere({ title: 'Another title', authorId: 'seed-1' }, where), false);
});

test('blob uploads keep a stable pathname and may overwrite it on reseed', () => {
  assert.deepEqual(blobPutOptions('token-value'), {
    access: 'public',
    token: 'token-value',
    addRandomSuffix: false,
    allowOverwrite: true,
  });
});

test('createSeedTally summarises outcomes per model', () => {
  const tally = createSeedTally();
  tally.record('listing', 'updated');
  tally.record('blog', 'created');
  tally.record('blog', 'created');
  assert.deepEqual(tally.lines(), [
    'listing: created 0, updated 1, unchanged 0',
    'blog: created 2, updated 0, unchanged 0',
  ]);
});

// Fake delegate shaped like a composite-key model (no `id`): like Prisma, it rejects any
// attempt to select or update by `id`.
function compositeKeyDelegate(rows) {
  const calls = [];
  return {
    calls,
    async findFirst(args) {
      calls.push(['findFirst', args]);
      if (args.select?.id) throw new Error('Unknown field id for select statement');
      return rows.find((row) => Object.entries(args.where).every(([k, v]) => row[k] === v)) ?? null;
    },
    async create(args) {
      calls.push(['create', args]);
      rows.push(args.data);
      return args.data;
    },
    async update() {
      throw new Error('composite-key rows have no id to update by');
    },
  };
}

test('ensure creates and then reuses composite-key rows without touching an id', async () => {
  const link = compositeKeyDelegate([]);
  const tally = createSeedTally();
  const ensure = createEnsure({ link }, tally);
  const key = { jobId: 1, categoryId: 2 };
  assert.deepEqual(await ensure('link', key, { create: key }), key);
  assert.deepEqual(await ensure('link', key, { create: key }), key);
  assert.deepEqual(tally.lines(), ['link: created 1, updated 0, unchanged 1']);
  assert.equal(link.calls.filter(([name]) => name === 'create').length, 1);
});

test('ensure updates an existing row by id when update data is given', async () => {
  const updates = [];
  const delegate = {
    findFirst: async () => ({ id: 7, title: 'old' }),
    update: async (args) => { updates.push(args); return { id: 7, ...args.data }; },
  };
  const tally = createSeedTally();
  const row = await createEnsure({ item: delegate }, tally)('item', { title: 'old' }, { create: {}, update: { title: 'new' } });
  assert.deepEqual(updates, [{ where: { id: 7 }, data: { title: 'new' } }]);
  assert.deepEqual(row, { id: 7, title: 'new' });
  assert.deepEqual(tally.lines(), ['item: created 0, updated 1, unchanged 0']);
});
