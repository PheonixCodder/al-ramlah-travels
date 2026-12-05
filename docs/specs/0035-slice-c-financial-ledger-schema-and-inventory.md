# 0035. Slice C Financial Ledger, Schema Sync & Inventory Lifecycle

**Date**: 2026-12-04
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #59
**Constitutional Invariants**: `CONST-DOM-01`, `CONST-DOM-02`, `CONST-DOM-07`, `CONST-DOM-08`, `CONST-OMNI-01`, `CONST-SEC-02`, `CONST-SEC-03`, `CONST-SEC-04`, `CONST-SEC-08`, `CONST-UI-04`, `CONST-UI-05`
**Owned Paths (Touch Boundary)**:
- `web/db/schema/{applications,packages,suppliers}.ts`, `web/drizzle/0009_financial_ledger_and_schema_hardening.sql`, `web/drizzle/meta/*`
- `web/lib/domain/{payment-ledger,seat-status,quote-hints,visa-calc,vendor-sync}.ts`, `web/lib/company-info.ts`
- `web/lib/validations/{quote,catalog}.ts`
- `web/app/actions/{quotes,pilgrim-documents,catalog,groups,public-booking,applications,command-lookup,vendor-sync}.ts`
- `web/components/admin/applications/{voucher-gate,booking-pricing-and-payment-card}.tsx`, `web/components/layout/status-badge.tsx`, `web/app/admin/(dashboard)/applications/[id]/page.tsx`
- `web/tests/unit/slice-c-ledger-schema-and-inventory.test.tsx`
**UI Surface Mode**: Operate

---

## Summary

Slice C hardens the database schema, direct PKR payment ledger, deposit and voucher gates, traveller-count repricing, supplier referential integrity, and seat-inventory state machine. It adds Migration `0009` (`refund_pending` and `refunded` statuses, immutable void/refund columns on `application_payments`, `hajj_package_id` FK, `ON DELETE RESTRICT` on all `supplier_id` FKs, and missing SQL `CHECK` constraints), enforces a 25% default deposit with zero-deposit requiring `paid_in_full`, requires non-cash receipt uploads with `staff` pending verification and `super_admin` verify/void/refund controls, auto-reprices fixed-rate bookings when passenger counts change, adds atomic approved batch swaps, and unifies `filling_fast` seat math.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As a Super Admin, I want `staff` payment entries held pending receipt verification, erroneous entries voidable with a mandatory reason, refunds tracked immutably in `application_payments`, and `supplier` deletes blocked from wiping `vendor_sync_items` so financial and catalog ledgers stay accurate.
- As an Operations Manager, I want fixed-price bookings to default to a 25% deposit, `depositRequiredPkr = 0` to require `paid_in_full` before unlocking vouchers, passenger increases on approved bookings to reprice and re-evaluate `paymentStatus`, and approved bookings swappable across departure batches atomically.

