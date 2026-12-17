/**
 * Seed locations: one real, mappable place per seeded listing (and seed account address).
 * Each entry's coordinates point at the named landmark (positions taken from OpenStreetMap), so a
 * listing map pin lands on an actual street, bazaar, campus or landmark in its city, never on
 * random jitter. Entries are distinct and ordered; the seed pairs listing/user index N with entry N.
 */

/**
 * @typedef {object} SeedLocation
 * @property {string} province
 * @property {string} city
 * @property {string} district
 * @property {string} landmark - the real place the coordinates point at
 * @property {string} addressLine - house/shop number and the street it sits on
 * @property {number} latitude - WGS84 decimal degrees
 * @property {number} longitude - WGS84 decimal degrees
 */

/** @type {ReadonlyArray<Readonly<SeedLocation>>} */
export const afghanLocations = Object.freeze(
  /** @type {SeedLocation[]} */ ([
    { province: 'Kabul', city: 'Kabul', district: 'Wazir Akbar Khan', landmark: 'Wazir Akbar Khan residential area', addressLine: 'House 22, Street 14', latitude: 34.5363, longitude: 69.1797 },
    { province: 'Kabul', city: 'Kabul', district: 'Karte Seh', landmark: 'Pul-e Surkh', addressLine: 'Apartment 12, Pul-e Surkh Road', latitude: 34.4948, longitude: 69.1349 },
    { province: 'Herat', city: 'Herat', district: 'District 2', landmark: 'Masjid-e Jami (Friday Mosque of Herat)', addressLine: 'Shop 7, Ferdowsi Street', latitude: 34.3431, longitude: 62.1949 },
    { province: 'Balkh', city: 'Mazar-e-Sharif', district: 'Rawza', landmark: 'Blue Mosque (Rawza-e Sharif)', addressLine: 'Store 18, Rawza Boulevard', latitude: 36.709, longitude: 67.1109 },
    { province: 'Kandahar', city: 'Kandahar', district: 'District 1', landmark: 'Da Mui Mubarak Mosque', addressLine: 'Shop 46, Shah Bazaar Road', latitude: 31.6136, longitude: 65.7103 },
    { province: 'Nangarhar', city: 'Jalalabad', district: 'Police District 3', landmark: "Jalalabad Children's Park", addressLine: 'Shop 9, Kabul-Jalalabad Highway', latitude: 34.4336, longitude: 70.4314 },
    { province: 'Kunduz', city: 'Kunduz', district: 'Seh Darak', landmark: 'Kunduz Regional Hospital', addressLine: 'House 11, Kunduz-Baghlan Road', latitude: 36.7094, longitude: 68.8636 },
    { province: 'Bamyan', city: 'Bamyan', district: 'Central Bamyan', landmark: 'Bamyan University', addressLine: 'Shop 4, Bamyan University Road', latitude: 34.8292, longitude: 67.8361 },
    { province: 'Ghazni', city: 'Ghazni', district: 'District 1', landmark: 'Ghazni Citadel (Bala Hisar)', addressLine: 'Store 3, Sar Rawza Road', latitude: 33.5565, longitude: 68.4233 },
    { province: 'Baghlan', city: 'Pul-e Khumri', district: 'Central Pul-e Khumri', landmark: 'Baghlan University', addressLine: 'Warehouse 2, Band-e Barq Road', latitude: 35.9438, longitude: 68.7089 },
    { province: 'Badakhshan', city: 'Fayzabad', district: 'District 1', landmark: 'Mokhfi High School', addressLine: 'House 17, Jowzun Road', latitude: 37.119, longitude: 70.5824 },
    { province: 'Takhar', city: 'Taloqan', district: 'District 2', landmark: 'Takhar University', addressLine: 'Shop 6, Golayi Bagh Road', latitude: 36.7418, longitude: 69.4861 },
    { province: 'Samangan', city: 'Aybak', district: 'Central Aybak', landmark: 'Aybak city centre bazaar', addressLine: 'House 5, Bazaar Road', latitude: 36.2731, longitude: 68.0218 },
    { province: 'Laghman', city: 'Mehtarlam', district: 'District 1', landmark: 'Mehtarlam town centre', addressLine: 'Store 20, Mehtarlam Main Road', latitude: 34.6644, longitude: 70.2057 },
    { province: 'Khost', city: 'Khost', district: 'District 2', landmark: 'Khost University', addressLine: 'House 28, University Road', latitude: 33.3491, longitude: 69.8687 },
    { province: 'Paktia', city: 'Gardez', district: 'District 1', landmark: 'Gardez Civil Hospital', addressLine: 'Shop 14, Civil Hospital Lane', latitude: 33.5985, longitude: 69.2256 },
    { province: 'Helmand', city: 'Lashkar Gah', district: 'District 1', landmark: 'Helmand University', addressLine: 'House 31, Qala-e Bost Road', latitude: 31.581, longitude: 64.3667 },
    { province: 'Faryab', city: 'Maimana', district: 'District 2', landmark: 'Sabzi Mandawi (vegetable market)', addressLine: 'Shop 12, Sabzi Mandawi Road', latitude: 35.9381, longitude: 64.7778 },
    { province: 'Daykundi', city: 'Nili', district: 'Central Nili', landmark: 'Nili Bazaar', addressLine: 'House 8, Nili Bazaar Road', latitude: 33.7341, longitude: 66.1262 },
    { province: 'Parwan', city: 'Charikar', district: 'District 3', landmark: 'Parwan University', addressLine: 'Store 16, Parwan University Road', latitude: 34.9967, longitude: 69.1665 },
  ]).map((location) => Object.freeze(location)),
);

/**
 * The location paired with seed index `index`; fails loudly instead of silently reusing a place.
 * @param {number} index
 * @returns {Readonly<SeedLocation>}
 */
export function locationForIndex(index) {
  const location = afghanLocations[index];
  if (!location) {
    throw new RangeError(`No seed location for index ${index}; add a real place to afghanLocations (${afghanLocations.length} defined).`);
  }
  return location;
}

/**
 * Short human-readable place, stored in `Listing.location`.
 * @param {Readonly<SeedLocation>} location
 * @returns {string}
 */
export function locationLabel(location) {
  return `${location.district}, ${location.city}, ${location.province}, Afghanistan`;
}

/**
 * Full address matching the map pin, stored in `Listing.address`.
 * @param {Readonly<SeedLocation>} location
 * @returns {string}
 */
export function locationAddress(location) {
  return `${location.addressLine}, near ${location.landmark}, ${location.district}, ${location.city}, ${location.province}, Afghanistan`;
}

/**
 * Map coordinates written on both create and update, so a reseed also corrects existing rows.
 * @param {Readonly<SeedLocation>} location
 * @returns {{ latitude: number, longitude: number }}
 */
export function locationCoordinates(location) {
  return { latitude: location.latitude, longitude: location.longitude };
}
