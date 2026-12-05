# Trigger.dev Cloud v4 Durable Workers (`trigger`)

## Overview

Durable background task definitions (`1` `schemaTask`, `2` bounded queues, `5` `schedules.task` PKT crons), fail-closed production dispatch, and classification-driven retry handling for `@trigger.dev/sdk` v4 following `OD-12` (`Spec 0032`). Reference: [services/trigger.dev](../../services/trigger.dev/).

## Key files

| File | Owns |
|---|---|
| [trigger.config.ts](../trigger.config.ts) & [env.ts](../lib/trigger/env.ts) | `dirs: ["./trigger"]`, `sharp` external, `public/logo*` bundle, Cloud env check |
| [index.ts](./index.ts) & [queues.ts](./queues.ts) | Central barrel & the `2` bounded `queue()` definitions (`socialPublishQueue`, `scheduledMaintenanceQueue`) |
| [dispatch.ts](./dispatch.ts) & [metadata.ts](./metadata.ts) | Fail-closed Cloud dispatch, global idempotency keys, `15m` realtime tokens |
| [errors.ts](./errors.ts) | `classifyTaskError()` / `rethrowAsTaskError()` -> `AbortTaskRunError` vs retry |
| [publish-social-post.task.ts](./publish-social-post.task.ts) | `publish-social-post` (`socialPublishQueue`, `5`) + `sweep-due-social-posts` (`15 9-23 * * *`) |
| [schedules.task.ts](./schedules.task.ts) | `proactive-social-token-refresh` (`0 */6 * * *`), `sync-recent-social-analytics` (`20 10,16,22 * * *`), `sla-overdue-quote-monitor` (`5 9-23 * * *`), `pii-and-media-retention-purge` (`30 3 * * *`) |
| [realtime-scoping.ts](../lib/trigger/realtime-scoping.ts) | Strict `social-post:` & `super_admin`-only `vendor-sync:` Realtime tag verification (`T-090`) |

## Commands (run inside `web/`)

```bash
npm run trigger:dev     # Run local Trigger.dev v4 worker dev tunnel
npm run trigger:deploy  # Deploy tasks & schedules to Trigger.dev Cloud
```

## Conventions

- **`2` Queues & `5` PKT Schedules (`OD-12`, `Spec 0036`)**: `socialPublishQueue` (`concurrencyLimit: 5`) bounds Core 5 publishing; `scheduledMaintenanceQueue` (`concurrencyLimit: 1`) serializes all `Asia/Karachi` (`PRODUCTION`) crons: `sweep-due-social-posts` (reclaims stale `>15m` `claimedAt` rows and finalizes `retryCount >= 3`), `proactive-social-token-refresh`, `sync-recent-social-analytics`, `sla-overdue-quote-monitor` (`isNull(slaEscalatedAt)` across overdue `pending_quote` & `revision_requested`), and `pii-and-media-retention-purge` (`OD-06`: delete-before-scrub Hajj R2 scans, 60d post-return / `150d` null-return `application_documents` & `application_travellers` purge, unpaid `cancelled`/`rejected` & 730d unbooked redaction, 6y financial ledger retention, expired `session`/`verification` cleanup).
- **Retry Classification ([errors.ts](./errors.ts))**: Wrap API/DB failures with `rethrowAsTaskError()`. Permanent errors (`400/401/403/404/410/422`, OAuth `190`/`invalid_grant`, AES-GCM decryption failures, missing DB rows, Zod errors) throw `AbortTaskRunError`; transient errors (`408/425/429/5xx`, network/PG codes) retry with `retryAfterMs`.
- **Shared `ENCRYPTION_KEY` Parity**: [trigger.config.ts](../trigger.config.ts) runs `assertTriggerWorkerEnv()` on non-dev init (`DATABASE_URL`, `ENCRYPTION_KEY`, `R2_*` — no `GOTENBERG_API_URL`). **`ENCRYPTION_KEY` in Trigger.dev Cloud must match Vercel Web** so workers decrypt `v2:` vault secrets.

## Gotchas

- **Fail-Closed Production Dispatch ([dispatch.ts](./dispatch.ts))**: When `NODE_ENV === "production" && !isAuditLocalE2eMode()`, `dispatch.ts` requires a `tr_prod_*` `TRIGGER_SECRET_KEY` and throws `TriggerDispatchConfigurationError` rather than running heavy tasks inline inside serverless functions; never swallow Cloud errors into inline double-execution.
- **Idempotency & Atomic Claims**: Use `composeDispatchIdempotencySeed()` + `idempotencyKeys.create(..., { scope: "global" })` and `auth.createPublicToken` (`15m`) for `useRealtimeRun`. [publish-social-post.task.ts](./publish-social-post.task.ts) atomically claims `WHERE status = 'scheduled'` post-`wait.until()` to prevent sweepers from double-posting.
- **Zero Next.js Request Coupling**: Tasks under `web/trigger/` must never import `next/headers`, `next/cache`, or `'use server'` actions.

## Agent skills

- [trigger-authoring-tasks](../.agents/skills/trigger-authoring-tasks/): `schemaTask()`, queues, `wait.until()`, retries, and `schedules.task`
- [trigger-realtime-and-frontend](../.agents/skills/trigger-realtime-and-frontend/): `useRealtimeRun` & scoped public token consumption
- [trigger-cost-savings](../.agents/skills/trigger-cost-savings/): Concurrency bounds, machine sizing, and schedule optimization

## Related specs

- [Spec 0012 — Trigger v4 Hardening, Queues & Realtime Hooks](../docs/specs/0012-trigger-v4-hardening-queues-and-realtime-hooks.md)
- [Spec 0032 · Platform Simplification, Direct Booking Ledger & Multi-Vendor MCP Sync](../docs/specs/0032-platform-simplification-and-vendor-mcp-sync/index.md)
- [Spec 0036 · Slice D Studio, Multi-Vendor MCP Sync, Admin Desk & Durable Jobs](../docs/specs/0036-slice-d-studio-vendor-sync-desk-and-jobs.md)
