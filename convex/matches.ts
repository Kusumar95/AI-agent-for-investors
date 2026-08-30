import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";

export type UnseenMatch = {
  _id: Id<"matches">;
  createdAt: number;
  listing: Doc<"listings">;
  criteriaLabel: string;
  criteriaId: Id<"criteria">;
  county: string;
  sourceLabel: string;
  sourceUrl: string;
};

export const listUnseen = query({
  args: {},
  handler: async (ctx): Promise<UnseenMatch[]> => {
    const matches = await ctx.db
      .query("matches")
      .withIndex("by_seen", (q) => q.eq("seen", false))
      .order("desc")
      .collect();

    const results: UnseenMatch[] = [];
    for (const match of matches) {
      const listing = await ctx.db.get(match.listingId);
      const criteria = await ctx.db.get(match.criteriaId);
      if (listing === null || criteria === null) continue;
      const source = await ctx.db.get(listing.sourceId);
      if (source === null) continue;

      results.push({
        _id: match._id,
        createdAt: match.createdAt,
        listing,
        criteriaId: criteria._id,
        criteriaLabel: criteria.label,
        county: source.county,
        sourceLabel: source.label,
        sourceUrl: source.url,
      });
    }
    return results;
  },
});

export const markSeen = mutation({
  args: { matchId: v.id("matches") },
  handler: async (ctx, args) => {
    const match = await ctx.db.get(args.matchId);
    if (match === null) {
      throw new Error(`Match ${args.matchId} not found`);
    }
    await ctx.db.patch(args.matchId, { seen: true });
  },
});
