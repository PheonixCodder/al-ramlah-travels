import { z } from "zod"

/**
 * Runtime Zod validators & safe fallbacks for structured JSONB columns (`T-079` / `A04-015`).
 * Prevents malformed, legacy `'{}'::jsonb`, or `'null'::jsonb` payloads from throwing `TypeError`
 * at Server Component or PDF rendering boundaries.
 */

export const stringArrayJsonbSchema = z.array(z.string())

export const privateRoomAllocationSchema = z.object({
  double: z.number().int().min(0).default(0),
  triple: z.number().int().min(0).default(0),
  quad: z.number().int().min(0).default(0),
})

export type PrivateRoomAllocation = z.infer<typeof privateRoomAllocationSchema>

export const multiHotelOptionSchema = z.object({
  pkgCode: z.string().default("PKG"),
  label: z.string().default("Package Option"),
  makkahHotelName: z.string().default(""),
  makkahDistance: z.string().default(""),
  makkahShuttle: z.boolean().optional(),
  madinahHotelName: z.string().default(""),
  madinahDistance: z.string().default(""),
  madinahShuttle: z.boolean().optional(),
  sharingPricePkr: z.number().nonnegative().default(0),
  quintPricePkr: z.number().nonnegative().optional(),
  quadPricePkr: z.number().nonnegative().default(0),
  triplePricePkr: z.number().nonnegative().default(0),
  doublePricePkr: z.number().nonnegative().default(0),
  vendorExternalRef: z.string().optional(),
  netSharingPkr: z.number().nonnegative().nullable().optional(),
  netQuintPkr: z.number().nonnegative().nullable().optional(),
  netQuadPkr: z.number().nonnegative().nullable().optional(),
  netTriplePkr: z.number().nonnegative().nullable().optional(),
  netDoublePkr: z.number().nonnegative().nullable().optional(),
})

export type MultiHotelOption = z.infer<typeof multiHotelOptionSchema>

export function parseStringArrayJsonb(raw: unknown): string[] {
  const parsed = stringArrayJsonbSchema.safeParse(raw)
  return parsed.success ? parsed.data : []
}

export function parsePrivateRoomAllocationJsonb(
  raw: unknown
): PrivateRoomAllocation {
  const parsed = privateRoomAllocationSchema.safeParse(raw)
  return parsed.success ? parsed.data : { double: 0, triple: 0, quad: 0 }
}

export function parseMultiHotelOptionsJsonb(raw: unknown): MultiHotelOption[] {
  if (!Array.isArray(raw)) {
    return []
  }
  const valid: MultiHotelOption[] = []
  for (const item of raw) {
    const parsed = multiHotelOptionSchema.safeParse(item)
    if (parsed.success) {
      valid.push(parsed.data)
    }
  }
  return valid
}

export function parseRecordJsonb(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {}
  }
  return raw as Record<string, unknown>
}
