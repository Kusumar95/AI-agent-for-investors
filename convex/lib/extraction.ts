export type ExtractedListing = {
  caseNumber?: string;
  address: string;
  propertyType?: string;
  openingBid?: number;
  saleDate?: string;
  lotSizeSqft?: number;
  zipCode?: string;
};

export type SourceExtractionConfig = {
  instructions: string;
  maxPages: number;
  /** Extra property descriptions merged over the base schema for this county. */
  fieldHints?: Record<string, string>;
};

const BASE_INSTRUCTIONS =
  "Extract every property listed for an upcoming foreclosure or sheriff's sale on this county page. " +
  "Include one entry per property, even when several share a sale date. " +
  "Do not invent values: omit a field when the page does not state it.";

export const DEFAULT_EXTRACTION_CONFIG: SourceExtractionConfig = {
  instructions: BASE_INSTRUCTIONS,
  maxPages: 5,
};

/**
 * Counties publish sale lists in very different layouts (HTML tables, paginated
 * search results, linked PDFs), so extraction is tuned per county. Keys are
 * compared case-insensitively against watchSources.county.
 */
export const COUNTY_EXTRACTION_CONFIGS: Record<string, SourceExtractionConfig> = {
  "franklin county, oh": {
    instructions:
      BASE_INSTRUCTIONS +
      " The sale list is an HTML table where each row is one case; the case number column looks like " +
      "'23CV001234'. Opening bid appears as an appraised-value-derived dollar amount.",
    maxPages: 10,
    fieldHints: {
      caseNumber: "Court case number, e.g. '23CV001234'.",
      openingBid: "Minimum/opening bid in USD as a number, without currency symbols or commas.",
    },
  },
};

export function extractionConfigForCounty(county: string): SourceExtractionConfig {
  return COUNTY_EXTRACTION_CONFIGS[county.trim().toLowerCase()] ?? DEFAULT_EXTRACTION_CONFIG;
}

export function buildExtractionSchema(config: SourceExtractionConfig): Record<string, unknown> {
  const hints = config.fieldHints ?? {};
  const describe = (field: string, fallback: string) => hints[field] ?? fallback;

  return {
    type: "object",
    properties: {
      listings: {
        type: "array",
        description: "Every property scheduled for foreclosure or sheriff's sale on this page.",
        items: {
          type: "object",
          properties: {
            caseNumber: {
              type: "string",
              description: describe(
                "caseNumber",
                "The county case or sale number identifying this listing, if shown.",
              ),
            },
            address: {
              type: "string",
              description: describe(
                "address",
                "Full street address of the property, including city and state when shown.",
              ),
            },
            propertyType: {
              type: "string",
              description: describe(
                "propertyType",
                "Property type as stated on the page, e.g. 'Single Family', 'Condo', 'Land'.",
              ),
            },
            openingBid: {
              type: "number",
              description: describe(
                "openingBid",
                "Opening/minimum bid in USD as a plain number, without currency symbols or commas.",
              ),
            },
            saleDate: {
              type: "string",
              description: describe(
                "saleDate",
                "Scheduled sale date in YYYY-MM-DD format when it can be determined.",
              ),
            },
            lotSizeSqft: {
              type: "number",
              description: describe(
                "lotSizeSqft",
                "Lot size in square feet as a number. Convert acres to square feet (1 acre = 43560 sqft).",
              ),
            },
            zipCode: {
              type: "string",
              description: describe("zipCode", "5-digit ZIP code of the property."),
            },
          },
          required: ["address"],
          additionalProperties: false,
        },
      },
    },
    required: ["listings"],
    additionalProperties: false,
  };
}

function toOptionalString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function toOptionalNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const cleaned = value.replace(/[$,\s]/g, "");
    if (cleaned.length === 0) return undefined;
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

/** Coerce a raw extraction payload into listings, dropping entries with no address. */
export function normalizeExtractedListings(data: unknown): ExtractedListing[] {
  const rawListings =
    data !== null && typeof data === "object" && Array.isArray((data as { listings?: unknown }).listings)
      ? ((data as { listings: unknown[] }).listings)
      : [];

  const results: ExtractedListing[] = [];
  for (const raw of rawListings) {
    if (raw === null || typeof raw !== "object") continue;
    const item = raw as Record<string, unknown>;
    const address = toOptionalString(item.address);
    if (address === undefined) continue;
    results.push({
      caseNumber: toOptionalString(item.caseNumber),
      address,
      propertyType: toOptionalString(item.propertyType),
      openingBid: toOptionalNumber(item.openingBid),
      saleDate: toOptionalString(item.saleDate),
      lotSizeSqft: toOptionalNumber(item.lotSizeSqft),
      zipCode: toOptionalString(item.zipCode),
    });
  }
  return results;
}
