/**
 * Canonical Group Departure & Group Ticket Seat Status Formula (`Spec 0035`, `AUD-28`, `AUD-30b`).
 *
 * Unifies all previously divergent `filling_fast` rules (`<= 5 seats` vs `>= 75%` vs `>= 80%`)
 * into a single deterministic domain helper:
 * - Preserves `"closed"` whenever `preserveClosed === true` or `currentStatus === "closed"`.
 * - `"sold_out"` when `bookedSeats >= totalSeats` or `totalSeats <= 0`.
 * - `"filling_fast"` when `totalSeats - bookedSeats <= 5` OR `bookedSeats / totalSeats >= 0.8`.
 * - `"open"` otherwise.
 */

export type InventorySeatStatus = "open" | "filling_fast" | "sold_out" | "closed"

export const FILLING_FAST_MIN_REMAINING_SEATS = 5
export const FILLING_FAST_OCCUPANCY_RATIO = 0.8

export interface ComputeInventorySeatStatusParams {
  totalSeats: number
  bookedSeats: number
  currentStatus?: string | null
  preserveClosed?: boolean
  forceClosed?: boolean
}

export function computeInventorySeatStatus(
  params: ComputeInventorySeatStatusParams
): InventorySeatStatus {
  if (params.forceClosed) {
    return "closed"
  }
  if (params.preserveClosed && params.currentStatus === "closed") {
    return "closed"
  }

  const total = Math.max(0, Math.floor(Number(params.totalSeats ?? 0)))
  const booked = Math.max(0, Math.floor(Number(params.bookedSeats ?? 0)))
  const remaining = total - booked

  if (total <= 0 || remaining <= 0) {
    return "sold_out"
  }

  if (
    remaining <= FILLING_FAST_MIN_REMAINING_SEATS ||
    booked / total >= FILLING_FAST_OCCUPANCY_RATIO
  ) {
    return "filling_fast"
  }

  return "open"
}
