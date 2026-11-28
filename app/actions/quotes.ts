"use server"

import crypto from "node:crypto"
import { revalidatePath } from "next/cache"
import { and, desc, eq, gte, lte, sql } from "drizzle-orm"
import { z } from "zod"

import {
  ensureApplicationDocumentPortalUnlockedTx,
  type EnsureDocumentPortalTokenResult,
} from "@/app/actions/pilgrim-documents"
import { db, withTransaction, type DbOrTx } from "@/db"
import * as schema from "@/db/schema"
import {
  DEPOSIT_PAID_PAYMENT_STATUS,
  type ExtendedApplicationStatus,
  type ExtendedPaymentStatus,
} from "@/db/schema/applications"
import { recordAuditLog } from "@/lib/audit-log"
import { requireAdmin, requireSuperAdmin } from "@/lib/auth-guard"
import { getCompanyInfo } from "@/lib/company-info"
import { logger } from "@/lib/logger"
import {
  sendPilgrimDocumentPortalEmail,
  sendQuotationEmail,
} from "@/lib/security/mailer"
import { getCanonicalSiteUrl } from "@/lib/seo/metadata"
import { extractStorageKeyFromUrlOrKey } from "@/lib/storage/r2"
import {
  APPLICATION_PIPELINE_STATUSES,
  applicationStatusUpdateSchema,
  recordApplicationPaymentSchema,
  saveDirectBookingPricingSchema,
  verifyApplicationPaymentSchema,
  type SaveDirectBookingPricingInputRaw,
} from "@/lib/validations/quote"

export type SaveDirectBookingPricingInput = SaveDirectBookingPricingInputRaw

type DrizzleAppStatusInsert = typeof schema.applications.$inferInsert["status"]
type DrizzlePaymentStatusInsert =
  typeof schema.applications.$inferInsert["paymentStatus"]

const issueVoucherTokenSchema = z.object({
  applicationId: z.string().uuid("Invalid application ID"),
})

const sendBookingSummaryEmailSchema = z.object({
  applicationId: z.string().uuid("Invalid application ID"),
  recipientEmail: z.string().trim().email("Invalid recipient email").optional(),
})

const exportApplicationsCsvSchema = z
  .object({
    status: z.enum(APPLICATION_PIPELINE_STATUSES).optional(),
    fromDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    toDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  })
  .optional()

const ALLOWED_STATUS_TRANSITIONS: Record<
  ExtendedApplicationStatus,
  ReadonlySet<ExtendedApplicationStatus>
> = {
  pending_quote: new Set<ExtendedApplicationStatus>([
    "pending_quote",
    "quoted",
    "approved",
    "rejected",
    "cancelled",
  ]),
  quoted: new Set<ExtendedApplicationStatus>([
    "pending_quote",
    "quoted",
    "revision_requested",
    "approved",
    "rejected",
    "cancelled",
  ]),
  revision_requested: new Set<ExtendedApplicationStatus>([
    "pending_quote",
    "quoted",
    "revision_requested",
    "approved",
    "rejected",
    "cancelled",
  ]),
  approved: new Set<ExtendedApplicationStatus>([
    "approved",
    "rejected",
    "cancelled",
  ]),
  rejected: new Set<ExtendedApplicationStatus>(["rejected", "pending_quote"]),
  cancelled: new Set<ExtendedApplicationStatus>(["cancelled", "pending_quote"]),
}

function canTransitionStatus(
  fromStatus: ExtendedApplicationStatus,
  toStatus: ExtendedApplicationStatus
): boolean {
  const allowed = ALLOWED_STATUS_TRANSITIONS[fromStatus]
  return allowed ? allowed.has(toStatus) : false
}

function computeDeterministicPaymentStatus(params: {
  amountPaidPkr: number
  agreedTotalPkr: number
  depositRequiredPkr: number
}): ExtendedPaymentStatus {
  const paid = Math.max(0, Math.floor(params.amountPaidPkr))
  const total = Math.max(0, Math.floor(params.agreedTotalPkr))
  const deposit = Math.max(0, Math.floor(params.depositRequiredPkr))

  if (paid <= 0 || total <= 0) {
    return "unpaid"
  }
  if (paid >= total) {
    return "paid_in_full"
  }
  if (deposit > 0 && paid < deposit) {
    return "partially_paid"
  }
  return DEPOSIT_PAID_PAYMENT_STATUS as unknown as ExtendedPaymentStatus
}

function isVoucherEligible(
  status: string,
  paymentStatus: string,
  amountPaidPkr: number,
  agreedTotalPkr: number
): boolean {
  if (status !== "approved" || agreedTotalPkr <= 0 || amountPaidPkr <= 0) {
    return false
  }
  return (
    paymentStatus === "paid_in_full" ||
    paymentStatus === String(DEPOSIT_PAID_PAYMENT_STATUS)
  )
}

function computeInventoryBatchStatus(
  bookedSeats: number,
  totalSeats: number,
  currentStatus: "open" | "filling_fast" | "sold_out" | "closed",
  preserveClosed: boolean
): "open" | "filling_fast" | "sold_out" | "closed" {
  if (preserveClosed && currentStatus === "closed") {
    return "closed"
  }
  const remaining = totalSeats - bookedSeats
  if (totalSeats <= 0 || remaining <= 0) {
    return "sold_out"
  }
  if (remaining <= 5) {
    return "filling_fast"
  }
  return "open"
}

function revalidateDeskAndApplicationPaths(
  applicationId: string,
  extraPath?: string | null
): void {
  const paths = [
    "/",
    "/admin",
    "/admin/desk",
    "/admin/studio",
    "/admin/catalog",
    "/admin/applications",
    `/admin/applications/${applicationId}`,
    `/admin/applications/${applicationId}/voucher`,
    ...(extraPath ? [extraPath] : []),
  ]
  for (const p of paths) {
    try {
      revalidatePath(p)
    } catch {
      // Safe no-op outside Next.js request store
    }
  }
}

async function dispatchPortalUnlockedEmailNonFatal(
  portalUnlock: EnsureDocumentPortalTokenResult
): Promise<void> {
  if (
    !portalUnlock.unlocked ||
    !portalUnlock.newlyMinted ||
    !portalUnlock.portalPath ||
    !portalUnlock.customerEmail
  ) {
    return
  }

  try {
    const [settingsRow] = await db.select().from(schema.agencySettings).limit(1)
    const companyInfo = getCompanyInfo(settingsRow ?? null)
    const portalUrl = `${getCanonicalSiteUrl().origin}${portalUnlock.portalPath}`
    await sendPilgrimDocumentPortalEmail({
      to: portalUnlock.customerEmail,
      customerName: portalUnlock.customerName,
      referenceNumber: portalUnlock.referenceNumber,
      portalUrl,
      event: "portal_unlocked",
      companyInfo,
    })
  } catch (mailErr: unknown) {
    logger.warn("Non-fatal document portal unlock email warning", {
      referenceNumber: portalUnlock.referenceNumber,
      error: mailErr,
    })
  }
}

