/**
 * Locked Admin Operate copy constants (Spec 0028 / Spec 0032).
 *
 * Centralizes test-locked operational strings so `.tsx` views remain free of
 * inline JSX em/en dashes and multi-dot template chains.
 */

/**
 * Admin StatusBadge/KPI overdue-chip fallback threshold in hours (`2h+`).
 * Distinct from `BRAND_DEFAULT_SLA_HOURS = 24` in `brand.ts` (which is the `agency_settings` DB default).
 */
export const DEFAULT_SLA_OVERDUE_HOURS = 2

export function formatCmdkPassengerSummary(
  bedsAndSeats: number,
  totalPassports: number
): string {
  return `${bedsAndSeats} Beds/Seats (Adults + Children) • ${totalPassports} Total Passports`
}
