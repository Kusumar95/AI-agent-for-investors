# Foreclosure / Auction Watcher

A single-user tool that turns public county foreclosure and sheriff's-sale listing pages into a
searchable, historical, personally-filtered feed.

> Data sourced from public county records. This tool does not verify title status, liens, or
> redemption rights — always do independent due diligence and consult a real estate attorney before
> bidding.

Backend: [Concave](https://concave.dev) (self-hosted, Convex-compatible) in `convex/`.
Frontend: React + Vite in `src/`.
Extraction: [Context.dev](https://context.dev) `POST /web/extract` structured extraction.

## Setup

```bash
npm install
cp .env.example .env
npx concave env set CONTEXT_DEV_API_KEY ctxt_secret_...   # never commit the key
npx concave dev                                            # backend :3210 + Vite :5173
npx concave seed                                           # optional: one demo county source
```

## Data model (`convex/schema.ts`)

- `watchSources` — a county listing page to scrape.
- `criteria` — saved personal search filters.
- `listings` — one row per property per source, `status: "active" | "removed"`, with
  `firstSeenAt` / `lastSeenAt` history.
- `matches` — listing × criteria, with a `seen` flag driving the dashboard feed.

## Functions

| Function | Kind | Notes |
| --- | --- | --- |
| `sources.add`, `sources.list` | mutation / query | manage county sources |
| `criteria.add`, `criteria.update`, `criteria.list` | mutation / query | saved searches |
| `listings.listActive` | query | filter by county / zip / property type / max opening bid |
| `matches.listUnseen`, `matches.markSeen` | query / mutation | dashboard feed, newest first |
| `ingest.fetchAndExtract` | action | manual trigger: extract → upsert → match |
| `ingest.upsertListings` | internal mutation | dedup + `active → removed` transitions |
| `ingest.matchAgainstCriteria` | internal mutation | matches newly-inserted listings |
| `ingest.rematchOnCriteriaChange` | mutation | re-runs one criteria over all active listings |
| `ingest.weeklyCheck` | internal action | cron sweep over every source (`convex/crons.ts`) |

Manual trigger from the CLI (the Sources page has a button for the same thing):

```bash
npx concave run sources:list --json
npx concave run ingest:fetchAndExtract '{"sourceId":"<id>"}' --json
```

### Listing identity

A listing is identified within its source by `caseNumber` when the county publishes one, otherwise
by normalized address + normalized sale date (`convex/lib/identity.ts`). Repeated scrapes therefore
update `lastSeenAt` instead of inserting duplicates, and any previously-active listing absent from a
scrape is patched to `status: "removed"` rather than deleted.

### Per-county extraction tuning

Counties publish sale lists in very different layouts, so `convex/lib/extraction.ts` keeps a
per-county registry of extraction `instructions`, `maxPages` and field descriptions, falling back to
a generic configuration. Add an entry keyed by the lowercased `watchSources.county` value when a
county needs its own prompt.

## Tests

```bash
npm test        # vitest, in-memory backend via @concavejs/test
npm run lint
npm run typecheck
```

Coverage: listing identity/dedup, `active → removed` transitions, criteria matching (each field
independently and combined), and `rematchOnCriteriaChange` picking up pre-existing listings.
