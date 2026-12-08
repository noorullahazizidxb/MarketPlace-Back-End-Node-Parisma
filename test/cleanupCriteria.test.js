import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  blogsExpiringWhere,
  expiredBlogsWhere,
  expiredRenewTokensWhere,
  listingsInStatusBeforeWhere,
  listingsToExpireWhere,
  oldBlogsWhere,
  oldOrExpiredBlogsWhere,
  oldStoriesWhere,
  renewTokensExpiringWhere,
  staleListingsWhere,
  unapprovedListingsWhere,
} from '../src/lib/cleanupCriteria.js';
import { matchesWhere } from './helpers/matchesWhere.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const now = new Date('2026-12-08T02:30:00.000Z');
const daysAgo = (days) => new Date(now.getTime() - days * DAY_MS);
const daysAhead = (days) => new Date(now.getTime() + days * DAY_MS);

const seeds = {
  real: null,
  recentSeed: daysAgo(10),
  oldSeed: daysAgo(366),
};

// Each case pairs a builder with a row that matches it on every rule except seed retention.
const cases = [
  ['purgeUnapprovedOlderThan', unapprovedListingsWhere(daysAgo(2), now), { status: 'PENDING', createdAt: daysAgo(40) }],
  ['purgeStaleListing', staleListingsWhere(now), { status: 'REJECTED' }],
  ['renewalCleanupWorker', listingsToExpireWhere(now), { status: 'APPROVED', expiresAt: daysAgo(1) }],
  ['statusCleanupWorker SOLD/RENTED', listingsInStatusBeforeWhere(['SOLD', 'RENTED'], daysAgo(30), now), { status: 'SOLD', updatedAt: daysAgo(40) }],
  ['statusCleanupWorker DRAFT', listingsInStatusBeforeWhere('DRAFT', daysAgo(30), now), { status: 'DRAFT', updatedAt: daysAgo(40) }],
  ['statusCleanupWorker EXPIRED', listingsInStatusBeforeWhere('EXPIRED', daysAgo(30), now), { status: 'EXPIRED', updatedAt: daysAgo(40) }],
  ['content cleanup stories', oldStoriesWhere(daysAgo(30), now), { createdAt: daysAgo(40) }],
  ['content cleanup blogs', oldBlogsWhere(daysAgo(30), now), { createdAt: daysAgo(40) }],
  ['inline blog cleanup (old)', oldOrExpiredBlogsWhere(daysAgo(30), now), { createdAt: daysAgo(40), expiresAt: daysAhead(30) }],
  ['inline blog cleanup (expired)', oldOrExpiredBlogsWhere(daysAgo(30), now), { createdAt: daysAgo(5), expiresAt: daysAgo(1) }],
  ['blog expiry reminder', blogsExpiringWhere(now, daysAhead(7)), { status: 'APPROVED', expiresAt: daysAhead(3) }],
  ['blog expiry delete', expiredBlogsWhere(now), { status: 'APPROVED', expiresAt: daysAgo(1) }],
];

for (const [name, where, row] of cases) {
  test(`${name}: excludes seeds inside retention, includes expired seeds and real rows`, () => {
    assert.equal(matchesWhere({ ...row, seededAt: seeds.recentSeed }, where), false);
    assert.equal(matchesWhere({ ...row, seededAt: seeds.oldSeed }, where), true);
    assert.equal(matchesWhere({ ...row, seededAt: seeds.real }, where), true);
  });
}

const tokenCases = [
  ['renewal reminder auto-draft', expiredRenewTokensWhere(now), { expiresAt: daysAgo(1) }],
  ['renewal reminder notice', renewTokensExpiringWhere(now, daysAhead(3)), { expiresAt: daysAhead(2) }],
];

for (const [name, where, token] of tokenCases) {
  test(`${name}: filters on the listing's seed retention`, () => {
    assert.equal(matchesWhere({ ...token, listing: { seededAt: seeds.recentSeed } }, where), false);
    assert.equal(matchesWhere({ ...token, listing: { seededAt: seeds.oldSeed } }, where), true);
    assert.equal(matchesWhere({ ...token, listing: { seededAt: seeds.real } }, where), true);
  });
}

test('real rows keep the existing rules', () => {
  const real = { seededAt: null };
  assert.equal(matchesWhere({ ...real, status: 'APPROVED', createdAt: daysAgo(40) }, unapprovedListingsWhere(daysAgo(2), now)), false);
  assert.equal(matchesWhere({ ...real, status: 'PENDING', createdAt: daysAgo(1) }, unapprovedListingsWhere(daysAgo(2), now)), false);
  assert.equal(matchesWhere({ ...real, status: 'PENDING' }, staleListingsWhere(now)), false);
  assert.equal(matchesWhere({ ...real, status: 'EXPIRED', expiresAt: daysAgo(1) }, listingsToExpireWhere(now)), false);
  assert.equal(matchesWhere({ ...real, status: 'DRAFT', updatedAt: daysAgo(10) }, listingsInStatusBeforeWhere('DRAFT', daysAgo(30), now)), false);
  assert.equal(matchesWhere({ ...real, createdAt: daysAgo(10), expiresAt: null }, oldOrExpiredBlogsWhere(daysAgo(30), now)), false);
  assert.equal(matchesWhere({ ...real, status: 'PENDING', expiresAt: daysAgo(1) }, expiredBlogsWhere(now)), false);
  assert.equal(matchesWhere({ ...real, status: 'APPROVED', expiresAt: daysAhead(10) }, blogsExpiringWhere(now, daysAhead(7))), false);
});

test('builders compose the retention rule with AND', () => {
  assert.deepEqual(listingsInStatusBeforeWhere(['SOLD', 'RENTED'], daysAgo(30), now), {
    AND: [
      { status: { in: ['SOLD', 'RENTED'] }, updatedAt: { lt: daysAgo(30) } },
      { OR: [{ seededAt: null }, { seededAt: { lte: daysAgo(365) } }] },
    ],
  });
});