function sanitizeCsvCellInternal(
  raw: string | number | null | undefined
): string {
  if (raw === null || raw === undefined) {
    return '""'
  }
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? `"${raw}"` : '"0"'
  }
  let text = String(raw)
  const trimmedLeading = text.replace(/^[ \t\r\n]+/, "")
  if (
    /^[\t\r=+\-@|]/.test(text) ||
    (trimmedLeading.length > 0 && /^[=+\-@\t\r|]/.test(trimmedLeading))
  ) {
    text = `'${text}`
  }
  return `"${text.replace(/"/g, '""')}"`
}

function formatPktTimestamp(dateInput: Date | string): string {
  const dateObj = dateInput instanceof Date ? dateInput : new Date(dateInput)
  if (Number.isNaN(dateObj.getTime())) return ""
  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(dateObj)
  return `${formatted} PKT`
}

async function queryVerifiedPaidSumPkr(
  tx: DbOrTx,
  applicationId: string
): Promise<number> {
  const [paidSumRow] = await tx
    .select({
      verifiedTotal: sql<number>`COALESCE(SUM(${schema.applicationPayments.amountPkr}), 0)::bigint`,
    })
    .from(schema.applicationPayments)
    .where(
      and(
        eq(schema.applicationPayments.applicationId, applicationId),
        sql`${schema.applicationPayments.verifiedAt} IS NOT NULL`
      )
    )
  return Math.max(0, Math.floor(Number(paidSumRow?.verifiedTotal ?? 0)))
}

type SeatInventoryOutcome =
  | { ok: true }
  | {
      ok: false
      code:
        | "PACKAGE_INACTIVE"
        | "BATCH_NOT_FOUND"
        | "BATCH_CLOSED"
        | "TICKET_NOT_FOUND"
        | "TICKET_INACTIVE"
        | "TICKET_CLOSED"
        | "INSUFFICIENT_SEATS"
      error: string
    }

/**
 * Atomically reserves or releases `adults + children` seats under PostgreSQL `FOR UPDATE`
 * row locks across BOTH `group_departures` and `group_tickets` (`CONST-DOM-07`).
 */
async function adjustSeatInventoryOnTransitionTx(
  tx: DbOrTx,
  params: {
    groupPackageId: string | null
    groupDepartureId: string | null
    groupTicketId: string | null
    seatsCount: number
    prevStatus: ExtendedApplicationStatus
    nextStatus: ExtendedApplicationStatus
    now: Date
  }
): Promise<SeatInventoryOutcome> {
  const {
    groupPackageId,
    groupDepartureId,
    groupTicketId,
    seatsCount,
    prevStatus,
    nextStatus,
    now,
  } = params

  const isReserving = prevStatus !== "approved" && nextStatus === "approved"
  const isReleasing =
    prevStatus === "approved" &&
    (nextStatus === "cancelled" || nextStatus === "rejected") &&
    seatsCount > 0

  if (groupDepartureId && isReserving) {
    if (groupPackageId) {
      const [pkgCheck] = await tx
        .select({ isActive: schema.groupPackages.isActive })
        .from(schema.groupPackages)
        .where(eq(schema.groupPackages.id, groupPackageId))
        .limit(1)
      if (!pkgCheck || !pkgCheck.isActive) {
        return {
          ok: false,
          code: "PACKAGE_INACTIVE",
          error: "Cannot approve booking: parent group package is inactive.",
        }
      }
    }

    const depLockRes = await tx.execute(
      sql`SELECT id, total_seats, booked_seats, status::text AS status FROM group_departures WHERE id = ${groupDepartureId} FOR UPDATE`
    )
    const depRow = (
      depLockRes as unknown as {
        rows?: Array<{
          id: string
          total_seats: number
          booked_seats: number
          status: "open" | "filling_fast" | "sold_out" | "closed"
        }>
      }
    ).rows?.[0]

    if (!depRow) {
      return {
        ok: false,
        code: "BATCH_NOT_FOUND",
        error: "Group departure batch not found.",
      }
    }
    if (depRow.status === "closed") {
      return {
        ok: false,
        code: "BATCH_CLOSED",
        error: "Cannot approve booking: departure batch is closed.",
      }
    }
    if (depRow.booked_seats + seatsCount > depRow.total_seats) {
      const remaining = Math.max(0, depRow.total_seats - depRow.booked_seats)
      return {
        ok: false,
        code: "INSUFFICIENT_SEATS",
        error: `Insufficient seats in departure batch: ${remaining} available, ${seatsCount} required (adults + children).`,
      }
    }

    const newBooked = depRow.booked_seats + seatsCount
    const newBatchStatus = computeInventoryBatchStatus(
      newBooked,
      depRow.total_seats,
      depRow.status,
      false
    )
    await tx
      .update(schema.groupDepartures)
      .set({
        bookedSeats: newBooked,
        status: newBatchStatus,
        updatedAt: now,
      })
      .where(eq(schema.groupDepartures.id, depRow.id))
  } else if (groupDepartureId && isReleasing) {
    const depLockRes = await tx.execute(
      sql`SELECT id, total_seats, booked_seats, status::text AS status FROM group_departures WHERE id = ${groupDepartureId} FOR UPDATE`
    )
    const depRow = (
      depLockRes as unknown as {
        rows?: Array<{
          id: string
          total_seats: number
          booked_seats: number
          status: "open" | "filling_fast" | "sold_out" | "closed"
        }>
      }
    ).rows?.[0]

    if (depRow) {
      const newBooked = Math.max(0, depRow.booked_seats - seatsCount)
      const newBatchStatus = computeInventoryBatchStatus(
        newBooked,
        depRow.total_seats,
        depRow.status,
        true
      )
      await tx
        .update(schema.groupDepartures)
        .set({
          bookedSeats: newBooked,
          status: newBatchStatus,
          updatedAt: now,
        })
        .where(eq(schema.groupDepartures.id, depRow.id))
    }
  }

  if (groupTicketId && isReserving) {
    const ticketLockRes = await tx.execute(
      sql`SELECT id, is_active, total_seats, booked_seats, status::text AS status FROM group_tickets WHERE id = ${groupTicketId} FOR UPDATE`
    )
    const ticketRow = (
      ticketLockRes as unknown as {
        rows?: Array<{
          id: string
          is_active: boolean
          total_seats: number
          booked_seats: number
          status: "open" | "filling_fast" | "sold_out" | "closed"
        }>
      }
    ).rows?.[0]

    if (!ticketRow) {
      return {
        ok: false,
        code: "TICKET_NOT_FOUND",
        error: "Group ticket allocation not found.",
      }
    }
    if (!ticketRow.is_active) {
      return {
        ok: false,
        code: "TICKET_INACTIVE",
        error: "Cannot approve booking: group ticket batch is inactive.",
      }
    }
    if (ticketRow.status === "closed") {
      return {
        ok: false,
        code: "TICKET_CLOSED",
        error: "Cannot approve booking: group ticket allocation is closed.",
      }
    }
    if (ticketRow.booked_seats + seatsCount > ticketRow.total_seats) {
      const remaining = Math.max(
        0,
        ticketRow.total_seats - ticketRow.booked_seats
      )
      return {
        ok: false,
        code: "INSUFFICIENT_SEATS",
        error: `Insufficient seats remaining on group ticket batch: ${remaining} available, ${seatsCount} required (adults + children).`,
      }
    }

    const newBooked = ticketRow.booked_seats + seatsCount
    const newTicketStatus = computeInventoryBatchStatus(
      newBooked,
      ticketRow.total_seats,
      ticketRow.status,
      false
    )
    await tx
      .update(schema.groupTickets)
      .set({
        bookedSeats: newBooked,
        status: newTicketStatus,
        updatedAt: now,
      })
      .where(eq(schema.groupTickets.id, ticketRow.id))
  } else if (groupTicketId && isReleasing) {
    const ticketLockRes = await tx.execute(
      sql`SELECT id, total_seats, booked_seats, status::text AS status FROM group_tickets WHERE id = ${groupTicketId} FOR UPDATE`
    )
    const ticketRow = (
      ticketLockRes as unknown as {
        rows?: Array<{
          id: string
          total_seats: number
          booked_seats: number
          status: "open" | "filling_fast" | "sold_out" | "closed"
        }>
      }
    ).rows?.[0]

    if (ticketRow) {
      const newBooked = Math.max(0, ticketRow.booked_seats - seatsCount)
      const newTicketStatus = computeInventoryBatchStatus(
        newBooked,
        ticketRow.total_seats,
        ticketRow.status,
        true
      )
      await tx
        .update(schema.groupTickets)
        .set({
          bookedSeats: newBooked,
          status: newTicketStatus,
          updatedAt: now,
        })
        .where(eq(schema.groupTickets.id, ticketRow.id))
    }
  }

  return { ok: true }
}

