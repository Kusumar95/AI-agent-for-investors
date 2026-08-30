export type MatchableListing = {
  propertyType?: string;
  openingBid?: number;
  lotSizeSqft?: number;
  zipCode?: string;
};

export type MatchableCriteria = {
  county?: string;
  propertyTypes?: string[];
  maxOpeningBid?: number;
  minLotSizeSqft?: number;
  zipCodes?: string[];
};

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * A criteria field that is not set never filters. A field that is set requires
 * the listing to carry a comparable value, so listings missing that field do
 * not match.
 */
export function matchesCriteria(
  listing: MatchableListing,
  criteria: MatchableCriteria,
  listingCounty: string,
): boolean {
  if (criteria.county !== undefined && normalize(criteria.county) !== normalize(listingCounty)) {
    return false;
  }

  if (criteria.propertyTypes !== undefined && criteria.propertyTypes.length > 0) {
    if (listing.propertyType === undefined) return false;
    const wanted = criteria.propertyTypes.map(normalize);
    if (!wanted.includes(normalize(listing.propertyType))) return false;
  }

  if (criteria.maxOpeningBid !== undefined) {
    if (listing.openingBid === undefined) return false;
    if (listing.openingBid > criteria.maxOpeningBid) return false;
  }

  if (criteria.minLotSizeSqft !== undefined) {
    if (listing.lotSizeSqft === undefined) return false;
    if (listing.lotSizeSqft < criteria.minLotSizeSqft) return false;
  }

  if (criteria.zipCodes !== undefined && criteria.zipCodes.length > 0) {
    if (listing.zipCode === undefined) return false;
    const wanted = criteria.zipCodes.map((zip) => normalize(zip));
    if (!wanted.includes(normalize(listing.zipCode))) return false;
  }

  return true;
}
