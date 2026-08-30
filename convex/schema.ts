import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  watchSources: defineTable({
    county: v.string(),
    label: v.string(),
    url: v.string(),
  }),

  criteria: defineTable({
    label: v.string(),
    county: v.optional(v.string()),
    propertyTypes: v.optional(v.array(v.string())),
    maxOpeningBid: v.optional(v.number()),
    minLotSizeSqft: v.optional(v.number()),
    zipCodes: v.optional(v.array(v.string())),
    createdAt: v.number(),
  }),

  listings: defineTable({
    sourceId: v.id("watchSources"),
    caseNumber: v.optional(v.string()),
    address: v.string(),
    propertyType: v.optional(v.string()),
    openingBid: v.optional(v.number()),
    saleDate: v.optional(v.string()),
    lotSizeSqft: v.optional(v.number()),
    zipCode: v.optional(v.string()),
    firstSeenAt: v.number(),
    lastSeenAt: v.number(),
    status: v.union(v.literal("active"), v.literal("removed")),
  })
    .index("by_source", ["sourceId"])
    .index("by_source_status", ["sourceId", "status"])
    .index("by_status", ["status"]),

  matches: defineTable({
    listingId: v.id("listings"),
    criteriaId: v.id("criteria"),
    seen: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_seen", ["seen"])
    .index("by_listing_criteria", ["listingId", "criteriaId"]),
});
