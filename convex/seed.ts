import { internalMutation } from "./_generated/server";

const SEED_SOURCE = {
  county: "Franklin County, OH",
  label: "Franklin County Sheriff — real estate sales",
  url: "https://sheriff.franklincountyohio.gov/services/real-estate.cfm",
};

/** Idempotently seed one county source so the UI has something to work with. */
export default internalMutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("watchSources").collect();
    if (existing.some((source) => source.url === SEED_SOURCE.url)) return;
    await ctx.db.insert("watchSources", SEED_SOURCE);
  },
});