/**
 * Updates direct booking financials & status on `applications` (`OD-12`),
 * enforces `super_admin`-only wholesale net cost / margin / internal notes guards (`T-061`),
 * recalculates `paymentStatus` against verified `application_payments` ledger rows,
 * atomically reserves/releases seats (`group_departures` & `group_tickets`),
 * and writes an immutable `audit_logs` record.
 */
export async function saveDirectBookingPricingAction(rawInput: unknown) {
  const session = await requireAdmin()
  const isSuperAdmin = session.user.role === "super_admin"

  if (!rawInput || typeof rawInput !== "object" || Array.isArray(rawInput)) {
    return {
      success: false as const,
      code: "VALIDATION_ERROR" as const,
      error: "Invalid booking pricing payload.",
    }
  }

  const parsed = saveDirectBookingPricingSchema.safeParse(rawInput)
  if (!parsed.success) {
    return {
      success: false as const,
      code: "VALIDATION_ERROR" as const,
      error:
        parsed.error.issues[0]?.message ||
        "Invalid direct booking pricing values.",
    }
  }

  const input = parsed.data
  const requestedTargetStatus = input.targetStatus as
    | ExtendedApplicationStatus
    | undefined

  try {
    const txOutcome = await withTransaction(async (tx) => {
      const lockedAppResult = await tx.execute(
        sql`SELECT id, reference_number, source::text AS source, status::text AS status, adults, children, infants, agreed_total_pkr, deposit_required_pkr, amount_paid_pkr, payment_status::text AS payment_status, supplier_id, supplier_net_cost_pkr, commission_pkr, customer_price_notes, internal_admin_notes, group_package_id, group_departure_id, group_ticket_id, quote_sent_at, approved_at, voucher_token FROM applications WHERE id = ${input.applicationId} FOR UPDATE`
      )
      const appRow = (
        lockedAppResult as unknown as {
          rows?: Array<{
            id: string
            reference_number: string
            source: string
            status: ExtendedApplicationStatus
            adults: number
            children: number
            infants: number
            agreed_total_pkr: number
            deposit_required_pkr: number
            amount_paid_pkr: number
            payment_status: string
            supplier_id: string | null
            supplier_net_cost_pkr: number
            commission_pkr: number
            customer_price_notes: string | null
            internal_admin_notes: string | null
            group_package_id: string | null
            group_departure_id: string | null
            group_ticket_id: string | null
            quote_sent_at: Date | string | null
            approved_at: Date | string | null
            voucher_token: string | null
          }>
        }
      ).rows?.[0]

      if (!appRow) {
        return {
          success: false as const,
          code: "NOT_FOUND" as const,
          error: "Application dossier not found.",
        }
      }

      const agreedTotalPkr = Math.max(0, Math.floor(input.agreedTotalPkr))
      const depositRequiredPkr = Math.max(
        0,
        Math.floor(input.depositRequiredPkr ?? 0)
      )

      const effectiveSupplierId = isSuperAdmin
        ? input.supplierId?.trim() || null
        : appRow.supplier_id
      const effectiveNetCostPkr = isSuperAdmin
        ? Math.max(0, Math.floor(input.supplierNetCostPkr ?? 0))
        : Math.max(0, Math.floor(Number(appRow.supplier_net_cost_pkr ?? 0)))
      const effectiveInternalNotes = isSuperAdmin
        ? (input.internalAdminNotes ?? "").trim() || null
        : appRow.internal_admin_notes

      if (effectiveNetCostPkr > 0 && agreedTotalPkr < effectiveNetCostPkr) {
        if (!isSuperAdmin || !input.allowBelowNetCost) {
          return {
            success: false as const,
            code: "BELOW_NET_COST_FORBIDDEN" as const,
            error:
              "Selling below supplier net cost requires super_admin authorization with explicit allowBelowNetCost override.",
          }
        }
      }

      const commissionPkr =
        effectiveNetCostPkr > 0
          ? Math.max(0, agreedTotalPkr - effectiveNetCostPkr)
          : 0

      const verifiedPaidPkr = await queryVerifiedPaidSumPkr(
        tx,
        input.applicationId
      )
      const effectivePaymentStatus = computeDeterministicPaymentStatus({
        amountPaidPkr: verifiedPaidPkr,
        agreedTotalPkr,
        depositRequiredPkr,
      })

      const prevStatus = appRow.status
      const nextStatus: ExtendedApplicationStatus =
        requestedTargetStatus ?? prevStatus

      if (!canTransitionStatus(prevStatus, nextStatus)) {
        return {
          success: false as const,
          code: "INVALID_STATUS_TRANSITION" as const,
          error: `Transition from "${prevStatus}" to "${nextStatus}" is not permitted.`,
        }
      }

      if (
        (nextStatus === "quoted" || nextStatus === "approved") &&
        agreedTotalPkr <= 0
      ) {
        return {
          success: false as const,
          code: "ZERO_TOTAL_FORBIDDEN" as const,
          error: `Cannot mark application as "${nextStatus}" with PKR 0 agreed total.`,
        }
      }

      const now = new Date()
      const seatsCount = Math.max(
        0,
        Math.floor(appRow.adults) + Math.floor(appRow.children)
      )

      const inventoryCheck = await adjustSeatInventoryOnTransitionTx(tx, {
        groupPackageId: appRow.group_package_id,
        groupDepartureId: appRow.group_departure_id,
        groupTicketId: appRow.group_ticket_id,
        seatsCount,
        prevStatus,
        nextStatus,
        now,
      })

      if (!inventoryCheck.ok) {
        return {
          success: false as const,
          code: inventoryCheck.code,
          error: inventoryCheck.error,
        }
      }

      let nextVoucherToken = appRow.voucher_token
      if (nextStatus === "cancelled" || nextStatus === "rejected") {
        nextVoucherToken = null
      } else if (
        isVoucherEligible(
          nextStatus,
          effectivePaymentStatus,
          verifiedPaidPkr,
          agreedTotalPkr
        ) &&
        !nextVoucherToken
      ) {
        nextVoucherToken = crypto.randomBytes(24).toString("base64url")
      }

      const cleanCustomerNotes = (input.customerPriceNotes ?? "").trim() || null

      await tx
        .update(schema.applications)
        .set({
          agreedTotalPkr,
          depositRequiredPkr,
          amountPaidPkr: verifiedPaidPkr,
          paymentStatus:
            effectivePaymentStatus as unknown as DrizzlePaymentStatusInsert,
          supplierId: effectiveSupplierId,
          supplierNetCostPkr: effectiveNetCostPkr,
          commissionPkr,
          customerPriceNotes: cleanCustomerNotes,
          internalAdminNotes: effectiveInternalNotes,
          status: nextStatus as unknown as DrizzleAppStatusInsert,
          voucherToken: nextVoucherToken,
          ...(nextStatus === "quoted" || nextStatus === "approved"
            ? { quoteSentAt: appRow.quote_sent_at ? new Date(appRow.quote_sent_at) : now }
            : {}),
          ...(nextStatus === "approved" && prevStatus !== "approved"
            ? { approvedAt: now }
            : {}),
          ...(nextStatus === "approved" ||
          nextStatus === "rejected" ||
          nextStatus === "cancelled"
            ? { decisionAt: now }
            : {}),
          updatedAt: now,
        })
        .where(eq(schema.applications.id, input.applicationId))

      await recordAuditLog(
        {
          actorId: session.user.id,
          actorRole: session.user.role,
          action: "application.pricing.save",
          entityType: "application",
          entityId: input.applicationId,
          before: {
            status: prevStatus,
            agreedTotalPkr: Number(appRow.agreed_total_pkr ?? 0),
            depositRequiredPkr: Number(appRow.deposit_required_pkr ?? 0),
            amountPaidPkr: Number(appRow.amount_paid_pkr ?? 0),
            paymentStatus: appRow.payment_status,
            supplierId: appRow.supplier_id,
            supplierNetCostPkr: Number(appRow.supplier_net_cost_pkr ?? 0),
            commissionPkr: Number(appRow.commission_pkr ?? 0),
          },
          after: {
            status: nextStatus,
            agreedTotalPkr,
            depositRequiredPkr,
            amountPaidPkr: verifiedPaidPkr,
            paymentStatus: effectivePaymentStatus,
            supplierId: effectiveSupplierId,
            supplierNetCostPkr: effectiveNetCostPkr,
            commissionPkr,
          },
        },
        tx
      )

      const portalUnlock = await ensureApplicationDocumentPortalUnlockedTx(
        tx,
        input.applicationId
      )

      return {
        success: true as const,
        agreedTotalPkr,
        depositRequiredPkr,
        amountPaidPkr: verifiedPaidPkr,
        paymentStatus: effectivePaymentStatus,
        status: nextStatus,
        ...(isSuperAdmin
          ? {
              supplierId: effectiveSupplierId,
              supplierNetCostPkr: effectiveNetCostPkr,
              commissionPkr,
            }
          : {}),
        voucherToken: isVoucherEligible(
          nextStatus,
          effectivePaymentStatus,
          verifiedPaidPkr,
          agreedTotalPkr
        )
          ? nextVoucherToken
          : null,
        portalUnlock,
      }
    })

    if (!txOutcome.success) {
      return txOutcome
    }

    await dispatchPortalUnlockedEmailNonFatal(txOutcome.portalUnlock)
    revalidateDeskAndApplicationPaths(
      input.applicationId,
      txOutcome.portalUnlock.portalPath
    )
    const { portalUnlock: _unusedPortalUnlock, ...result } = txOutcome
    void _unusedPortalUnlock
    return result
  } catch (err: unknown) {
    return {
      success: false as const,
      code: "INTERNAL_ERROR" as const,
      error:
        err instanceof Error
          ? err.message
          : "Unexpected error while saving booking pricing.",
    }
  }
}

