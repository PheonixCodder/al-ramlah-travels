/**
 * Locked Admin Operate copy constants (Spec 0028 / Spec 0032).
 *
 * Centralizes test-locked operational strings so `.tsx` views remain free of
 * inline JSX em/en dashes and multi-dot template chains.
 */

export function formatCmdkPassengerSummary(
  bedsAndSeats: number,
  totalPassports: number
): string {
  return `${bedsAndSeats} Beds/Seats (Adults + Children) • ${totalPassports} Total Passports`
}
