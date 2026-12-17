import Joi from 'joi';
import { ListingType, ContactVisibility } from '../constants/enums.js';

// Listing.location / Listing.address are VARCHAR(191) in the MySQL schema; enforce it for every provider.
const LOCATION_LABEL_MAX_LENGTH = 191;
const COORDINATE_PAIR_MESSAGE = '"latitude" and "longitude" must be provided together';

const locationLabel = Joi.string().trim().max(LOCATION_LABEL_MAX_LENGTH).allow(null, '');
// Numeric strings are converted (multipart/form-data sends strings); null clears. '' passes through here and is
// resolved per operation by withCoordinatePair, because multipart cannot carry null.
const coordinate = (bound) => Joi.number().min(-bound).max(bound).allow(null, '');

const COORDINATE_KEYS = ['latitude', 'longitude'];

const listingLocationKeys = {
  location: locationLabel,
  address: locationLabel,
  latitude: coordinate(90),
  longitude: coordinate(180)
};

/** What an empty-string coordinate means: omitted on create, cleared (null) on update. */
const EmptyCoordinate = Object.freeze({ NOT_PROVIDED: undefined, CLEAR: null });

const coordinateState = (value) => (value === undefined ? 'absent' : value === null ? 'cleared' : 'set');

/**
 * Single home of the coordinate rule: resolves '' to `emptyCoordinate`, then enforces both-or-neither
 * (latitude and longitude must be absent, cleared or set together).
 */
const withCoordinatePair = (schema, emptyCoordinate) => schema
  .custom((value, helpers) => {
    const resolved = { ...value };
    for (const key of COORDINATE_KEYS) {
      if (resolved[key] !== '') continue;
      if (emptyCoordinate === undefined) delete resolved[key];
      else resolved[key] = emptyCoordinate;
    }
    const [latitudeState, longitudeState] = COORDINATE_KEYS.map((key) => coordinateState(resolved[key]));
    return latitudeState === longitudeState ? resolved : helpers.error('object.coordinatePair');
  })
  .messages({ 'object.coordinatePair': COORDINATE_PAIR_MESSAGE });

export const createListingSchema = withCoordinatePair(Joi.object({
  title: Joi.string().min(3).max(200).required(),
  description: Joi.string().min(10).required(),
  price: Joi.number().precision(2).min(0).required(),
  currency: Joi.string().max(5).default('AFN'),
  listingType: Joi.string().valid(...Object.values(ListingType)).required(),
  categoryId: Joi.number().integer().required(),
  ...listingLocationKeys,
  contactVisibility: Joi.string().valid(...Object.values(ContactVisibility)).default(ContactVisibility.HIDE_SELLER),
  images: Joi.array().items(
    Joi.alternatives().try(
      // allow local path starting with / (uploads) or full http(s) URIs
      Joi.string().pattern(/^\/|^https?:\/\//),
      Joi.object({ url: Joi.string().pattern(/^\/|^https?:\/\//).required(), alt: Joi.string().optional(), position: Joi.number().integer().optional() })
    )
  ).max(10),
  metadata: Joi.object().optional(),
  // optional server-provided timestamps/fields that clients may include
  expiresAt: Joi.date().iso().optional(),
  approvedAt: Joi.date().iso().optional(),
  approvedById: Joi.string().optional()
}), EmptyCoordinate.NOT_PROVIDED);

/**
 * Validates and normalizes only the location fields of a PUT/PATCH payload; other keys pass
 * through unchanged so existing update clients keep working. '' clears a coordinate so a single
 * multipart request can unset both.
 */
export const listingLocationUpdateSchema = withCoordinatePair(
  Joi.object(listingLocationKeys).unknown(true),
  EmptyCoordinate.CLEAR
);

export const approveListingSchema = Joi.object({
  contactVisibility: Joi.string().valid(...Object.values(ContactVisibility)).required(),
  hideSellerContact: Joi.boolean().default(false),
  notifyUser: Joi.boolean().default(true)
});
