import { v } from "convex/values";
import { internalQuery, mutation, query } from "./_generated/server";

export const add = mutation({
  args: {
    county: v.string(),
    label: v.string(),
    url: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("watchSources", args);
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("watchSources").collect();
  },
});

export const listAll = internalQuery({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("watchSources").collect();
  },
});

export const get = internalQuery({
  args: { sourceId: v.id("watchSources") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.sourceId);
  },
});
