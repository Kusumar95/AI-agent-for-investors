---
name: concave-deploy
description: Deploy, preview, destroy, and diagnose Concave Cloudflare deployments with temporary deploys, previews, cleanup, and doctor checks.
---
<!-- concave-rules: 8aa8193c3c9b2728 -->

# Concave Deploy

Use when validating deploy readiness, creating a Cloudflare deploy, using preview/temporary deploys, or cleaning up Concave resources.

## Preflight

1. Run `concave check --json`.
2. Run `concave verify --json` unless the task is only inspecting deploy configuration.
3. Run `concave doctor --json` when local Cloudflare, Vite, codegen, config, auth-key, or version-skew issues are suspected.
4. Use `concave doctor --fix` only for safe local repairs after reading the JSON report.

## Temporary Deploys

- Use `concave deploy --temporary -y` for a short-lived Cloudflare smoke deploy with no Cloudflare login.
- Temporary deploys use account-less-compatible storage and record cleanup state in `.concave/deployment.json`.
- Clean up with `concave destroy --temporary -y` before expiry when possible.
- If bindings are configured, expect unsupported temporary-account bindings to fail loudly instead of deploying a broken worker.

## Durable And Preview Deploys

- Use `concave deploy --env staging -y` for isolated non-production environments.
- Use `concave deploy --cf --preview` for branch-linked previews; pass a branch name to target one explicitly.
- List previews with `concave deploy --preview --list`.
- Delete a preview with `concave deploy --preview <branch> --delete` or tear down all recorded previews with `concave destroy --previews -y`.
- Use `concave destroy --dry-run` before destructive cleanup when state or ownership is unclear.

## Diagnostics

- `concave logs --format json` tails deployed Cloudflare logs.
- `concave logs --local --format json` reads local dev logs.
- `concave status --json` checks shard health.
- `concave doctor --json` emits stable diagnostic codes such as `DOCTOR_CODEGEN_STALE`, `DOCTOR_CONFIG_INVALID`, `DOCTOR_WRANGLER_STATE_STALE`, and `DOCTOR_VERSIONS_SKEW`.

Do not skip deploy gates unless the user explicitly accepts the risk; `--skip-checks`, `--skip-auth-check`, and `--allow-unsafe-config` are escape hatches, not normal flow.