**Acceptance criteria**:
- **AC-1**: Drizzle `applicationStatusEnum`, `paymentStatusEnum`, `paymentEntryTypeEnum`, `application_payments` (`entry_type`, `voided_at`, `voided_by_id`, `void_reason`), `applications.hajj_package_id`, `ON DELETE RESTRICT` on all 4 `supplier_id` FKs, SQL `CHECK` constraints, and Migration `0009` + `_journal.json` snapshots shall stay synchronized, and `deleteSupplier()` shall soft-deactivate in-use suppliers without deleting `vendor_sync_items`.
- **AC-2**: Fixed-price quotes/bookings shall default `depositRequiredPkr` to `Math.ceil(agreedTotalPkr * 0.25)`, and `computeDeterministicPaymentStatus` + `evaluateAdminVoucherGate` shall classify `0 < paid < total` with `depositRequiredPkr === 0` strictly as `"partially_paid"` (never `"deposit_paid"`), classify cancelled/rejected paid bookings as `"refund_pending"`, and classify fully refunded bookings as `"refunded"` with zero `fallbackPaid` bypasses.
- **AC-3**: `recordApplicationPaymentAction` shall reject `cancelled`/`rejected` bookings and missing `receiptR2Key` on non-cash payments, auto-verify only for `super_admin` (`verifiedAt = null` for `staff`), while `verifyApplicationPaymentAction`, `voidApplicationPaymentAction`, and `recordApplicationRefundAction` enforce `requireSuperAdmin()` and `BookingPricingAndPaymentCard` renders clickable `/api/media/...` receipt links and overpayment/refund banners.
- **AC-4**: `updateApplicationTravellerCountsAction` shall block `seatDelta > 0` on `closed`/inactive inventory, preserve `"closed"` status, reprice `agreedTotalPkr` (automatically for `group_booking`/`group_ticket`/`visa_only`, or via required `updatedAgreedTotalPkr` on approved custom/Hajj bookings), recompute `paymentStatus`, and revoke `voucherToken` if balance becomes due; `swapApprovedApplicationInventoryAction` shall atomically transfer seats across active future batches; and `computeInventorySeatStatus` shall unify `filling_fast` across all callers.
- **AC-5**: `calculateApplicationRateHints` shall honor `sharedRoomType` per-bed SAR rates, `"quint"`, and `lockedVisaRatePerPersonPkr`, `calculateVisaTierAndCost` shall reject `> 90` KSA days, `exportApplicationsCsvAction` shall export strict `agreedTotalPkr`, non-Saudi `group_tickets` shall leave `ksa*Date = null`, `savePilgrimTravellerDetailsAction` shall reject duplicate passports per booking, and `company-info.ts` shall delegate phone normalization to `lib/phone.ts`.

---

## Decision & Implementation Skills

**Chosen option**: Option 1 — Append-Only Positive-Magnitude `payment` / `refund` + `voidedAt` Ledger with `ON DELETE RESTRICT` Supplier Integrity

Keep `chk_application_payments_positive_amount` (`amount_pkr > 0`) intact while tracking refunds via `entry_type = 'refund'` and reversals via `voided_at` + `void_reason`, preserving full Pakistan Income Tax Ordinance §174 auditability.

**Implementation skills**:
- `architect` · `develop` · `test`

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch
`web/drizzle/0009_financial_ledger_and_schema_hardening.sql`:
- `ALTER TYPE "public"."payment_status" ADD VALUE IF NOT EXISTS 'refund_pending'` / `'refunded'`
- `CREATE TYPE "public"."payment_entry_type" AS ENUM ('payment', 'refund')`
- `application_payments`: add `entry_type`, `voided_by_id`, `voided_at`, `void_reason` + `chk_app_payments_void_reason`
- `applications`: add `hajj_package_id` (`ON DELETE RESTRICT`) + `idx_app_hajj_package` + `chk_applications_single_inventory_target`
- Alter `supplier_id` FKs on `vendor_sync_items`, `group_packages`, `group_tickets`, and `applications` to `ON DELETE RESTRICT`
- Add `chk_app_doc_uploaded_storage_key`, `uq_app_travellers_passport_per_booking`, and round-trip `return_date` check on `group_tickets`

### State Transitions
- `staff` `recordApplicationPaymentAction` -> `verifiedAt = null` -> `super_admin` `verifyApplicationPaymentAction` -> updates `amountPaidPkr` & `paymentStatus`.
- `approved` (`netVerifiedPaidPkr > 0`) -> `super_admin` `cancelled` / `rejected` -> `paymentStatus = "refund_pending"` -> `super_admin` `recordApplicationRefundAction` -> `paymentStatus = "refunded"` (`amountPaidPkr = 0`).

