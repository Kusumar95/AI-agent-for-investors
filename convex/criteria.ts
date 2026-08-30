import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const criteriaFields = {
  label: v.string(),
  county: v.optional(v.string()),
  propertyTypes: v.optional(v.array(v.string())),
  maxOpeningBid: v.optional(v.number()),
  minLotSizeSqft: v.optional(v.number()),
  zipCodes: v.optional(v.array(v.string())),
};

export const add = mutation({
  args: criteriaFields,
  handler: async (ctx, args) => {
    return await ctx.db.insert("criteria", { ...args, createdAt: Date.now() });
  },
});

export const update = mutation({
  args: { criteriaId: v.id("criteria"), ...criteriaFields },
  handler: async (ctx, args) => {
    const { criteriaId, ...fields } = args;
    const existing = await ctx.db.get(criteriaId);
    if (existing === null) {
      throw new Error(`Criteria ${criteriaId} not found`);
    }
    await ctx.db.patch(criteriaId, {
      label: fields.label,
      county: fields.county,
      propertyTypes: fields.propertyTypes,
      maxOpeningBid: fields.maxOpeningBid,
      minLotSizeSqft: fields.minLotSizeSqft,
      zipCodes: fields.zipCodes,
    });
    return criteriaId;
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("criteria").order("desc").collect();
  },
});
