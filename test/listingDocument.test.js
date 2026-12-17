import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toListingSearchDocument } from '../src/search/listingDocument.js';

const createdAt = new Date('2026-12-01T08:00:00.000Z');
const updatedAt = new Date('2026-12-02T08:00:00.000Z');

const listing = {
  id: 'cl_1',
  title: 'Toyota Corolla 2015',
  description: 'Well maintained sedan.',
  category: { id: 4, slug: 'cars' },
  listingType: 'SALE',
  status: 'APPROVED',
  price: '850000.00',
  currency: 'AFN',
  location: 'Shahr-e Naw, Kabul',
  address: 'House 5, Street 2, Shahr-e Naw, Kabul',
  latitude: 34.5281,
  longitude: 69.1723,
  userId: 'usr_1',
  createdAt,
  updatedAt,
  seededAt: null,
};

test('search document carries the coordinates and the human-readable labels', () => {
  assert.deepEqual(toListingSearchDocument(listing), {
    id: 'cl_1',
    title: 'Toyota Corolla 2015',
    description: 'Well maintained sedan.',
    category: 'cars',
    listingType: 'SALE',
    status: 'APPROVED',
    price: 850000,
    currency: 'AFN',
    location: 'Shahr-e Naw, Kabul',
    address: 'House 5, Street 2, Shahr-e Naw, Kabul',
    latitude: 34.5281,
    longitude: 69.1723,
    userId: 'usr_1',
    createdAt,
    updatedAt,
  });
});

test('listings without coordinates serialize them as null', () => {
  const document = toListingSearchDocument({ ...listing, latitude: null, longitude: null, address: null });
  assert.equal(document.latitude, null);
  assert.equal(document.longitude, null);
  assert.equal(document.address, null);
});
