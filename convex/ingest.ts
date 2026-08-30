import { v } from "convex/values";
import {
  action,
  internalAction,
  internalMutation,
  mutation,
  type ActionCtx,
  type MutationCtx,
} from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { listingIdentity } from "./lib/identity";
import { matchesCriteria } from "./lib/matching";
import {
  buildExtractionSchema,
  extractionConfigForCounty,
  normalizeExtractedListings,
  type ExtractedListing,
} from "./lib/extraction";

const CONTEXT_DEV_EXTRACT_URL = "https://api.context.dev/v1/web/extract";

const extractedListingValidator = v.object({
  caseNumber: v.optional(v.string()),
  address: v.string(),
  propertyType: v.optional(v.string()),
  openingBid: v.optional(v.number()),
  saleDate: v.optional(v.string()),
  lotSizeSqft: v.optional(v.number()),
  zipCode: v.optional(v.string()),
});

export type IngestResult = {
  extracted: number;
  inserted: number;
  updated: number;
  removed: number;
  matched: number;
};

async function ingestSource(ctx: ActionCtx, sourceId: Id<"watchSources">): Promise<IngestResult> {
  const apiKey = process.env.CONTEXT_DEV_API_KEY;
  if (apiKey === undefined || apiKey.length === 0) {
    throw new Error("CONTEXT_DEV_API_KEY is not set on the deployment");
  }

  const source = await ctx.runQuery(internal.sources.get, { sourceId });
  if (source === null) {
    throw new Error(`Source ${sourceId} not found`);
  }

  const config = extractionConfigForCounty(source.county);
  const response = await fetch(CONTEXT_DEV_EXTRACT_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      url: source.url,
      schema: buildExtractionSchema(config),
      instructions: config.instructions,
      maxPages: config.maxPages,
      factCheck: true,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Context.dev extract failed (${response.status}): ${body.slice(0, 500)}`);
  }

  const payload = (await response.json()) as { data?: unknown };
  const items = normalizeExtractedListings(payload.data);

  const upsert = await ctx.runMutation(internal.ingest.upsertListings, { sourceId, items });
  const matched = await ctx.runMutation(internal.ingest.matchAgainstCriteria, {
    listingIds: upsert.insertedIds,
  });

  return {
    extracted: items.length,
    inserted: upsert.insertedIds.length,
    updated: upsert.updated,
    removed: upsert.removed,
    matched,
  };
}

/**
 * Manual trigger: scrape one source through Context.dev structured extraction,
 * persist the result, and match newly-seen listings against saved criteria.
 */
export const fetchAndExtract = action({
  args: { sourceId: v.id("watchSources") },
  handler: async (ctx, args): Promise<IngestResult> => ingestSource(ctx, args.sourceId),
});

export const upsertListings = internalMutation({
  args: {
    sourceId: v.id("watchSources"),
    items: v.array(extractedListingValidator),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    const existing = await ctx.db
      .query("listings")
      .withIndex("by_source", (q) => q.eq("sourceId", args.sourceId))
      .collect();

    const byIdentity = new Map<string, Doc<"listings">>();
    for (const listing of existing) {
      byIdentity.set(listingIdentity(listing), listing);
    }

    const insertedIds: Id<"listings">[] = [];
    const seenIdentities = new Set<string>();
    let updated = 0;

    for (const item of args.items as ExtractedListing[]) {
      const identity = listingIdentity(item);
      if (seenIdentities.has(identity)) continue;
      seenIdentities.add(identity);

      const existingListing = byIdentity.get(identity);
      if (existingListing === undefined) {
        const id = await ctx.db.insert("listings", {
          sourceId: args.sourceId,
          caseNumber: item.caseNumber,
          address: item.address,
          propertyType: item.propertyType,
          openingBid: item.openingBid,
          saleDate: item.saleDate,
          lotSizeSqft: item.lotSizeSqft,
          zipCode: item.zipCode,
          firstSeenAt: now,
          lastSeenAt: now,
          status: "active",
        });
        insertedIds.push(id);
      } else {
        await ctx.db.patch(existingListing._id, {
          caseNumber: item.caseNumber ?? existingListing.caseNumber,
          address: item.address,
          propertyType: item.propertyType ?? existingListing.propertyType,
          openingBid: item.openingBid ?? existingListing.openingBid,
          saleDate: item.saleDate ?? existingListing.saleDate,
          lotSizeSqft: item.lotSizeSqft ?? existingListing.lotSizeSqft,
          zipCode: item.zipCode ?? existingListing.zipCode,
          lastSeenAt: now,
          status: "active",
        });
        updated += 1;
      }
    }

    let removed = 0;
    for (const listing of existing) {
      if (listing.status !== "active") continue;
      if (seenIdentities.has(listingIdentity(listing))) continue;
      await ctx.db.patch(listing._id, { status: "removed" });
      removed += 1;
    }

    return { insertedIds, updated, removed };
  },
});

async function insertMatchIfNew(
  ctx: MutationCtx,
  listingId: Id<"listings">,
  criteriaId: Id<"criteria">,
  now: number,
): Promise<boolean> {
  const existing = await ctx.db
    .query("matches")
    .withIndex("by_listing_criteria", (q) =>
      q.eq("listingId", listingId).eq("criteriaId", criteriaId),
    )
    .first();
  if (existing !== null) return false;
  await ctx.db.insert("matches", { listingId, criteriaId, seen: false, createdAt: now });
  return true;
}

export const matchAgainstCriteria = internalMutation({
  args: { listingIds: v.array(v.id("listings")) },
  handler: async (ctx, args) => {
    const allCriteria = await ctx.db.query("criteria").collect();
    if (allCriteria.length === 0) return 0;

    const now = Date.now();
    let inserted = 0;

    for (const listingId of args.listingIds) {
      const listing = await ctx.db.get(listingId);
      if (listing === null) continue;
      const source = await ctx.db.get(listing.sourceId);
      if (source === null) continue;

      for (const criteria of allCriteria) {
        if (!matchesCriteria(listing, criteria, source.county)) continue;
        if (await insertMatchIfNew(ctx, listing._id, criteria._id, now)) inserted += 1;
      }
    }
    return inserted;
  },
});

/**
 * Re-run matching for one criteria row against every currently-active listing,
 * so a new or edited criteria surfaces matches without waiting for the cron.
 */
export const rematchOnCriteriaChange = mutation({
  args: { criteriaId: v.id("criteria") },
  handler: async (ctx, args) => {
    const criteria = await ctx.db.get(args.criteriaId);
    if (criteria === null) {
      throw new Error(`Criteria ${args.criteriaId} not found`);
    }

    const activeListings = await ctx.db
      .query("listings")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .collect();

    const countyBySource = new Map<Id<"watchSources">, string>();
    const now = Date.now();
    let inserted = 0;

    for (const listing of activeListings) {
      let county = countyBySource.get(listing.sourceId);
      if (county === undefined) {
        const source = await ctx.db.get(listing.sourceId);
        if (source === null) continue;
        county = source.county;
        countyBySource.set(listing.sourceId, county);
      }
      if (!matchesCriteria(listing, criteria, county)) continue;
      if (await insertMatchIfNew(ctx, listing._id, criteria._id, now)) inserted += 1;
    }
    return inserted;
  },
});

/** Scheduled sweep over every watched source (see convex/crons.ts). */
export const weeklyCheck = internalAction({
  args: {},
  handler: async (ctx) => {
    const sources = await ctx.runQuery(internal.sources.listAll, {});
    for (const source of sources) {
      try {
        await ingestSource(ctx, source._id);
      } catch (error) {
        console.error(`Ingest failed for source ${source._id} (${source.label}):`, error);
      }
    }
  },
});
