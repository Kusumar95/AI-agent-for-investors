---
name: concave-dev-loop
description: Run the Concave local agent loop: dev --agent status, check, seed, verify, logs, run, and temporary deploy smoke checks.
---
<!-- concave-rules: 9ef9b77159b1209c -->

# Concave Dev Loop

Use when changing or validating a Concave app locally. Treat Concave as Convex-compatible first: keep functions in `convex/`, keep imports from `convex/*` and `convex/_generated/*`, and verify with Concave commands before inspecting dependencies.

## Loop

1. Start the backend with `concave dev --agent`.
2. Read `.concave/agent/status.json`; wait for `ready: true`.
3. Run `concave check --json` after code or schema changes.
4. Run `concave seed` for scaffolded sample data; fallback to `concave run seed:default --json`.
5. Run `concave verify --json` before declaring the app healthy.
6. Use `concave logs --local --format json` or `concave logs --local --tail` when behavior fails at runtime.
7. Use `concave run <function> [args] --json` for targeted query, mutation, or action checks.
8. Use `concave deploy --temporary -y` only after local checks pass and you need a Cloudflare smoke deploy.

## Command Notes

- `concave dev --agent` writes backend, dashboard, and detected frontend URLs to `.concave/agent/status.json`; read that file instead of scraping terminal output.
- `concave verify --json` emits `{ contractVersion, ok, steps, summary }`; branch on stable diagnostic `code` values such as `VERIFY_CHECK_FAILED`, `VERIFY_TESTS_FAILED`, `VERIFY_BACKEND_UNREACHABLE`, and `VERIFY_WRITES_NOT_ALLOWED`.
- `concave check --json` reports all project, codegen, auth, advisor, and typecheck issues in one pass.
- `concave seed` refuses production by default. Add `--allow-production` only when intentionally writing seed data to a known production target.
- `concave function-spec --json` shows live function argument and return specs.
- Tests use `@concavejs/test` and do not require a dev server.

Prefer JSON outputs and stable `code`, `id`, `status`, and `ok` fields over parsing human text.
