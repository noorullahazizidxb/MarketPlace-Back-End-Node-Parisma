import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_RETENTION_DAYS,
  seedRetentionCutoff,
  seedRetentionEnd,
  outsideSeedRetention,
  withSeedRetention,
} from '../src/lib/seedRetention.js';
import { matchesWhere } from './helpers/matchesWhere.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const now = new Date('2026-12-08T02:30:00.000Z');
const daysAgo = (days) => new Date(now.getTime() - days * DAY_MS);

test('retention lasts 365 days', () => {
  assert.equal(SEED_RETENTION_DAYS, 365);
});

test('cutoff is exactly 365 days before now', () => {
  assert.deepEqual(seedRetentionCutoff(now), daysAgo(365));
});

test('retention end is exactly 365 days after seededAt', () => {
  assert.deepEqual(seedRetentionEnd(now), new Date(now.getTime() + 365 * DAY_MS));
});

test('where-fragment keeps real rows and expired seeds eligible', () => {
  assert.deepEqual(outsideSeedRetention(now), {
    OR: [{ seededAt: null }, { seededAt: { lte: daysAgo(365) } }],
  });
});

test('withSeedRetention composes with AND and leaves the caller clause untouched', () => {
  const where = { closingDate: { lt: now } };
  const snapshot = structuredClone(where);
  const composed = withSeedRetention(where, now);
  assert.deepEqual(composed, { AND: [snapshot, outsideSeedRetention(now)] });
  assert.deepEqual(where, snapshot);
});

test('protection boundary: seeded 10 days ago is protected, 365 and 366 days ago are not', () => {
  const fragment = outsideSeedRetention(now);
  assert.equal(matchesWhere({ seededAt: daysAgo(10) }, fragment), false);
  assert.equal(matchesWhere({ seededAt: new Date(daysAgo(365).getTime() + 1) }, fragment), false);
  assert.equal(matchesWhere({ seededAt: daysAgo(365) }, fragment), true);
  assert.equal(matchesWhere({ seededAt: daysAgo(366) }, fragment), true);
  assert.equal(matchesWhere({ seededAt: null }, fragment), true);
});