### API Surface (Server Actions & Route Handlers)
| Endpoint / Action | Method | Auth Guard | Zod Schema | Key Inputs | Key Outputs | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `recordApplicationPaymentAction` | Server Action | `requireAdmin()` | `recordPaymentSchema` | `applicationId`, `amountPkr`, `paymentMethod`, `receiptR2Key?` | `{ verified: boolean, paymentStatus }` | `403`, `422` (`RECEIPT_REQUIRED_FOR_NON_CASH`) |
| `verifyApplicationPaymentAction` | Server Action | `requireSuperAdmin()` | `verifyPaymentSchema` | `applicationId`, `paymentId` | `{ amountPaidPkr, paymentStatus }` | `403`, `409` |
| `voidApplicationPaymentAction` | Server Action | `requireSuperAdmin()` | `voidPaymentSchema` | `applicationId`, `paymentId`, `reason` | `{ amountPaidPkr, paymentStatus }` | `403`, `422` |
| `recordApplicationRefundAction` | Server Action | `requireSuperAdmin()` | `recordRefundSchema` | `applicationId`, `amountPkr`, `notes` | `{ amountPaidPkr, paymentStatus }` | `403`, `422` |
| `swapApprovedApplicationInventoryAction` | Server Action | `requireAdmin()` | `swapInventorySchema` | `applicationId`, `targetDepartureId?`, `targetTicketId?` | `{ status: "approved", paymentStatus }` | `409`, `422` |

### Value Sourcing
| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| `depositRequiredPkr` default | `25%` minimum deposit | `computeDefaultDepositRequiredPkr(agreedTotalPkr)` in `lib/domain/payment-ledger.ts` |
| `amountPaidPkr` & `overpaidPkr` | Net verified PKR collected & refund due | `summarizeLedgerEntries` (`SUM(payment) - SUM(refund)` where `verified_at IS NOT NULL AND voided_at IS NULL`) |
| `group_departures` / `group_tickets` `status` | `open \| filling_fast \| sold_out \| closed` | `computeInventorySeatStatus` (`remaining <= 5 \|\| booked / total >= 0.8`) in `lib/domain/seat-status.ts` |

### Security, AuthZ, Zod & SAR-Redaction Check
- **AuthN / AuthZ**: `verifyApplicationPaymentAction`, `voidApplicationPaymentAction`, `recordApplicationRefundAction`, downward overpaid repricing, and cancelling paid bookings enforce `requireSuperAdmin()`.
- **Wholesale Cost & PII Redaction**: `BookingPricingAndPaymentCard` preserves `staff` wholesale/supplier redaction (`Spec 0033`) while linking private receipts via `/api/media/[...key]`.

### UI & Design Direction
- **Surface Mode**: `Operate` (`../../DESIGN.md`, `../../PRODUCT.md`)
- **Theme & Token Discipline**: Semantic `--status-{warning,danger,info,success}` badges for `refund_pending`, `refunded`, and `Pending Verification`; `tabular-nums` across all PKR figures.

### Configuration Required
None — Migration `0009` applies via `npm run db:migrate`.

---

## Build Plan

