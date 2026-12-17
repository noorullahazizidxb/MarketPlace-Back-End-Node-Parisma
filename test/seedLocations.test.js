import test from 'node:test';
import assert from 'node:assert/strict';
import {
  afghanLocations,
  locationAddress,
  locationCoordinates,
  locationForIndex,
  locationLabel,
} from '../scripts/seedLocations.js';

// Independent reference points (city centres) used to prove every pin sits inside its own city.
const CITY_CENTRES = {
  Kabul: [34.5281, 69.1723],
  Herat: [34.3482, 62.1997],
  'Mazar-e-Sharif': [36.709, 67.1109],
  Kandahar: [31.6133, 65.7101],
  Jalalabad: [34.43, 70.45],
  Kunduz: [36.7286, 68.8681],
  Bamyan: [34.8215, 67.827],
  Ghazni: [33.5536, 68.4269],
  'Pul-e Khumri': [35.9446, 68.7151],
  Fayzabad: [37.1188, 70.5785],
  Taloqan: [36.7361, 69.5345],
  Aybak: [36.2649, 68.0155],
  Mehtarlam: [34.6714, 70.2094],
  Khost: [33.3395, 69.9204],
  Gardez: [33.5974, 69.2259],
  'Lashkar Gah': [31.5938, 64.3716],
  Maimana: [35.9216, 64.7836],
  Nili: [33.7218, 66.1302],
  Charikar: [35.0136, 69.1714],
};
const MAX_KM_FROM_CITY_CENTRE = 8;

function distanceKm([lat1, lon1], [lat2, lon2]) {
  const rad = (degrees) => (degrees * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

test('every seed location is a named place inside its own city', () => {
  assert.ok(afghanLocations.length >= 20, 'one location per seeded listing and seed account');
  for (const location of afghanLocations) {
    const centre = CITY_CENTRES[location.city];
    assert.ok(centre, `unknown city ${location.city}`);
    const km = distanceKm(centre, [location.latitude, location.longitude]);
    assert.ok(km <= MAX_KM_FROM_CITY_CENTRE, `${location.landmark} is ${km.toFixed(1)} km from ${location.city}`);
    for (const field of ['province', 'city', 'district', 'landmark', 'addressLine']) {
      assert.ok(location[field].trim().length > 0, `${location.landmark}: ${field} is empty`);
    }
  }
});

test('seed locations have distinct coordinates and landmarks', () => {
  const pins = new Set(afghanLocations.map(({ latitude, longitude }) => `${latitude},${longitude}`));
  const landmarks = new Set(afghanLocations.map(({ landmark }) => landmark));
  assert.equal(pins.size, afghanLocations.length);
  assert.equal(landmarks.size, afghanLocations.length);
});

test('seed locations are immutable', () => {
  assert.ok(Object.isFrozen(afghanLocations));
  assert.ok(afghanLocations.every((location) => Object.isFrozen(location)));
});

test('locationForIndex returns the paired place and rejects indexes without one', () => {
  assert.equal(locationForIndex(0), afghanLocations[0]);
  assert.throws(() => locationForIndex(afghanLocations.length), RangeError);
});

test('label, address and coordinates describe the same place', () => {
  const location = locationForIndex(3);
  assert.equal(locationLabel(location), 'Rawza, Mazar-e-Sharif, Balkh, Afghanistan');
  assert.equal(
    locationAddress(location),
    'Store 18, Rawza Boulevard, near Blue Mosque (Rawza-e Sharif), Rawza, Mazar-e-Sharif, Balkh, Afghanistan',
  );
  assert.deepEqual(locationCoordinates(location), { latitude: 36.709, longitude: 67.1109 });
});
