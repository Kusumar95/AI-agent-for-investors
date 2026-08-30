import { describe, expect, it } from "vitest";
import { listingIdentity, normalizeAddress, normalizeSaleDate } from "../convex/lib/identity";
import { normalizeExtractedListings } from "../convex/lib/extraction";

describe("normalizeAddress", () => {
  it("collapses punctuation, case and common street suffixes", () => {
    expect(normalizeAddress("123 Main Street, Columbus, OH")).toBe(
      normalizeAddress("123  main st.  columbus oh"),
    );
  });
});

describe("normalizeSaleDate", () => {
  it("normalizes US-formatted dates to ISO", () => {
    expect(normalizeSaleDate("3/4/2026")).toBe("2026-03-04");
    expect(normalizeSaleDate("2026-03-04")).toBe("2026-03-04");
  });
});

describe("listingIdentity", () => {
  it("prefers the case number when present", () => {
    expect(listingIdentity({ caseNumber: "23-CV-001234", address: "1 A St" })).toBe(
      listingIdentity({ caseNumber: "23cv001234", address: "Somewhere else entirely" }),
    );
  });

  it("falls back to normalized address plus sale date", () => {
    expect(listingIdentity({ address: "123 Main Street", saleDate: "3/4/2026" })).toBe(
      listingIdentity({ address: "123 main st.", saleDate: "2026-03-04" }),
    );
  });

  it("treats the same address on different sale dates as different listings", () => {
    expect(listingIdentity({ address: "123 Main St", saleDate: "2026-03-04" })).not.toBe(
      listingIdentity({ address: "123 Main St", saleDate: "2026-04-04" }),
    );
  });

  it("treats a blank case number as absent", () => {
    expect(listingIdentity({ caseNumber: "   ", address: "123 Main St", saleDate: "2026-03-04" })).toBe(
      listingIdentity({ address: "123 Main St", saleDate: "2026-03-04" }),
    );
  });
});

describe("normalizeExtractedListings", () => {
  it("coerces currency strings and drops entries without an address", () => {
    expect(
      normalizeExtractedListings({
        listings: [
          { address: "123 Main St", openingBid: "$120,500", lotSizeSqft: "8000", zipCode: " 43215 " },
          { caseNumber: "x", openingBid: 1 },
        ],
      }),
    ).toEqual([
      { caseNumber: undefined, address: "123 Main St", propertyType: undefined, openingBid: 120500, saleDate: undefined, lotSizeSqft: 8000, zipCode: "43215" },
    ]);
  });

  it("returns an empty array for malformed payloads", () => {
    expect(normalizeExtractedListings(undefined)).toEqual([]);
    expect(normalizeExtractedListings({ listings: "nope" })).toEqual([]);
  });
});
