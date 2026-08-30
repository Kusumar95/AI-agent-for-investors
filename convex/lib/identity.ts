const STREET_ABBREVIATIONS: Record<string, string> = {
  street: "st",
  avenue: "ave",
  boulevard: "blvd",
  drive: "dr",
  road: "rd",
  lane: "ln",
  court: "ct",
  circle: "cir",
  place: "pl",
  terrace: "ter",
  parkway: "pkwy",
  highway: "hwy",
  north: "n",
  south: "s",
  east: "e",
  west: "w",
  northeast: "ne",
  northwest: "nw",
  southeast: "se",
  southwest: "sw",
};

export function normalizeAddress(address: string): string {
  return address
    .toLowerCase()
    .replace(/[.,#]/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 0)
    .map((token) => STREET_ABBREVIATIONS[token] ?? token)
    .join(" ");
}

export function normalizeCaseNumber(caseNumber: string): string {
  return caseNumber.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function normalizeSaleDate(saleDate: string | undefined): string {
  if (saleDate === undefined) return "";
  const trimmed = saleDate.trim();
  const usFormat = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (usFormat !== null) {
    const [, month, day, year] = usFormat;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }
  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed)) {
    return new Date(parsed).toISOString().slice(0, 10);
  }
  return trimmed.toLowerCase();
}

export type IdentityFields = {
  caseNumber?: string;
  address: string;
  saleDate?: string;
};

/**
 * Identity of a listing within a single source: the case number when the county
 * publishes one, otherwise the normalized address combined with the sale date.
 */
export function listingIdentity(item: IdentityFields): string {
  const caseNumber = item.caseNumber?.trim();
  if (caseNumber !== undefined && caseNumber.length > 0) {
    return `case:${normalizeCaseNumber(caseNumber)}`;
  }
  return `addr:${normalizeAddress(item.address)}|${normalizeSaleDate(item.saleDate)}`;
}