/**
 * Transitions an application's status atomically (`SELECT ... FOR UPDATE`),
 * enforcing allowed state transitions, reserving `adults + children` seats on
 * `approved` across `group_departures` AND `group_tickets`, and releasing seats once on
 * `approved -> cancelled | rejected` (`T-022`, `CONST-DOM-07`).
 */
export async function updateApplicationStatus(rawInput: unknown) {
  const session = await requireAdmin()

  const parsed = applicationStatusUpdateSchema.safeParse(rawInput)
  if (!parsed.success) {
    return {
      success: false as const,
      code: "VALIDATION_ERROR" as const,
      error: parsed.error.issues[0]?.message || "Invalid status update input.",
    }
  }

  const reason =
    rawInput &&
    typeof rawInput === "object" &&
    "reason" in rawInput &&
    typeof (rawInput as { reason?: unknown }).reason === "string"
      ? (rawInput as { reason: string }).reason.trim().slice(0, 500)
      : undefined

  const { applicationId, assignedStaffUserId } = parsed.data
  const targetStatus = parsed.data.status as unknown as ExtendedApplicationStatus

  try {
    const txRes = await withTransaction(async (tx) => {
      const lockedAppResult = await tx.execute(
        sql`SELECT id, status::text AS status, adults, children, infants, agreed_total_pkr, deposit_required_pkr, amount_paid_pkr, payment_status::text AS payment_status, group_package_id, group_departure_id, group_ticket_id, quote_sent_at, approved_at, voucher_token FROM applications WHERE id = ${applicationId} FOR UPDATE`
      )
      const appRow = (
        lockedAppResult as unknown as {
          rows?: Array<{
            id: string
            status: ExtendedApplicationStatus
            adults: number
            children: number
            infants: number
            agreed_total_pkr: number
            deposit_required_pkr: number
            amount_paid_pkr: number
            payment_status: string
            group_package_id: string | null
            group_departure_id: string | null
            group_ticket_id: string | null
            quote_sent_at: Date | string | null
            approved_at: Date | string | null
            voucher_token: string | null
          }>
        }
      ).rows?.[0]

      if (!appRow) {
        return {
          success: false as const,
          code: "NOT_FOUND" as const,
          error: "Application not found.",
        }
      }

      const prevStatus = appRow.status
      if (!canTransitionStatus(prevStatus, targetStatus)) {
        return {
          success: false as const,
          code: "INVALID_STATUS_TRANSITION" as const,
          error: `Transition from "${prevStatus}" to "${targetStatus}" is not permitted.`,
        }
      }

      const agreedTotalPkr = Math.max(
        0,
        Math.floor(Number(appRow.agreed_total_pkr ?? 0))
      )
      if (targetStatus === "approved" && agreedTotalPkr <= 0) {
        return {
          success: false as const,
          code: "QUOTE_REQUIRED" as const,
          error:
            "Cannot approve booking without a positive agreed PKR total on file.",
        }
      }

      if (targetStatus === "quoted" && agreedTotalPkr <= 0) {
        return {
          success: false as const,
          code: "QUOTE_REQUIRED" as const,
          error:
            "Cannot mark application as quoted before saving a positive agreed PKR total.",
        }
      }

      const now = new Date()
      const seatsCount = Math.max(
        0,
        Math.floor(appRow.adults) + Math.floor(appRow.children)
      )

      const inventoryCheck = await adjustSeatInventoryOnTransitionTx(tx, {
        groupPackageId: appRow.group_package_id,
        groupDepartureId: appRow.group_departure_id,
        groupTicketId: appRow.group_ticket_id,
        seatsCount,
        prevStatus,
        nextStatus: targetStatus,
        now,
      })

      if (!inventoryCheck.ok) {
        return {
          success: false as const,
          code: inventoryCheck.code,
          error: inventoryCheck.error,
        }
      }

      const verifiedPaidPkr = await queryVerifiedPaidSumPkr(tx, applicationId)
      const effectivePaidPkr = Math.max(
        verifiedPaidPkr,
        Math.max(0, Math.floor(Number(appRow.amount_paid_pkr ?? 0)))
      )
      const effectivePaymentStatus =
        verifiedPaidPkr > 0
          ? computeDeterministicPaymentStatus({
              amountPaidPkr: verifiedPaidPkr,
              agreedTotalPkr,
              depositRequiredPkr: Number(appRow.deposit_required_pkr ?? 0),
            })
          : appRow.payment_status

      let nextVoucherToken = appRow.voucher_token
      if (targetStatus === "cancelled" || targetStatus === "rejected") {
        nextVoucherToken = null
      } else if (
        isVoucherEligible(
          targetStatus,
          effectivePaymentStatus,
          effectivePaidPkr,
          agreedTotalPkr
        ) &&
        !nextVoucherToken
      ) {
        nextVoucherToken = crypto.randomBytes(24).toString("base64url")
      }

      await tx
        .update(schema.applications)
        .set({
          status: targetStatus as unknown as DrizzleAppStatusInsert,
          voucherToken: nextVoucherToken,
          ...(assignedStaffUserId !== undefined
            ? { assignedStaffUserId: assignedStaffUserId || null }
            : {}),
          ...(targetStatus === "quoted"
            ? { quoteSentAt: appRow.quote_sent_at ? new Date(appRow.quote_sent_at) : now }
            : {}),
          ...(targetStatus === "approved" && prevStatus !== "approved"
            ? { approvedAt: now }
            : {}),
          ...(targetStatus === "approved" ||
          targetStatus === "rejected" ||
          targetStatus === "cancelled"
            ? { decisionAt: now }
            : {}),
          updatedAt: now,
        })
        .where(eq(schema.applications.id, applicationId))

      await recordAuditLog(
        {
          actorId: session.user.id,
          actorRole: session.user.role,
          action: "application.status.update",
          entityType: "application",
          entityId: applicationId,
          before: { status: prevStatus },
          after: {
            status: targetStatus,
            reason: reason ?? null,
          },
        },
        tx
      )

      const portalUnlock = await ensureApplicationDocumentPortalUnlockedTx(
        tx,
        applicationId
      )

      return {
        success: true as const,
        status: targetStatus,
        portalUnlock,
      }
    })

    if (!txRes.success) {
      return txRes
    }

    await dispatchPortalUnlockedEmailNonFatal(txRes.portalUnlock)
    revalidateDeskAndApplicationPaths(
      applicationId,
      txRes.portalUnlock.portalPath
    )
    return {
      success: true as const,
      status: txRes.status,
    }
  } catch (err: unknown) {
    return {
      success: false as const,
      code: "INTERNAL_ERROR" as const,
      error:
        err instanceof Error
          ? err.message
          : "Failed to update application status.",
    }
  }
}

