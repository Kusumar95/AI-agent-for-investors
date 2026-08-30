import { beforeEach, describe, expect, it } from "vitest";
import { createTestConcave, type TestConcave } from "@concavejs/test";
import { api, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";

const modules = import.meta.glob("../convex/**/*.ts");

function newBackend(): TestConcave {
  return createTestConcave({ modules });
}

const SFH = {
  caseNumber: "23CV001234",
  address: "123 Main Street, Columbus, OH",
  propertyType: "Single Family",
  openingBid: 100_000,
  saleDate: "2026-03-04",
  lotSizeSqft: 8_000,
  zipCode: "43215",
};

const NO_CASE_NUMBER = {
  address: "77 Oak Avenue, Columbus, OH",
  propertyType: "Condo",
  openingBid: 50_000,
  saleDate: "2026-03-04",
  zipCode: "43081",
};

describe("ingest.upsertListings", () => {
  let t: TestConcave;
  let sourceId: Id<"watchSources">;

  beforeEach(async () => {
    t = newBackend();
    sourceId = await t.mutation(api.sources.add, {
      county: "Franklin County, OH",
      label: "Sheriff sale list",
      url: "https://example.gov/sales",
    });
  });

  it("inserts new listings as active with firstSeenAt = lastSeenAt", async () => {
    const result = await t.mutation(internal.ingest.upsertListings, { sourceId, items: [SFH] });
    expect(result.insertedIds).toHaveLength(1);

    const listings = await t.query(api.listings.listActive, {});
    expect(listings).toHaveLength(1);
    expect(listings[0].status).toBe("active");
    expect(listings[0].firstSeenAt).toBe(listings[0].lastSeenAt);
  });

  it("dedupes by case number across repeated scrapes even when the address text changes", async () => {
    const first = await t.mutation(internal.ingest.upsertListings, { sourceId, items: [SFH] });
    const second = await t.mutation(internal.ingest.upsertListings, {
      sourceId,
      items: [{ ...SFH, address: "123 MAIN ST., COLUMBUS, OH 43215" }],
    });

    expect(second.insertedIds).toHaveLength(0);
    expect(second.updated).toBe(1);

    const listings = await t.query(api.listings.listActive, {});
    expect(listings).toHaveLength(1);
    expect(listings[0]._id).toBe(first.insertedIds[0]);
    expect(listings[0].lastSeenAt).toBeGreaterThanOrEqual(listings[0].firstSeenAt);
  });

  it("dedupes by normalized address + sale date when no case number is published", async () => {
    await t.mutation(internal.ingest.upsertListings, { sourceId, items: [NO_CASE_NUMBER] });
    const second = await t.mutation(internal.ingest.upsertListings, {
      sourceId,
      items: [{ ...NO_CASE_NUMBER, address: "77 oak ave, columbus, oh" }],
    });

    expect(second.insertedIds).toHaveLength(0);
    expect(await t.query(api.listings.listActive, {})).toHaveLength(1);
  });

  it("treats the same address with a new sale date as a new listing", async () => {
    await t.mutation(internal.ingest.upsertListings, { sourceId, items: [NO_CASE_NUMBER] });
    const second = await t.mutation(internal.ingest.upsertListings, {
      sourceId,
      items: [
        NO_CASE_NUMBER,
        { ...NO_CASE_NUMBER, saleDate: "2026-04-08" },
      ],
    });

    expect(second.insertedIds).toHaveLength(1);
    expect(await t.query(api.listings.listActive, {})).toHaveLength(2);
  });

  it("marks previously-active listings missing from a scrape as removed without deleting them", async () => {
    await t.mutation(internal.ingest.upsertListings, { sourceId, items: [SFH, NO_CASE_NUMBER] });
    const second = await t.mutation(internal.ingest.upsertListings, { sourceId, items: [SFH] });

    expect(second.removed).toBe(1);

    const active = await t.query(api.listings.listActive, {});
    expect(active).toHaveLength(1);
    expect(active[0].caseNumber).toBe(SFH.caseNumber);

    const all = await t.run(async (ctx) => await ctx.db.query("listings").collect());
    expect(all).toHaveLength(2);
    expect(all.filter((listing) => listing.status === "removed")).toHaveLength(1);
  });

  it("reactivates a removed listing that comes back in a later scrape", async () => {
    await t.mutation(internal.ingest.upsertListings, { sourceId, items: [SFH] });
    await t.mutation(internal.ingest.upsertListings, { sourceId, items: [] });
    expect(await t.query(api.listings.listActive, {})).toHaveLength(0);

    await t.mutation(internal.ingest.upsertListings, { sourceId, items: [SFH] });
    const active = await t.query(api.listings.listActive, {});
    expect(active).toHaveLength(1);
    expect(active[0].status).toBe("active");
  });

  it("does not touch listings belonging to another source", async () => {
    const otherSourceId = await t.mutation(api.sources.add, {
      county: "Delaware County, OH",
      label: "Other list",
      url: "https://example.gov/other",
    });
    await t.mutation(internal.ingest.upsertListings, { sourceId: otherSourceId, items: [SFH] });
    await t.mutation(internal.ingest.upsertListings, { sourceId, items: [NO_CASE_NUMBER] });

    await t.mutation(internal.ingest.upsertListings, { sourceId, items: [] });
    const active = await t.query(api.listings.listActive, {});
    expect(active).toHaveLength(1);
    expect(active[0].county).toBe("Delaware County, OH");
  });
});

describe("matching pipeline", () => {
  let t: TestConcave;
  let sourceId: Id<"watchSources">;

  beforeEach(async () => {
    t = newBackend();
    sourceId = await t.mutation(api.sources.add, {
      county: "Franklin County, OH",
      label: "Sheriff sale list",
      url: "https://example.gov/sales",
    });
  });

  it("creates matches for newly-inserted listings only", async () => {
    const criteriaId = await t.mutation(api.criteria.add, {
      label: "Cheap SFH",
      county: "Franklin County, OH",
      maxOpeningBid: 150_000,
    });

    const first = await t.mutation(internal.ingest.upsertListings, { sourceId, items: [SFH] });
    expect(await t.mutation(internal.ingest.matchAgainstCriteria, { listingIds: first.insertedIds })).toBe(
      1,
    );

    const second = await t.mutation(internal.ingest.upsertListings, { sourceId, items: [SFH] });
    expect(await t.mutation(internal.ingest.matchAgainstCriteria, { listingIds: second.insertedIds })).toBe(
      0,
    );

    const unseen = await t.query(api.matches.listUnseen);
    expect(unseen).toHaveLength(1);
    expect(unseen[0].criteriaId).toBe(criteriaId);
    expect(unseen[0].sourceUrl).toBe("https://example.gov/sales");
  });

  it("rematchOnCriteriaChange picks up pre-existing active listings", async () => {
    const inserted = await t.mutation(internal.ingest.upsertListings, {
      sourceId,
      items: [SFH, NO_CASE_NUMBER],
    });
    await t.mutation(internal.ingest.matchAgainstCriteria, { listingIds: inserted.insertedIds });
    expect(await t.query(api.matches.listUnseen)).toHaveLength(0);

    const criteriaId = await t.mutation(api.criteria.add, {
      label: "Single family under 150k",
      propertyTypes: ["Single Family"],
      maxOpeningBid: 150_000,
    });
    expect(await t.mutation(api.ingest.rematchOnCriteriaChange, { criteriaId })).toBe(1);

    const unseen = await t.query(api.matches.listUnseen);
    expect(unseen).toHaveLength(1);
    expect(unseen[0].listing.caseNumber).toBe(SFH.caseNumber);
  });

  it("rematchOnCriteriaChange is idempotent and skips removed listings", async () => {
    const inserted = await t.mutation(internal.ingest.upsertListings, { sourceId, items: [SFH] });
    expect(inserted.insertedIds).toHaveLength(1);

    const criteriaId = await t.mutation(api.criteria.add, { label: "Everything" });
    expect(await t.mutation(api.ingest.rematchOnCriteriaChange, { criteriaId })).toBe(1);
    expect(await t.mutation(api.ingest.rematchOnCriteriaChange, { criteriaId })).toBe(0);

    await t.mutation(internal.ingest.upsertListings, { sourceId, items: [] });
    const otherCriteriaId = await t.mutation(api.criteria.add, { label: "Also everything" });
    expect(await t.mutation(api.ingest.rematchOnCriteriaChange, { criteriaId: otherCriteriaId })).toBe(0);
  });

  it("picks up listings after an edit widens the criteria", async () => {
    const inserted = await t.mutation(internal.ingest.upsertListings, { sourceId, items: [SFH] });
    await t.mutation(internal.ingest.matchAgainstCriteria, { listingIds: inserted.insertedIds });

    const criteriaId = await t.mutation(api.criteria.add, { label: "Too cheap", maxOpeningBid: 1_000 });
    expect(await t.mutation(api.ingest.rematchOnCriteriaChange, { criteriaId })).toBe(0);

    await t.mutation(api.criteria.update, { criteriaId, label: "Too cheap", maxOpeningBid: 500_000 });
    expect(await t.mutation(api.ingest.rematchOnCriteriaChange, { criteriaId })).toBe(1);
    expect(await t.query(api.matches.listUnseen)).toHaveLength(1);
  });

  it("markSeen removes a match from the unseen feed", async () => {
    const inserted = await t.mutation(internal.ingest.upsertListings, { sourceId, items: [SFH] });
    await t.mutation(api.criteria.add, { label: "Everything" });
    await t.mutation(internal.ingest.matchAgainstCriteria, { listingIds: inserted.insertedIds });

    const unseen = await t.query(api.matches.listUnseen);
    expect(unseen).toHaveLength(1);

    await t.mutation(api.matches.markSeen, { matchId: unseen[0]._id });
    expect(await t.query(api.matches.listUnseen)).toHaveLength(0);
  });
});

describe("listings.listActive filters", () => {
  it("filters by county, zip, property type and max opening bid", async () => {
    const t = newBackend();
    const franklin = await t.mutation(api.sources.add, {
      county: "Franklin County, OH",
      label: "Franklin",
      url: "https://example.gov/franklin",
    });
    const delaware = await t.mutation(api.sources.add, {
      county: "Delaware County, OH",
      label: "Delaware",
      url: "https://example.gov/delaware",
    });
    await t.mutation(internal.ingest.upsertListings, { sourceId: franklin, items: [SFH, NO_CASE_NUMBER] });
    await t.mutation(internal.ingest.upsertListings, {
      sourceId: delaware,
      items: [{ ...SFH, caseNumber: "24CV999", zipCode: "43015" }],
    });

    expect(await t.query(api.listings.listActive, {})).toHaveLength(3);
    expect(await t.query(api.listings.listActive, { county: "franklin county, oh" })).toHaveLength(2);
    expect(await t.query(api.listings.listActive, { zipCode: "43081" })).toHaveLength(1);
    expect(await t.query(api.listings.listActive, { propertyType: "condo" })).toHaveLength(1);
    expect(await t.query(api.listings.listActive, { maxOpeningBid: 60_000 })).toHaveLength(1);
    expect(
      await t.query(api.listings.listActive, { county: "Franklin County, OH", maxOpeningBid: 60_000 }),
    ).toHaveLength(1);
  });
});
