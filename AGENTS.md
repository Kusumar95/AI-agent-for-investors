<!-- concave-rules: 6c6f3c5a425f8196 -->
# foreclosure-watcher

This is a Concave app. Treat it as a standard Convex app that runs on
Concave. Functions live in `convex/` and use the standard Convex API
(`query`, `mutation`, `action`, `defineSchema`, `v` validators). Write
normal Convex code; everything you know about Convex functions, schemas,
clients, validators, subscriptions, and scheduling applies here unless this
file says otherwise.

Template: `minimal` - a minimal Concave backend with one query, one mutation, tests, and seed data.

## Agent assumptions

- Do not inspect `node_modules` to decide whether normal Convex APIs exist.
  Assume drop-in Convex compatibility first, then verify with Concave commands.
- Keep imports from `convex/*` and `convex/_generated/*`. Do not rename app
  code to `@concavejs/*` packages.
- Prefer `npx concave verify --json`, `npx concave check --json`,
  `npx concave function-spec --json`, `npx concave run ... --json`,
  `npx concave logs --local`, and tests over dependency spelunking.
- If behavior differs from Convex Cloud, treat it as a Concave compatibility
  issue unless the docs call out the gap.

## Command loop

```bash
npx concave dev --agent                  # local backend; writes .concave/agent/status.json
npx concave verify --json                # primary agent verification loop
npx concave check --json                 # schema + codegen + type validation
npx concave seed                         # idempotently run convex/seed.ts
npx concave run seed:default --json      # explicit seed fallback
npx concave run <function> [args] --json # execute a query/mutation/action
npx concave function-spec --json         # introspect the deployed API
npx concave logs --local                 # inspect local function logs
npx concave deploy --temporary -y        # ephemeral Cloudflare smoke deploy
```

`--json` gives machine-readable output. `concave verify` and `concave seed`
are the primary loop once available; until then, use `concave check --json`
and `concave run seed:default --json`.

Environment values are intentionally never downloaded by agent tooling. Use
`npx concave env diff` to compare variable names, exchange values through
the team's secret manager, then apply them with `npx concave env set`.

Tests run with `npm test`. They use `createTestConcave` from
`@concavejs/test` for a hermetic in-memory backend; no server needed
(see `tests/`). Tests are trusted callers: to seed data, import
`../convex/seed`, include `"seed.ts": seed` in the module map, and call
`await t.mutation("seed:default")` even though `convex/seed.ts` is an
`internalMutation`.

## Dev status

`concave dev --agent` writes `.concave/agent/status.json` atomically:

```json
{
  "backendUrl": "http://localhost:3210",
  "dashboardUrl": "http://localhost:3210/_dashboard",
  "frontendUrl": "http://localhost:5173",
  "ready": true
}
```

Read this file instead of scraping terminal output. `frontendUrl` is present
when Vite is detected; otherwise use `backendUrl` and `dashboardUrl`.

## Creating vs initializing

- `npm create concave my-app` creates a new full Concave app like this one. Add
  `--template todo` or `--template chat` for a teaching frontend scaffold.
  package scripts, `concave.config.ts`, tests, this `AGENTS.md`, MCP
  config, and Claude Code skills. Use it when **starting fresh**.
- `npx concave init` is the lightweight command for an **existing project** or an
  existing Convex app. It adds starter backend files only when needed, ensures
  the `convex` dependency exists, and leaves existing Convex code in place.

## Migrating from Convex

For most Convex apps, migration is configuration rather than code:

1. Keep the existing `convex/` directory.
2. Keep the `convex` npm package and normal Convex client imports.
3. Use `npx concave dev`, `npx concave codegen`, and `npx concave deploy`
   instead of the equivalent `npx convex ...` commands.
4. Point clients at the Concave dev or deploy URL.
5. Configure Cloudflare resources in `concave.config.ts` for persistent
   deploys, or use `npx concave deploy --temporary` for short-lived testing.
6. For one-Worker fullstack Vite/TanStack Cloudflare deploys, install
   `@concavejs/vite-plugin` and use `virtual:concave/entry`; the CLI alone
   does not provide that Vite plugin.

Known auth guidance:

- Third-party JWT/OIDC auth works through `convex/auth.config.ts`.
- `@convex-dev/better-auth` projects are supported by the Concave CLI auth
  key setup.
- Convex Auth tied to Convex Cloud is not supported; migrate those projects to
  a third-party provider first.

## MCP tools

`.mcp.json` registers `concave mcp`, exposing the running dev backend to
agent harnesses. Tools: `status`, `run_query` (read-only), `list_tables`,
`table_data`, `function_spec`. Write tools (`run_mutation`, `run_action`)
are hidden by default - enable them with `concave mcp --writes` (or
`CONCAVE_MCP_ALLOW_WRITES=1`).

## Claude Code skills

Claude Code skills are installed under `.claude/skills/`. Use
`concave-dev-loop` for the local verify loop and `concave-deploy` for
temporary deploys, previews, cleanup, and doctor diagnostics.

## Verifying frontend changes

Start `npx concave dev --agent`, wait for `ready: true`, then load
`frontendUrl` from `.concave/agent/status.json`. With Playwright, navigate to
that URL and assert the visible workflow (create a todo or send a chat message).
With curl, smoke the Vite server and backend separately:

```bash
node -e 'const s=require("./.concave/agent/status.json"); console.log(s.frontendUrl ?? s.backendUrl)'
curl "$(node -e 'const s=require("./.concave/agent/status.json"); console.log(s.frontendUrl ?? s.backendUrl)')"
curl "$(node -e 'const s=require("./.concave/agent/status.json"); console.log(s.backendUrl)')/_dashboard"
```

## Differences from Convex

- Deploy with `npx concave deploy` (Cloudflare or self-hosted) instead of
  `npx convex deploy`. `--temporary` creates an ephemeral, no-auth
  Cloudflare preview deploy.
- Config lives in `concave.config.ts`.
- The local dev URL defaults to http://localhost:3210.
- Imports still come from `convex/_generated/*` exactly like Convex.

<!-- Regenerate with `npx concave rules` or `npx @concavejs/agents install`. This file is safe to edit; Concave will
not overwrite your changes (it writes AGENTS.md.new instead). -->