/**
 * Records a verified manual payment directly against `applications.id` in the append-only
 * `application_payments` ledger (`OD-03`, `OD-12`), enforces private `receipts/` proof prefix,
 * prevents overpayment, and updates `applications.amountPaidPkr` + `applications.paymentStatus`.
 */
export async function recordApplicationPaymentAction(rawInput: unknown) {
  const session = await requireAdmin()

  if (!rawInput || typeof rawInput !== "object" || Array.isArray(rawInput)) {
    return {
      success: false as const,
      code: "VALIDATION_ERROR" as const,
      error: "Invalid payment record input.",
    }
  }

  const rawObj = rawInput as Record<string, unknown>
  const parsed = recordApplicationPaymentSchema.safeParse(rawObj)
  if (!parsed.success) {
    return {
      success: false as const,
      code: "VALIDATION_ERROR" as const,
      error: parsed.error.issues[0]?.message || "Invalid payment record input.",
    }
  }

  const {
    applicationId,
    amountPkr,
    paymentMethod,
    bankReference,
    receiptR2Key: rawReceiptKey,
    notes,
  } = parsed.data

  let normalizedReceiptKey: string | null = null
  if (rawReceiptKey && rawReceiptKey.trim().length > 0) {
    const extracted = extractStorageKeyFromUrlOrKey(rawReceiptKey)
    if (!extracted || !extracted.startsWith("receipts/")) {
      return {
        success: false as const,
        code: "INVALID_RECEIPT_KEY" as const,
        error:
          "Payment proof receipt key must reside under the private 'receipts/' R2 prefix.",
      }
    }
    normalizedReceiptKey = extracted
  }

  try {
    const txRes = await withTransaction(async (tx) => {
      const lockedAppResult = await tx.execute(
        sql`SELECT id, status::text AS status, agreed_total_pkr, deposit_required_pkr, amount_paid_pkr, payment_status::text AS payment_status, voucher_token FROM applications WHERE id = ${applicationId} FOR UPDATE`
      )
      const appRow = (
        lockedAppResult as unknown as {
          rows?: Array<{
            id: string
            status: ExtendedApplicationStatus
            agreed_total_pkr: number
            deposit_required_pkr: number
            amount_paid_pkr: number
            payment_status: string
            voucher_token: string | null
          }>
        }
      ).rows?.[0]

      if (!appRow) {
        return {
          success: false as const,
          code: "NOT_FOUND" as const,
          error: "Application not found.",
        }
      }

      const agreedTotalPkr = Math.max(
        0,
        Math.floor(Number(appRow.agreed_total_pkr ?? 0))
      )
      if (agreedTotalPkr <= 0) {
        return {
          success: false as const,
          code: "QUOTE_REQUIRED" as const,
          error:
            "Cannot record payment before saving a positive agreed PKR booking total.",
        }
      }

      const verifiedSumPkr = await queryVerifiedPaidSumPkr(tx, applicationId)
      const nextTotalPaid = verifiedSumPkr + amountPkr

      if (nextTotalPaid > agreedTotalPkr) {
        const remaining = Math.max(0, agreedTotalPkr - verifiedSumPkr)
        return {
          success: false as const,
          code: "OVERPAYMENT_REJECTED" as const,
          error: `Recorded payment (PKR ${amountPkr.toLocaleString()}) exceeds remaining balance due (PKR ${remaining.toLocaleString()}).`,
        }
      }

      const now = new Date()
      const [insertedPayment] = await tx
        .insert(schema.applicationPayments)
        .values({
          applicationId,
          amountPkr,
          paymentMethod,
          bankReference: bankReference || null,
          receiptR2Key: normalizedReceiptKey,
          notes: notes || null,
          recordedById: session.user.id,
          verifiedById: session.user.id,
          verifiedAt: now,
          createdAt: now,
        })
        .returning({ id: schema.applicationPayments.id })

      const nextPaymentStatus = computeDeterministicPaymentStatus({
        amountPaidPkr: nextTotalPaid,
        agreedTotalPkr,
        depositRequiredPkr: Number(appRow.deposit_required_pkr ?? 0),
      })

      let nextVoucherToken = appRow.voucher_token
      if (
        isVoucherEligible(
          appRow.status,
          nextPaymentStatus,
          nextTotalPaid,
          agreedTotalPkr
        ) &&
        !nextVoucherToken
      ) {
        nextVoucherToken = crypto.randomBytes(24).toString("base64url")
      }

      await tx
        .update(schema.applications)
        .set({
          amountPaidPkr: nextTotalPaid,
          paymentStatus:
            nextPaymentStatus as unknown as DrizzlePaymentStatusInsert,
          voucherToken: nextVoucherToken,
          updatedAt: now,
        })
        .where(eq(schema.applications.id, applicationId))

      await recordAuditLog(
        {
          actorId: session.user.id,
          actorRole: session.user.role,
          action: "application.payment.record",
          entityType: "application_payment",
          entityId: insertedPayment.id,
          before: {
            amountPaidPkr: Number(appRow.amount_paid_pkr ?? 0),
            paymentStatus: appRow.payment_status,
          },
          after: {
            applicationId,
            paymentAmountPkr: amountPkr,
            amountPaidPkr: nextTotalPaid,
            paymentStatus: nextPaymentStatus,
            paymentMethod,
            receiptR2Key: normalizedReceiptKey,
          },
        },
        tx
      )

      const portalUnlock = await ensureApplicationDocumentPortalUnlockedTx(
        tx,
        applicationId
      )

      return {
        success: true as const,
        paymentId: insertedPayment.id,
        amountPaidPkr: nextTotalPaid,
        balanceDuePkr: Math.max(0, agreedTotalPkr - nextTotalPaid),
        paymentStatus: nextPaymentStatus,
        voucherToken: isVoucherEligible(
          appRow.status,
          nextPaymentStatus,
          nextTotalPaid,
          agreedTotalPkr
        )
          ? nextVoucherToken
          : null,
        portalUnlock,
      }
    })

    if (!txRes.success) {
      return txRes
    }

    await dispatchPortalUnlockedEmailNonFatal(txRes.portalUnlock)
    revalidateDeskAndApplicationPaths(
      applicationId,
      txRes.portalUnlock.portalPath
    )
    const { portalUnlock: _unusedPortalUnlock, ...paymentResult } = txRes
    void _unusedPortalUnlock
    return paymentResult
  } catch (err: unknown) {
    return {
      success: false as const,
      code: "INTERNAL_ERROR" as const,
      error:
        err instanceof Error
          ? err.message
          : "Failed to record application payment.",
    }
  }
}

