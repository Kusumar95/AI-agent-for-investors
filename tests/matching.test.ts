import { describe, expect, it } from "vitest";
import { matchesCriteria } from "../convex/lib/matching";

const listing = {
  propertyType: "Single Family",
  openingBid: 100_000,
  lotSizeSqft: 8_000,
  zipCode: "43215",
};

describe("matchesCriteria", () => {
  it("matches when no field is set", () => {
    expect(matchesCriteria(listing, {}, "Franklin County, OH")).toBe(true);
  });

  describe("county", () => {
    it("matches case-insensitively", () => {
      expect(matchesCriteria(listing, { county: "franklin county, oh" }, "Franklin County, OH")).toBe(
        true,
      );
    });
    it("rejects a different county", () => {
      expect(matchesCriteria(listing, { county: "Delaware County, OH" }, "Franklin County, OH")).toBe(
        false,
      );
    });
  });

  describe("propertyTypes", () => {
    it("matches a listed type", () => {
      expect(
        matchesCriteria(listing, { propertyTypes: ["Condo", "single family"] }, "Franklin County, OH"),
      ).toBe(true);
    });
    it("rejects an unlisted type", () => {
      expect(matchesCriteria(listing, { propertyTypes: ["Condo"] }, "Franklin County, OH")).toBe(false);
    });
    it("rejects a listing with no property type", () => {
      expect(
        matchesCriteria({ ...listing, propertyType: undefined }, { propertyTypes: ["Condo"] }, "OH"),
      ).toBe(false);
    });
  });

  describe("maxOpeningBid", () => {
    it("matches at the boundary", () => {
      expect(matchesCriteria(listing, { maxOpeningBid: 100_000 }, "OH")).toBe(true);
    });
    it("rejects a higher bid", () => {
      expect(matchesCriteria(listing, { maxOpeningBid: 99_999 }, "OH")).toBe(false);
    });
    it("rejects a listing with no opening bid", () => {
      expect(matchesCriteria({ ...listing, openingBid: undefined }, { maxOpeningBid: 1 }, "OH")).toBe(
        false,
      );
    });
  });

  describe("minLotSizeSqft", () => {
    it("matches at the boundary", () => {
      expect(matchesCriteria(listing, { minLotSizeSqft: 8_000 }, "OH")).toBe(true);
    });
    it("rejects a smaller lot", () => {
      expect(matchesCriteria(listing, { minLotSizeSqft: 8_001 }, "OH")).toBe(false);
    });
    it("rejects a listing with no lot size", () => {
      expect(matchesCriteria({ ...listing, lotSizeSqft: undefined }, { minLotSizeSqft: 1 }, "OH")).toBe(
        false,
      );
    });
  });

  describe("zipCodes", () => {
    it("matches a listed zip", () => {
      expect(matchesCriteria(listing, { zipCodes: ["43215", "43081"] }, "OH")).toBe(true);
    });
    it("rejects an unlisted zip", () => {
      expect(matchesCriteria(listing, { zipCodes: ["43081"] }, "OH")).toBe(false);
    });
    it("rejects a listing with no zip", () => {
      expect(matchesCriteria({ ...listing, zipCode: undefined }, { zipCodes: ["43215"] }, "OH")).toBe(
        false,
      );
    });
  });

  describe("combined", () => {
    const criteria = {
      county: "Franklin County, OH",
      propertyTypes: ["Single Family"],
      maxOpeningBid: 150_000,
      minLotSizeSqft: 5_000,
      zipCodes: ["43215"],
    };

    it("matches when every field passes", () => {
      expect(matchesCriteria(listing, criteria, "Franklin County, OH")).toBe(true);
    });

    it("rejects when a single field fails", () => {
      expect(
        matchesCriteria({ ...listing, openingBid: 200_000 }, criteria, "Franklin County, OH"),
      ).toBe(false);
      expect(matchesCriteria({ ...listing, zipCode: "43081" }, criteria, "Franklin County, OH")).toBe(
        false,
      );
      expect(matchesCriteria(listing, criteria, "Delaware County, OH")).toBe(false);
    });
  });
});