- [x] **Task 1**: Create `payment-ledger.ts`, `seat-status.ts`, Migration `0009`, Drizzle schema/snapshot updates, and `deleteSupplier` / `deleteHajjPackage` `RESTRICT` guards — satisfies **AC-1**, **AC-2**
- [x] **Task 2**: Implement dual-role payment verification, mandatory non-cash receipts, `voidApplicationPaymentAction`, `recordApplicationRefundAction`, `swapApprovedApplicationInventoryAction`, strict CSV `agreedTotalPkr`, and `BookingPricingAndPaymentCard` UI — satisfies **AC-2**, **AC-3**, **AC-4**, **AC-5**
- [x] **Task 3**: Implement atomic traveller-count repricing & closed-batch guard in `pilgrim-documents.ts`, duplicate passport guard, 25% default deposits & non-KSA ticket dates on booking creation, and unified `computeInventorySeatStatus` callers — satisfies **AC-2**, **AC-4**, **AC-5**
- [x] **Task 4**: Fix `quote-hints.ts` `sharedRoomType`/`quint`/`lockedVisaRatePerPersonPkr`, `visa-calc.ts` `<= 90d` guard, and `company-info.ts` phone SSOT — satisfies **AC-5**
- [x] **Task 5**: Add `tests/unit/slice-c-ledger-schema-and-inventory.test.tsx`, align pre-existing payment/voucher tests, and verify all release gates — satisfies **AC-1**..**AC-5**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / E2E Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-DOM-08`, `CONST-SEC-03` | `web/tests/unit/slice-c-ledger-schema-and-inventory.test.tsx` | `npm test` |
| **AC-2** | `CONST-DOM-08` | `web/tests/unit/slice-c-ledger-schema-and-inventory.test.tsx` | `npm test` |
| **AC-3** | `CONST-DOM-08`, `CONST-SEC-02` | `web/tests/unit/slice-c-ledger-schema-and-inventory.test.tsx` | `npm test` |
| **AC-4** | `CONST-DOM-07`, `CONST-DOM-08` | `web/tests/unit/slice-c-ledger-schema-and-inventory.test.tsx` | `npm test` |
| **AC-5** | `CONST-DOM-01`, `CONST-OMNI-01` | `web/tests/unit/slice-c-ledger-schema-and-inventory.test.tsx` | `npm test` |

**Critical Test Scenarios**:
- **Happy Path**: Fixed-price booking defaults `depositRequiredPkr` to 25%; `staff` submits bank receipt (`verifiedAt = null`); `super_admin` clicks Verify -> `deposit_paid` unlocks voucher; void/refund recalculates ledger cleanly, covers **AC-2**, **AC-3**.
- **Failure / Concurrency / Idempotency**: `depositRequiredPkr = 0` + `PKR 1` stays `partially_paid` (voucher `403`); passenger increase on `paid_in_full` booking increments `agreedTotalPkr` and revokes `paid_in_full`; `deleteSupplier()` soft-deactivates instead of wiping `vendor_sync_items`, covers **AC-1**, **AC-2**, **AC-4**.
- **AuthZ / Redaction / A11y**: `staff` blocked (`403`) from `verifyApplicationPaymentAction`, `voidApplicationPaymentAction`, `recordApplicationRefundAction`, and cancelling paid bookings, covers **AC-3**.

**Release Gates Required**:
- `npx next typegen && npm run typecheck && npx tsc --noEmit -p tests/e2e/tsconfig.json`
- `npm run lint` (`0` errors)
- `npx vitest run tests/unit tests/seo` & Node domain suites
- `npm run build` & `npm run cdd:check`

---

## Context, Options Considered & Consequences

### Context
Following Slices A and B, Slice C closes the schema, financial-ledger, deposit-gate, and inventory-amendment flaws so no payment typo is irreversible, no `PKR 1` payment unlocks confirmed vouchers, and no passenger amendment leaves unpaid travellers on a paid manifest.

### Options Considered
1. **Option 1 — Immutable `entry_type` (`payment` / `refund`) + `voidedAt` Columns**:
   - *Pros*: Keeps `amount_pkr > 0` intact, preserves complete audit history of voids and refunds, and supports partial/full refunds cleanly.
   - *Cons*: Requires aggregating `SUM(payment) - SUM(refund)` where `voided_at IS NULL`.
2. **Option 2 — Allow Physical `DELETE` or Negative `amount_pkr` Rows**:
   - *Pros*: Simpler single `SUM(amount_pkr)`.
   - *Cons*: Destroys tax audit trail on deletes and weakens `amount_pkr > 0` integrity.

### Rationale
Option 1 aligns with owner policy (`A1`–`A3`), `CONST-DOM-08`, and 6-year tax retention requirements.

### Consequences
- **Positive**: Complete void/refund workflow, 25% deposit enforcement, dual-role receipt verification, and safe passenger/batch amendments.
- **Negative / Tradeoffs**: `staff`-recorded payments require a `super_admin` click to verify before unlocking vouchers/portals.
- **Neutral**: Migration `0009` is purely additive/constraint-hardening with zero downtime.

### References & Follow-Up
- [`CONSTITUTION.md`](../CONSTITUTION.md) · [`Spec 0033`](./0033-slice-a-security-rbac-and-guardrails.md) · [`Spec 0034`](./0034-slice-b-public-funnel-portals-and-vouchers.md)
- [ ] Run `npm run db:migrate` on production Neon prior to deploying Slice C.