/**
 * Verifies an unverified `application_payments` entry under row lock and updates
 * the application's cumulative `amountPaidPkr` and `paymentStatus` (`OD-12`).
 */
export async function verifyApplicationPaymentAction(rawInput: unknown) {
  const session = await requireAdmin()

  const parsed = verifyApplicationPaymentSchema.safeParse(rawInput)
  if (!parsed.success) {
    return {
      success: false as const,
      code: "VALIDATION_ERROR" as const,
      error:
        parsed.error.issues[0]?.message ||
        "Invalid payment verification payload.",
    }
  }

  const { paymentId, applicationId } = parsed.data

  try {
    const txRes = await withTransaction(async (tx) => {
      const lockedAppResult = await tx.execute(
        sql`SELECT id, status::text AS status, agreed_total_pkr, deposit_required_pkr, amount_paid_pkr, payment_status::text AS payment_status, voucher_token FROM applications WHERE id = ${applicationId} FOR UPDATE`
      )
      const appRow = (
        lockedAppResult as unknown as {
          rows?: Array<{
            id: string
            status: ExtendedApplicationStatus
            agreed_total_pkr: number
            deposit_required_pkr: number
            amount_paid_pkr: number
            payment_status: string
            voucher_token: string | null
          }>
        }
      ).rows?.[0]

      if (!appRow) {
        return {
          success: false as const,
          code: "NOT_FOUND" as const,
          error: "Application not found.",
        }
      }

      const [paymentRow] = await tx
        .select()
        .from(schema.applicationPayments)
        .where(
          and(
            eq(schema.applicationPayments.id, paymentId),
            eq(schema.applicationPayments.applicationId, applicationId)
          )
        )
        .limit(1)

      if (!paymentRow) {
        return {
          success: false as const,
          code: "PAYMENT_NOT_FOUND" as const,
          error: "Payment ledger entry was not found for this application.",
        }
      }

      const agreedTotalPkr = Math.max(
        0,
        Math.floor(Number(appRow.agreed_total_pkr ?? 0))
      )
      if (agreedTotalPkr <= 0) {
        return {
          success: false as const,
          code: "QUOTE_REQUIRED" as const,
          error:
            "Save a positive agreed PKR booking total before verifying payments.",
        }
      }

      const now = new Date()
      const existingVerifiedSum = await queryVerifiedPaidSumPkr(
        tx,
        applicationId
      )

      let verifiedSumAfter = existingVerifiedSum
      if (!paymentRow.verifiedAt) {
        const candidateSum = existingVerifiedSum + paymentRow.amountPkr
        if (candidateSum > agreedTotalPkr) {
          const remaining = Math.max(0, agreedTotalPkr - existingVerifiedSum)
          return {
            success: false as const,
            code: "OVERPAYMENT_REJECTED" as const,
            error: `Verifying this payment (PKR ${paymentRow.amountPkr.toLocaleString()}) exceeds remaining balance due (PKR ${remaining.toLocaleString()}).`,
          }
        }

        await tx
          .update(schema.applicationPayments)
          .set({
            verifiedById: session.user.id,
            verifiedAt: now,
          })
          .where(eq(schema.applicationPayments.id, paymentRow.id))

        verifiedSumAfter = candidateSum
      }

      const nextPaymentStatus = computeDeterministicPaymentStatus({
        amountPaidPkr: verifiedSumAfter,
        agreedTotalPkr,
        depositRequiredPkr: Number(appRow.deposit_required_pkr ?? 0),
      })

      let nextVoucherToken = appRow.voucher_token
      if (
        isVoucherEligible(
          appRow.status,
          nextPaymentStatus,
          verifiedSumAfter,
          agreedTotalPkr
        ) &&
        !nextVoucherToken
      ) {
        nextVoucherToken = crypto.randomBytes(24).toString("base64url")
      }

      await tx
        .update(schema.applications)
        .set({
          amountPaidPkr: verifiedSumAfter,
          paymentStatus:
            nextPaymentStatus as unknown as DrizzlePaymentStatusInsert,
          voucherToken: nextVoucherToken,
          updatedAt: now,
        })
        .where(eq(schema.applications.id, applicationId))

      await recordAuditLog(
        {
          actorId: session.user.id,
          actorRole: session.user.role,
          action: "application.payment.verify",
          entityType: "application_payment",
          entityId: paymentRow.id,
          before: {
            verifiedAt: paymentRow.verifiedAt
              ? paymentRow.verifiedAt.toISOString()
              : null,
            amountPaidPkr: Number(appRow.amount_paid_pkr ?? 0),
            paymentStatus: appRow.payment_status,
          },
          after: {
            applicationId,
            verifiedAt: (paymentRow.verifiedAt ?? now).toISOString(),
            amountPaidPkr: verifiedSumAfter,
            paymentStatus: nextPaymentStatus,
          },
        },
        tx
      )

      const portalUnlock = await ensureApplicationDocumentPortalUnlockedTx(
        tx,
        applicationId
      )

      return {
        success: true as const,
        paymentId: paymentRow.id,
        amountPaidPkr: verifiedSumAfter,
        balanceDuePkr: Math.max(0, agreedTotalPkr - verifiedSumAfter),
        paymentStatus: nextPaymentStatus,
        voucherToken: isVoucherEligible(
          appRow.status,
          nextPaymentStatus,
          verifiedSumAfter,
          agreedTotalPkr
        )
          ? nextVoucherToken
          : null,
        portalUnlock,
      }
    })

    if (!txRes.success) {
      return txRes
    }

    await dispatchPortalUnlockedEmailNonFatal(txRes.portalUnlock)
    revalidateDeskAndApplicationPaths(
      applicationId,
      txRes.portalUnlock.portalPath
    )
    const { portalUnlock: _unusedPortalUnlock, ...verifyResult } = txRes
    void _unusedPortalUnlock
    return verifyResult
  } catch (err: unknown) {
    return {
      success: false as const,
      code: "INTERNAL_ERROR" as const,
      error:
        err instanceof Error
          ? err.message
          : "Failed to verify application payment.",
    }
  }
}

