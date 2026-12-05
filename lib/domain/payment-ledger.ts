/**
 * Canonical Direct Booking Financial Ledger & Deposit Policy (`Spec 0035`, `CONST-DOM-08`).
 *
 * Enforces:
 * 1. `DEFAULT_DEPOSIT_RATIO` (`25%`) on fixed-price quotes/bookings (`computeDefaultDepositRequiredPkr`).
 * 2. Strict `computeDeterministicPaymentStatus`: whenever `depositRequiredPkr === 0`, any partial payment
 *    (`0 < netVerifiedPaidPkr < agreedTotalPkr`) resolves to `"partially_paid"` (never `"deposit_paid"`),
 *    closing the `PKR 1` voucher/portal unlock bypass (`AUD-05a`).
 * 3. Immutable `payment` vs `refund` + `voidedAt` ledger aggregation (`summarizeLedgerEntries`) and
 *    explicit `"refund_pending"` / `"refunded"` statuses (`AUD-04`).
 */

export const DEFAULT_DEPOSIT_RATIO = 0.25

export type CanonicalPaymentStatus =
  | "unpaid"
  | "deposit_paid"
  | "partially_paid"
  | "paid_in_full"
  | "refund_pending"
  | "refunded"

export type PaymentEntryType = "payment" | "refund"

export interface PaymentLedgerEntryInput {
  amountPkr: number
  entryType?: PaymentEntryType | string | null
  verifiedAt?: Date | string | null
  voidedAt?: Date | string | null
}

export interface PaymentLedgerSummary {
  verifiedPaymentsPkr: number
  verifiedRefundsPkr: number
  netVerifiedPaidPkr: number
  pendingUnverifiedPkr: number
  voidedEntriesCount: number
}

export function computeDefaultDepositRequiredPkr(agreedTotalPkr: number): number {
  if (!Number.isFinite(agreedTotalPkr) || agreedTotalPkr <= 0) {
    return 0
  }
  return Math.ceil(Math.floor(agreedTotalPkr) * DEFAULT_DEPOSIT_RATIO)
}

export function summarizeLedgerEntries(
  rows: ReadonlyArray<PaymentLedgerEntryInput>
): PaymentLedgerSummary {
  let verifiedPaymentsPkr = 0
  let verifiedRefundsPkr = 0
  let pendingUnverifiedPkr = 0
  let voidedEntriesCount = 0

  for (const row of rows) {
    const amount = Math.max(0, Math.floor(Number(row.amountPkr ?? 0)))
    if (amount <= 0) continue

    if (row.voidedAt !== null && row.voidedAt !== undefined) {
      voidedEntriesCount += 1
      continue
    }

    const isRefund = row.entryType === "refund"
    const isVerified = row.verifiedAt !== null && row.verifiedAt !== undefined

    if (isRefund) {
      if (isVerified) {
        verifiedRefundsPkr += amount
      }
    } else if (isVerified) {
      verifiedPaymentsPkr += amount
    } else {
      pendingUnverifiedPkr += amount
    }
  }

  const netVerifiedPaidPkr = Math.max(0, verifiedPaymentsPkr - verifiedRefundsPkr)

  return {
    verifiedPaymentsPkr,
    verifiedRefundsPkr,
    netVerifiedPaidPkr,
    pendingUnverifiedPkr,
    voidedEntriesCount,
  }
}

export interface ComputeDeterministicPaymentStatusParams {
  agreedTotalPkr: number
  depositRequiredPkr: number
  netVerifiedPaidPkr: number
  verifiedRefundsPkr?: number
  applicationStatus?: string | null
}

export function computeDeterministicPaymentStatus(
  params: ComputeDeterministicPaymentStatusParams
): CanonicalPaymentStatus {
  const total = Math.max(0, Math.floor(Number(params.agreedTotalPkr ?? 0)))
  const deposit = Math.max(0, Math.floor(Number(params.depositRequiredPkr ?? 0)))
  const paid = Math.max(0, Math.floor(Number(params.netVerifiedPaidPkr ?? 0)))
  const refunded = Math.max(
    0,
    Math.floor(Number(params.verifiedRefundsPkr ?? 0))
  )
  const appStatus = params.applicationStatus ?? null

  if (paid <= 0) {
    return refunded > 0 ? "refunded" : "unpaid"
  }

  if (appStatus === "cancelled" || appStatus === "rejected") {
    return "refund_pending"
  }

  if (total <= 0) {
    return "partially_paid"
  }

  if (paid >= total) {
    return "paid_in_full"
  }

  if (deposit > 0 && paid >= deposit) {
    return "deposit_paid"
  }

  return "partially_paid"
}

export function computeOverpaidPkr(params: {
  agreedTotalPkr: number
  netVerifiedPaidPkr: number
  applicationStatus?: string | null
}): number {
  const paid = Math.max(0, Math.floor(Number(params.netVerifiedPaidPkr ?? 0)))
  if (paid <= 0) return 0
  if (
    params.applicationStatus === "cancelled" ||
    params.applicationStatus === "rejected"
  ) {
    return paid
  }
  const total = Math.max(0, Math.floor(Number(params.agreedTotalPkr ?? 0)))
  if (total <= 0) return paid
  return Math.max(0, paid - total)
}

export function isVoucherPaymentUnlocked(params: {
  applicationStatus: string | null | undefined
  agreedTotalPkr: number
  netVerifiedPaidPkr: number
  paymentStatus: string | null | undefined
}): boolean {
  if (params.applicationStatus !== "approved") return false
  if (params.agreedTotalPkr <= 0 || params.netVerifiedPaidPkr <= 0) return false
  return (
    params.paymentStatus === "paid_in_full" ||
    params.paymentStatus === "deposit_paid"
  )
}
