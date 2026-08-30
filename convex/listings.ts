import { v } from "convex/values";
import { query } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";

export type ListingWithSource = Doc<"listings"> & {
  county: string;
  sourceLabel: string;
  sourceUrl: string;
};

export const listActive = query({
  args: {
    county: v.optional(v.string()),
    zipCode: v.optional(v.string()),
    propertyType: v.optional(v.string()),
    maxOpeningBid: v.optional(v.number()),
  },
  handler: async (ctx, args): Promise<ListingWithSource[]> => {
    const listings = await ctx.db
      .query("listings")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .order("desc")
      .collect();

    const sources = new Map<Id<"watchSources">, Doc<"watchSources">>();
    for (const source of await ctx.db.query("watchSources").collect()) {
      sources.set(source._id, source);
    }

    const equalsIgnoreCase = (a: string | undefined, b: string | undefined) =>
      a !== undefined && b !== undefined && a.trim().toLowerCase() === b.trim().toLowerCase();

    const results: ListingWithSource[] = [];
    for (const listing of listings) {
      const source = sources.get(listing.sourceId);
      if (source === undefined) continue;

      if (args.county !== undefined && !equalsIgnoreCase(source.county, args.county)) continue;
      if (args.zipCode !== undefined && !equalsIgnoreCase(listing.zipCode, args.zipCode)) continue;
      if (args.propertyType !== undefined && !equalsIgnoreCase(listing.propertyType, args.propertyType)) {
        continue;
      }
      if (args.maxOpeningBid !== undefined) {
        if (listing.openingBid === undefined || listing.openingBid > args.maxOpeningBid) continue;
      }

      results.push({
        ...listing,
        county: source.county,
        sourceLabel: source.label,
        sourceUrl: source.url,
      });
    }
    return results;
  },
});