/**
 * Strictly gates public capability voucher-token issuance on:
 * `application.status === "approved"` AND `paymentStatus IN ("deposit_paid", "paid_in_full")` (`T-023`, `OD-04`, `OD-12`).
 */
export async function issueApplicationVoucherTokenAction(rawInput: unknown) {
  const session = await requireAdmin()

  const normalizedInput =
    typeof rawInput === "string" ? { applicationId: rawInput } : rawInput
  const parsed = issueVoucherTokenSchema.safeParse(normalizedInput)
  if (!parsed.success) {
    return {
      success: false as const,
      code: "VALIDATION_ERROR" as const,
      error: parsed.error.issues[0]?.message || "Invalid application ID.",
    }
  }

  const { applicationId } = parsed.data

  const txRes = await withTransaction(async (tx) => {
    const lockedAppResult = await tx.execute(
      sql`SELECT id, status::text AS status, agreed_total_pkr, deposit_required_pkr, amount_paid_pkr, payment_status::text AS payment_status, voucher_token FROM applications WHERE id = ${applicationId} FOR UPDATE`
    )
    const appRow = (
      lockedAppResult as unknown as {
        rows?: Array<{
          id: string
          status: ExtendedApplicationStatus
          agreed_total_pkr: number
          deposit_required_pkr: number
          amount_paid_pkr: number
          payment_status: string
          voucher_token: string | null
        }>
      }
    ).rows?.[0]

    if (!appRow) {
      return {
        success: false as const,
        code: "NOT_FOUND" as const,
        error: "Application not found.",
      }
    }

    if (appRow.status !== "approved") {
      return {
        success: false as const,
        code: "VOUCHER_LOCKED_UNAPPROVED" as const,
        error: `Confirmation voucher cannot be issued while application status is "${appRow.status}". Application must be approved first.`,
      }
    }

    const agreedTotalPkr = Math.max(
      0,
      Math.floor(Number(appRow.agreed_total_pkr ?? 0))
    )
    if (agreedTotalPkr <= 0) {
      return {
        success: false as const,
        code: "VOUCHER_LOCKED_UNQUOTED" as const,
        error:
          "Confirmation voucher cannot be issued without a positive agreed PKR booking total.",
      }
    }

    const verifiedLedgerSum = await queryVerifiedPaidSumPkr(tx, applicationId)
    const effectivePaid =
      verifiedLedgerSum > 0
        ? verifiedLedgerSum
        : Math.max(0, Math.floor(Number(appRow.amount_paid_pkr ?? 0)))
    const effectivePaymentStatus =
      verifiedLedgerSum > 0
        ? computeDeterministicPaymentStatus({
            amountPaidPkr: verifiedLedgerSum,
            agreedTotalPkr,
            depositRequiredPkr: Number(appRow.deposit_required_pkr ?? 0),
          })
        : appRow.payment_status

    if (
      !isVoucherEligible(
        appRow.status,
        effectivePaymentStatus,
        effectivePaid,
        agreedTotalPkr
      )
    ) {
      return {
        success: false as const,
        code: "VOUCHER_LOCKED_UNPAID" as const,
        error:
          "Confirmation voucher requires verified payment status 'deposit_paid' or 'paid_in_full'.",
      }
    }

    let voucherToken = appRow.voucher_token
    const shouldSyncAppPayment =
      verifiedLedgerSum > 0 &&
      (verifiedLedgerSum !== Number(appRow.amount_paid_pkr ?? 0) ||
        effectivePaymentStatus !== appRow.payment_status)

    if (!voucherToken || shouldSyncAppPayment) {
      voucherToken = voucherToken || crypto.randomBytes(24).toString("base64url")
      await tx
        .update(schema.applications)
        .set({
          voucherToken,
          amountPaidPkr: effectivePaid,
          paymentStatus:
            effectivePaymentStatus as unknown as DrizzlePaymentStatusInsert,
          updatedAt: new Date(),
        })
        .where(eq(schema.applications.id, applicationId))

      await recordAuditLog(
        {
          actorId: session.user.id,
          actorRole: session.user.role,
          action: "application.voucher_token.issue",
          entityType: "application",
          entityId: applicationId,
          after: {
            paymentStatus: effectivePaymentStatus,
            amountPaidPkr: effectivePaid,
          },
        },
        tx
      )
    }

    const balanceDuePkr = Math.max(0, agreedTotalPkr - effectivePaid)
    const paymentBanner =
      effectivePaymentStatus === "paid_in_full" && balanceDuePkr === 0
        ? ("PAID IN FULL" as const)
        : ("DEPOSIT VERIFIED — BALANCE DUE" as const)

    return {
      success: true as const,
      voucherToken,
      voucherUrl: `/voucher/${encodeURIComponent(voucherToken)}`,
      paymentBanner,
      amountPaidPkr: effectivePaid,
      balanceDuePkr,
    }
  })

  if (txRes.success) {
    revalidateDeskAndApplicationPaths(applicationId)
  }
  return txRes
}

/**
 * Dispatches a direct booking summary email via Resend (`lib/security/mailer.ts`)
 * using `applications.agreedTotalPkr` and status tracker link (`OD-02`, `OD-12`).
 */
