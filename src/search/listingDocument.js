/**
 * Search document for a listing: the Elasticsearch `_source` and the SQL fallback hit share
 * this shape. Expects the listing loaded with `category`.
 * @param {object} listing - Prisma Listing row
 */
export function toListingSearchDocument(listing) {
  return {
    id: String(listing.id),
    title: listing.title,
    description: listing.description,
    category: listing.category?.slug ?? null,
    listingType: listing.listingType,
    status: listing.status,
    price: Number(listing.price),
    currency: listing.currency,
    location: listing.location,
    address: listing.address,
    latitude: listing.latitude ?? null,
    longitude: listing.longitude ?? null,
    userId: String(listing.userId),
    createdAt: listing.createdAt,
    updatedAt: listing.updatedAt
  };
}
