import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createListingSchema, listingLocationUpdateSchema } from '../src/validation/listing.js';

const PAIR_MESSAGE = '"latitude" and "longitude" must be provided together';

const baseListing = {
  title: '2BR Apartment for Rent',
  description: 'Nice 2 bedroom apartment near the market.',
  price: 200,
  listingType: 'RENT',
  categoryId: 1,
};

const validateCreate = (extra) => createListingSchema.validate({ ...baseListing, ...extra });

test('create without coordinates behaves as before', () => {
  const { error, value } = validateCreate({ location: 'Kabul', address: 'Street 1' });
  assert.equal(error, undefined);
  assert.equal('latitude' in value, false);
  assert.equal('longitude' in value, false);
});

test('create accepts numeric coordinates and coerces multipart numeric strings', () => {
  for (const [latitude, longitude] of [[34.5553, 69.2075], ['34.5553', '69.2075']]) {
    const { error, value } = validateCreate({ latitude, longitude });
    assert.equal(error, undefined);
    assert.equal(value.latitude, 34.5553);
    assert.equal(value.longitude, 69.2075);
  }
});

test('coordinate ranges are inclusive at the bounds and rejected beyond them', () => {
  for (const [latitude, longitude] of [[90, 180], [-90, -180], [0, 0]]) {
    assert.equal(validateCreate({ latitude, longitude }).error, undefined, `${latitude},${longitude}`);
  }
  assert.equal(validateCreate({ latitude: 90.0001, longitude: 0 }).error.message, '"latitude" must be less than or equal to 90');
  assert.equal(validateCreate({ latitude: -91, longitude: 0 }).error.message, '"latitude" must be greater than or equal to -90');
  assert.equal(validateCreate({ latitude: 0, longitude: 180.5 }).error.message, '"longitude" must be less than or equal to 180');
  assert.equal(validateCreate({ latitude: 0, longitude: '-181' }).error.message, '"longitude" must be greater than or equal to -180');
});

test('non-numeric coordinates are rejected', () => {
  assert.equal(validateCreate({ latitude: 'north', longitude: 69 }).error.message, '"latitude" must be a number');
  assert.equal(validateCreate({ latitude: 34, longitude: true }).error.message, '"longitude" must be a number');
});

test('both-or-neither: one coordinate without the other is rejected', () => {
  assert.equal(validateCreate({ latitude: 34.5 }).error.message, PAIR_MESSAGE);
  assert.equal(validateCreate({ longitude: '69.2' }).error.message, PAIR_MESSAGE);
  assert.equal(listingLocationUpdateSchema.validate({ latitude: 34.5, longitude: null }).error.message, PAIR_MESSAGE);
});

test('an empty string paired with a number is rejected on create and update', () => {
  for (const [latitude, longitude] of [['', 69.2], ['34.5', '']]) {
    assert.equal(validateCreate({ latitude, longitude }).error.message, PAIR_MESSAGE);
    assert.equal(listingLocationUpdateSchema.validate({ latitude, longitude }).error.message, PAIR_MESSAGE);
  }
});

test('create treats empty strings as not provided', () => {
  const { error, value } = validateCreate({ latitude: '', longitude: '' });
  assert.equal(error, undefined);
  assert.equal('latitude' in value, false);
  assert.equal('longitude' in value, false);
});

test('update treats empty strings as clear so one multipart request can unset both', () => {
  const { error, value } = listingLocationUpdateSchema.validate({ title: 'Updated', latitude: '', longitude: '' });
  assert.equal(error, undefined);
  assert.deepEqual(value, { title: 'Updated', latitude: null, longitude: null });
});

test('update accepts null and empty string mixed to clear both', () => {
  const { error, value } = listingLocationUpdateSchema.validate({ latitude: null, longitude: '' });
  assert.equal(error, undefined);
  assert.deepEqual(value, { latitude: null, longitude: null });
  assert.equal(listingLocationUpdateSchema.validate({ longitude: '' }).error.message, PAIR_MESSAGE);
});

test('update accepts null for both coordinates to clear them, but not for one alone', () => {
  const { error, value } = listingLocationUpdateSchema.validate({ latitude: null, longitude: null });
  assert.equal(error, undefined);
  assert.deepEqual(value, { latitude: null, longitude: null });
  assert.equal(listingLocationUpdateSchema.validate({ latitude: null }).error.message, PAIR_MESSAGE);
});

test('update leaves non-location fields untouched and normalizes location fields', () => {
  const payload = { title: 'Updated', price: '250', metadata: '{"floor":3}', latitude: '36.709', longitude: '67.1109', address: '  Store 18, Mazar  ' };
  const { error, value } = listingLocationUpdateSchema.validate(payload);
  assert.equal(error, undefined);
  assert.deepEqual(value, { title: 'Updated', price: '250', metadata: '{"floor":3}', latitude: 36.709, longitude: 67.1109, address: 'Store 18, Mazar' });
});

test('update without location fields is a no-op', () => {
  const payload = { title: 'Updated', removeImages: '[1,2]' };
  assert.deepEqual(listingLocationUpdateSchema.validate(payload), { value: payload });
});

test('location and address labels are trimmed, nullable and capped at 191 characters', () => {
  assert.equal(validateCreate({ address: null, location: '' }).error, undefined);
  assert.equal(validateCreate({ location: 'x'.repeat(191) }).error, undefined);
  assert.equal(validateCreate({ address: 'x'.repeat(192) }).error.message, '"address" length must be less than or equal to 191 characters long');
  assert.equal(listingLocationUpdateSchema.validate({ location: 'y'.repeat(192) }).error.message, '"location" length must be less than or equal to 191 characters long');
});