export async function sendBookingSummaryEmailAction(rawInput: unknown) {
  const session = await requireAdmin()

  const parsed = sendBookingSummaryEmailSchema.safeParse(rawInput)
  if (!parsed.success) {
    return {
      success: false as const,
      error:
        parsed.error.issues[0]?.message || "Invalid email dispatch request.",
    }
  }

  const [app] = await db
    .select({
      id: schema.applications.id,
      referenceNumber: schema.applications.referenceNumber,
      customerName: schema.applications.customerName,
      customerEmail: schema.applications.customerEmail,
      agreedTotalPkr: schema.applications.agreedTotalPkr,
    })
    .from(schema.applications)
    .where(eq(schema.applications.id, parsed.data.applicationId))
    .limit(1)

  if (!app) {
    return {
      success: false as const,
      code: "NOT_FOUND" as const,
      error: "Application not found.",
    }
  }

  const targetEmail = (
    parsed.data.recipientEmail ||
    app.customerEmail ||
    ""
  ).trim()
  if (!targetEmail) {
    return {
      success: false as const,
      code: "MISSING_EMAIL" as const,
      error: "No pilgrim email address is recorded on this dossier.",
    }
  }

  const agreedTotalPkr = Math.max(
    0,
    Math.floor(Number(app.agreedTotalPkr ?? 0))
  )
  if (agreedTotalPkr <= 0) {
    return {
      success: false as const,
      code: "ZERO_TOTAL_FORBIDDEN" as const,
      error: "Save a positive agreed PKR total before emailing the pilgrim.",
    }
  }

  const baseAppUrl = getCanonicalSiteUrl().origin
  const portalUrl = `${baseAppUrl}/?trackRef=${encodeURIComponent(app.referenceNumber)}#track-status`

  const mailRes = await sendQuotationEmail({
    to: targetEmail,
    customerName: app.customerName,
    referenceNumber: app.referenceNumber,
    grandTotalPkr: agreedTotalPkr,
    portalUrl,
  })

  await recordAuditLog({
    actorId: session.user.id,
    actorRole: session.user.role,
    action: "application.booking_summary.email_sent",
    entityType: "application",
    entityId: app.id,
    after: {
      recipientEmail: targetEmail,
      agreedTotalPkr,
      providerMessageId: mailRes.providerMessageId,
      dryRun: mailRes.dryRun,
    },
  })

  return {
    success: true as const,
    messageId: mailRes.providerMessageId,
    dryRun: mailRes.dryRun,
    recipientEmail: targetEmail,
  }
}

export const sendApplicationQuotationEmailAction = sendBookingSummaryEmailAction

/**
 * Exports PKT-bounded application records directly from `applications` as sanitized CSV (`T-060`, `T-086`, `OD-07`, `OD-12`):
 * - Restricted to `super_admin` (`requireSuperAdmin()`)
 * - Audited via `recordAuditLog()`
 * - Neutralizes CSV formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`, `|`)
 * - Formats timestamps in `Asia/Karachi` PKT
 */
export async function exportApplicationsCsvAction(rawInput?: unknown) {
  const session = await requireSuperAdmin()

  const parsed = exportApplicationsCsvSchema.safeParse(rawInput)
  if (!parsed.success) {
    return {
      success: false as const,
      error: parsed.error.issues[0]?.message || "Invalid CSV export filters.",
    }
  }

  const filters = parsed.data
  const conditions = []

  if (filters?.status) {
    conditions.push(sql`${schema.applications.status}::text = ${filters.status}`)
  }
  if (filters?.fromDate) {
    conditions.push(
      gte(
        schema.applications.createdAt,
        new Date(`${filters.fromDate}T00:00:00+05:00`)
      )
    )
  }
  if (filters?.toDate) {
    conditions.push(
      lte(
        schema.applications.createdAt,
        new Date(`${filters.toDate}T23:59:59.999+05:00`)
      )
    )
  }

  const rows = await db
    .select({
      referenceNumber: schema.applications.referenceNumber,
      customerName: schema.applications.customerName,
      customerPhone: schema.applications.customerPhone,
      customerCity: schema.applications.customerCity,
      source: schema.applications.source,
      status: schema.applications.status,
      ksaArrivalDate: schema.applications.ksaArrivalDate,
      ksaDepartureDate: schema.applications.ksaDepartureDate,
      totalPassportCount: schema.applications.totalPassportCount,
      agreedTotalPkr: schema.applications.agreedTotalPkr,
      calculatedVisaTotalPkr: schema.applications.calculatedVisaTotalPkr,
      amountPaidPkr: schema.applications.amountPaidPkr,
      paymentStatus: schema.applications.paymentStatus,
      createdAt: schema.applications.createdAt,
      utmSource: schema.applications.utmSource,
      utmMedium: schema.applications.utmMedium,
      utmCampaign: schema.applications.utmCampaign,
      utmContent: schema.applications.utmContent,
      utmTerm: schema.applications.utmTerm,
      landingPage: schema.applications.landingPage,
      httpReferrer: schema.applications.httpReferrer,
    })
    .from(schema.applications)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(schema.applications.createdAt))
    .limit(5000)

  const headers = [
    "Reference Number",
    "Customer Name",
    "Customer Phone",
    "City",
    "Intake Source",
    "Status",
    "Travel Dates",
    "Total Pilgrims",
    "Agreed Total (PKR)",
    "Amount Paid (PKR)",
    "Payment Status",
    "Submission Date (PKT)",
    "UTM Source",
    "UTM Medium",
    "UTM Campaign",
    "UTM Content",
    "UTM Term",
    "Landing Page",
    "HTTP Referrer",
  ]

  const csvLines: string[] = [
    headers.map((h) => sanitizeCsvCellInternal(h)).join(","),
  ]

  for (const app of rows) {
    const travelDates =
      app.ksaArrivalDate && app.ksaDepartureDate
        ? `${app.ksaArrivalDate} to ${app.ksaDepartureDate}`
        : "Flexible"
    const grandTotal =
      app.agreedTotalPkr > 0
        ? app.agreedTotalPkr
        : (app.calculatedVisaTotalPkr ?? 0)
    const amountPaid = app.amountPaidPkr ?? 0
    const paymentStatus = app.paymentStatus ?? "unpaid"

    csvLines.push(
      [
        app.referenceNumber,
        app.customerName,
        app.customerPhone,
        app.customerCity,
        app.source,
        app.status,
        travelDates,
        app.totalPassportCount,
        grandTotal,
        amountPaid,
        paymentStatus,
        formatPktTimestamp(app.createdAt),
        app.utmSource ?? "",
        app.utmMedium ?? "",
        app.utmCampaign ?? "",
        app.utmContent ?? "",
        app.utmTerm ?? "",
        app.landingPage ?? "",
        app.httpReferrer ?? "",
      ]
        .map((cell) => sanitizeCsvCellInternal(cell))
        .join(",")
    )
  }

  await recordAuditLog({
    actorId: session.user.id,
    actorRole: session.user.role,
    action: "applications.csv.export",
    entityType: "application_export",
    entityId: "csv",
    after: {
      exportedRowCount: rows.length,
      filters: filters ?? {},
    },
  })

  const pktDateStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())

  return {
    success: true as const,
    rowCount: rows.length,
    filename: `al-ramlah-applications-${pktDateStr}.csv`,
    csvContent: csvLines.join("\n"),
  }
}
