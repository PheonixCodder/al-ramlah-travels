# Rationale — Spec 0032: Platform Simplification, Direct Booking Ledger & Multi-Vendor MCP Sync

## Context

Prior iterations of Al Ramlah Travels accumulated substantial infrastructure for offline PDF/poster rendering (Oracle ARM64 Gotenberg v8, HTML/CSS multi-sheet & single-package generators, 3-page quotation PDFs, AI flyer extraction) and an in-app multi-account WhatsApp Cloud API CRM / Linked-Device / Outreach engine. Simultaneously, quoting and payment state were split between `applications` and `application_quotes`, creating extra friction for staff managing direct Umrah bookings and group ticket reservations.

Meanwhile, B2B suppliers (`UpSky Group of Travels`, `SAER.PK`, and `The Flight Centre`) moved to structured Model Context Protocol (`MCP`) inventory feeds (`upsky-mcp`, `saer-mcp`, `tfctours-mcp`), and Al Ramlah Travels expanded into dedicated standalone Group Tickets (`umrah`, `ksa_one_way`, `uae_one_way`, `gulf_other`, `uk_other`) alongside fixed Umrah group packages (`with_flight` vs `land_only`, `quint` room sharing, and `child_without_bed` tiers).

## Options Considered

1. **Option 1 — Incremental Patch on Existing Architecture**: Keep Gotenberg, flyer extraction tables, WhatsApp Cloud CRM, and `application_quotes` in place while bolting on vendor sync tables alongside them.
   - *Pros*: Avoids removing legacy tests and admin hubs.
   - *Cons*: Sustains heavy maintenance surface (`17` unused tables, `7` unused Trigger tasks, external Gotenberg VM, Meta WABA webhook compliance surface, and multi-version quote divergence).
2. **Option 2 (`OD-12` Ratified) — Full Simplification, Direct Booking Ledger & Vendor MCP Sync**: Retire Gotenberg, Poster Studio, and all in-app WhatsApp CRM/Outreach/Baileys layers; move pricing and payment tracking directly onto `applications`; add `group_tickets` and `vendor_sync_items`; mount `upsky`, `saer`, and `tfc` MCP servers.
   - *Pros*: Removes `17` tables and `16` enums cleanly via migration `0007`, shrinks Trigger.dev Cloud footprint from `9` queues / `8` tasks / `6` crons to `2` queues (`socialPublishQueue`, `scheduledMaintenanceQueue`), preserves `lib/phone.ts` + `wa.me` deep links (`0%` SIM-ban risk), preserves Core 5 Social Scheduler + Resend emails, and establishes clean B2B vendor staging + markup governance.
   - *Cons*: Requires coordinated updates across Server Actions (`W2`), Admin/Storefront UI (`W3`), and test suites (`W4`) downstream of `W1` foundation.

## Rationale

`OD-12` Option 2 maximizes operational reliability on serverless Vercel + Neon + Trigger.dev by eliminating fragile external Chromium/Gotenberg VMs and unused WhatsApp webhook state machines while aligning the relational model directly with Al Ramlah Travels' real Lahore desk workflow (`applications` direct ledger + `group_tickets` + multi-vendor MCP sync).

## Consequences

- **Positive**: Clean `35`-table PostgreSQL schema, portable relative MCP wiring across Claude/Gemini/IDE harnesses, strict wholesale net protection for `staff`, and first-class support for `quint` occupancy, `land_only` Umrah packages, and standalone Group Tickets.
- **Negative / Tradeoffs**: Legacy `/admin/supplier-flyers`, `/admin/distribution`, `/admin/outreach`, `/admin/post-lookup`, WhatsApp CRM inbox, and generated PDF quotations are permanently removed; agents communicate over sanitized `wa.me` links and Resend emails.
- **Neutral**: Existing R2 storage, Better Auth RBAC, HKDF-AES-256-GCM vault, immutable `audit_logs`, public 19-route SEO architecture, and Core 5 Social Scheduler remain structurally unchanged.

## References

- [`OWNER_DECISIONS.md`](../../audit/OWNER_DECISIONS.md) (`OD-12`)
- [`CONSTITUTION.md`](../../CONSTITUTION.md)
- [`INDEX.md`](../../INDEX.md)
