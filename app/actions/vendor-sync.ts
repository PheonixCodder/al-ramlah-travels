"use server"

import crypto from "node:crypto"
import { revalidatePath } from "next/cache"
import { and, eq, inArray, sql } from "drizzle-orm"
import { z } from "zod"
import { db, withTransaction, type TransactionClient } from "@/db"
import * as schema from "@/db/schema"
import { parseMultiHotelOptionsJsonb } from "@/db/schema/jsonb-parsers"
import { recordAuditLog } from "@/lib/audit-log"
import { requireAdmin, requireSuperAdmin } from "@/lib/auth-guard"
import {
  addDaysToIsoDate,
  buildNeutralPackageBatchCode,
  buildNeutralTicketCode,
  buildNeutralTicketSlug,
  buildNeutralUmrahPackageSlug,
  computeSyncedInventoryStatus,
  computeSyncedTotalSeats,
  computeVendorInfantRetailPricePkr,
  computeVendorRetailPricePkr,
  formatVendorHotelDistanceLabel,
  inferPackageTierFromSpecs,
  ingestVendorSyncPayloadTx,
  normalizeHotelStarRating,
  parseStagedPackagePayload,
  parseStagedTicketPayload,
  resolveVendorDurationDays,
  sanitizeVendorFreeText,
  slugifyVendorSegment,
} from "@/lib/domain/vendor-sync"
import { hydrateStoredVendorPackagePayload } from "@/lib/domain/vendor-sync-compact"
import { notifyIndexNow } from "@/lib/seo/indexnow"
import { revalidatePublicSeoPaths } from "@/lib/seo/revalidate-public"
import {
  invalidateFlightMatrixCache,
  queryAdminFlightHotelOptions,
} from "@/lib/umrah/flight-matrix-engine"
import {
  alRamlahVendorSyncPayloadV2Schema,
  curateAndPublishStagedFlightGroupSchema,
  dismissVendorSyncItemsSchema,
  publishStagedGroupTicketsSchema,
  type AlRamlahVendorSyncHotelOptionV2,
  type AlRamlahVendorSyncPackageV2,
} from "@/lib/validations/vendor-sync"

function revalidateVendorInventorySurface(
  extraSlugs?: ReadonlyArray<string | null | undefined>
): void {
  invalidateFlightMatrixCache()
  try {
    revalidatePath("/")
    revalidatePath("/admin")
    revalidatePath("/admin/studio")
    revalidatePath("/admin/catalog")
    revalidatePath("/admin/desk")
    revalidatePath("/group-tickets")
    revalidatePath("/umrah-packages")
    revalidatePath("/custom-umrah")
  } catch {
    // Safe no-op outside Next.js incremental cache runtime
  }
  revalidatePublicSeoPaths(extraSlugs)
}

function toOptionalPositiveInt(val: number | null | undefined): number | null {
  if (val === null || val === undefined || !Number.isFinite(val) || val <= 0) {
    return null
  }
  return Math.round(val)
}

async function resolveOrCreateAirlineIdTx(
  tx: TransactionClient,
  iataCode: string | null,
  airlineName: string
): Promise<string | null> {
  const cleanIata = (iataCode ?? "").trim().toUpperCase()
  const cleanName = sanitizeVendorFreeText(airlineName)

  if (cleanIata && /^[A-Z0-9]{2,3}$/.test(cleanIata)) {
    const [byCode] = await tx
      .select({ id: schema.airlines.id })
      .from(schema.airlines)
      .where(sql`UPPER(${schema.airlines.iataCode}) = ${cleanIata}`)
      .limit(1)
    if (byCode) return byCode.id
  }

  if (cleanName) {
    const [byName] = await tx
      .select({ id: schema.airlines.id })
      .from(schema.airlines)
      .where(sql`LOWER(${schema.airlines.name}) = LOWER(${cleanName})`)
      .limit(1)
    if (byName) return byName.id
  }

  if (cleanIata && /^[A-Z0-9]{2,3}$/.test(cleanIata) && cleanName) {
    const [inserted] = await tx
      .insert(schema.airlines)
      .values({
        name: cleanName,
        iataCode: cleanIata,
        isDirectAvailable: true,
        isConnectingAvailable: true,
        isActive: true,
        sortOrder: 50,
      })
      .onConflictDoNothing({ target: schema.airlines.iataCode })
      .returning({ id: schema.airlines.id })

    if (inserted) return inserted.id

    const [fallback] = await tx
      .select({ id: schema.airlines.id })
      .from(schema.airlines)
      .where(sql`UPPER(${schema.airlines.iataCode}) = ${cleanIata}`)
      .limit(1)
    return fallback?.id ?? null
  }

  return null
}

async function resolveDepartureCityIdTx(
  tx: TransactionClient,
  gatewayCode: string
): Promise<string | null> {
  const cleanCode = gatewayCode.trim().toUpperCase()
  if (cleanCode) {
    const [exact] = await tx
      .select({ id: schema.departureCities.id })
      .from(schema.departureCities)
      .where(sql`UPPER(${schema.departureCities.airportCode}) = ${cleanCode}`)
      .limit(1)
    if (exact) return exact.id
  }

  const [lhe] = await tx
    .select({ id: schema.departureCities.id })
    .from(schema.departureCities)
    .where(eq(schema.departureCities.airportCode, "LHE"))
    .limit(1)
  if (lhe) return lhe.id

  const [anyCity] = await tx
    .select({ id: schema.departureCities.id })
    .from(schema.departureCities)
    .limit(1)
  return anyCity?.id ?? null
}

async function resolveMatchingHotelIdTx(
  tx: TransactionClient,
  city: "makkah" | "madinah",
  hotelName: string | null | undefined
): Promise<string | null> {
  const clean = (hotelName ?? "").trim()
  if (!clean) return null
  const [matched] = await tx
    .select({ id: schema.hotels.id })
    .from(schema.hotels)
    .where(
      and(
        eq(schema.hotels.city, city),
        sql`LOWER(${schema.hotels.name}) = LOWER(${clean})`
      )
    )
    .limit(1)
  return matched?.id ?? null
}

async function allocateUniquePackageSlugTx(
  tx: TransactionClient,
  baseTitle: string,
  preferredExistingSlug?: string | null
): Promise<string> {
  if (preferredExistingSlug) {
    return preferredExistingSlug
  }
  const baseSlug = slugifyVendorSegment(sanitizeVendorFreeText(baseTitle), 100)
  const [existing] = await tx
    .select({ id: schema.groupPackages.id })
    .from(schema.groupPackages)
    .where(eq(schema.groupPackages.slug, baseSlug))
    .limit(1)

  if (!existing) {
    return baseSlug
  }

  for (let i = 2; i <= 25; i += 1) {
    const candidate = `${baseSlug}-${i}`.slice(0, 120)
    const [hit] = await tx
      .select({ id: schema.groupPackages.id })
      .from(schema.groupPackages)
      .where(eq(schema.groupPackages.slug, candidate))
      .limit(1)
    if (!hit) return candidate
  }

  const shortSuffix = crypto.randomBytes(2).toString("hex")
  return `${baseSlug.slice(0, 114)}-${shortSuffix}`
}

async function allocateUniqueBatchCodeTx(
  tx: TransactionClient,
  supplierId: string,
  vendorExternalRef: string
): Promise<string> {
  const base = buildNeutralPackageBatchCode(supplierId, vendorExternalRef)
  const [exact] = await tx
    .select({ id: schema.groupDepartures.id })
    .from(schema.groupDepartures)
    .where(eq(schema.groupDepartures.batchCode, base))
    .limit(1)

  if (!exact) return base

  for (let i = 2; i <= 20; i += 1) {
    const candidate = `${base}-${String(i).padStart(2, "0")}`.slice(0, 32)
    const [hit] = await tx
      .select({ id: schema.groupDepartures.id })
      .from(schema.groupDepartures)
      .where(eq(schema.groupDepartures.batchCode, candidate))
      .limit(1)
    if (!hit) return candidate
  }

  return `${base.slice(0, 26)}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`
}

async function allocateUniqueTicketSlugAndCodeTx(
  tx: TransactionClient,
  supplierId: string,
  ticketInput: {
    vendorExternalRef: string
    originCode: string
    destinationCode: string
    outboundFlightNumber: string
    outboundDate: string
  }
): Promise<{ slug: string; ticketCode: string }> {
  let ticketCode = buildNeutralTicketCode(
    supplierId,
    ticketInput.vendorExternalRef
  )
  const [existingCode] = await tx
    .select({ id: schema.groupTickets.id })
    .from(schema.groupTickets)
    .where(eq(schema.groupTickets.ticketCode, ticketCode))
    .limit(1)
  if (existingCode) {
    ticketCode = `ART-TK-${crypto.randomBytes(4).toString("hex").toUpperCase()}`
  }

  const baseSlug = buildNeutralTicketSlug(supplierId, ticketInput)
  let slug = baseSlug
  const [existingSlug] = await tx
    .select({ id: schema.groupTickets.id })
    .from(schema.groupTickets)
    .where(eq(schema.groupTickets.slug, slug))
    .limit(1)
  if (existingSlug) {
    slug = `${baseSlug.slice(0, 114)}-${crypto.randomBytes(2).toString("hex")}`
  }

  return { slug, ticketCode }
}

function lowestPositiveEntryPrice(pkg: AlRamlahVendorSyncPackageV2): number {
  const candidates = [
    pkg.trueNetPkr.sharing,
    pkg.trueNetPkr.quint,
    pkg.trueNetPkr.quad,
    pkg.trueNetPkr.triple,
    pkg.trueNetPkr.double,
  ].filter((n): n is number => typeof n === "number" && n > 0)
  return candidates.length > 0
    ? Math.min(...candidates)
    : Number.MAX_SAFE_INTEGER
}

function expandHotelOptionToPackageV2(
  basePkg: AlRamlahVendorSyncPackageV2,
  opt: AlRamlahVendorSyncHotelOptionV2
): AlRamlahVendorSyncPackageV2 {
  const matchesBaseNights =
    basePkg.durationDays > 0 &&
    opt.makkahNights === basePkg.makkahNights &&
    opt.madinahNights === basePkg.madinahNights

  const durationDays = matchesBaseNights
    ? basePkg.durationDays
    : Math.max(1, Math.min(90, opt.makkahNights + opt.madinahNights + 1))

  return {
    ...basePkg,
    vendorExternalRef: opt.optionRef,
    title: opt.title,
    durationDays,
    makkahNights: opt.makkahNights,
    madinahNights: opt.madinahNights,
    makkahHotel: opt.makkahHotel,
    madinahHotel: opt.madinahHotel,
    trueNetPkr: opt.trueNetPkr,
    hotelOptions: undefined,
  }
}

const syncItemUuidSchema = z.string().uuid("Invalid vendor sync item ID.")

/**
 * Fetches all `hotelOptions` (up to 512+ combinations) for a single Flight-Matrix `vendor_sync_items`
 * row on demand (`super_admin` only), keeping RSC payloads on `/admin/studio` lightweight.
 */
export async function getFlightGroupHotelOptionsAction(syncItemId: string) {
  await requireSuperAdmin()

  const parsedId = syncItemUuidSchema.safeParse(syncItemId)
  if (!parsedId.success) {
    return {
      success: false as const,
      error: "Invalid vendor sync item ID.",
    }
  }

  try {
    const row = await db.query.vendorSyncItems.findFirst({
      where: and(
        eq(schema.vendorSyncItems.id, parsedId.data),
        eq(schema.vendorSyncItems.itemKind, "umrah_package")
      ),
    })

    if (!row) {
      return {
        success: false as const,
        error: "Flight group sync item not found.",
      }
    }

    const hydrated =
      hydrateStoredVendorPackagePayload(row.payloadJson) ?? row.payloadJson
    const pkg = parseStagedPackagePayload(hydrated)
    if (!pkg) {
      return {
        success: false as const,
        error: "Sync item contains an invalid package payload.",
      }
    }

    if (pkg.hotelOptions && pkg.hotelOptions.length > 0) {
      return {
        success: true as const,
        hotelOptions: pkg.hotelOptions,
      }
    }

    const synthesizedSingleOption: AlRamlahVendorSyncHotelOptionV2 = {
      optionRef: pkg.vendorExternalRef,
      title: pkg.title,
      makkahNights: pkg.makkahNights,
      madinahNights: pkg.madinahNights,
      makkahHotel: pkg.makkahHotel,
      madinahHotel: pkg.madinahHotel,
      trueNetPkr: pkg.trueNetPkr,
    }

    return {
      success: true as const,
      hotelOptions: [synthesizedSingleOption],
    }
  } catch (err: unknown) {
    return {
      success: false as const,
      error:
        err instanceof Error
          ? err.message
          : "Failed to load flight group hotel options.",
    }
  }
}

/**
 * Returns all hotel combinations on an active Umrah package for Admin Studio inspection (`admin` / `super_admin`).
 * Redacts all `net*` and `profit*` fields for non-`super_admin` staff (`CONST-SEC-04`).
 */
export async function getAdminFlightOptionsAction(packageId: string) {
  const session = await requireAdmin()

  const parsedId = syncItemUuidSchema.safeParse(packageId)
  if (!parsedId.success) {
    return {
      success: false as const,
      error: "Invalid group package ID.",
    }
  }

  const includeWholesale = session.user.role === "super_admin"
  const data = await queryAdminFlightHotelOptions(
    parsedId.data,
    includeWholesale
  )
  if (!data) {
    return {
      success: false as const,
      error: "Active Umrah flight package not found.",
    }
  }

  return {
    success: true as const,
    includeWholesale,
    flight: data.flight,
    options: data.options,
  }
}

/**
 * Imports a raw JSON string or object containing `al-ramlah-vendor-sync/v2` into `vendor_sync_items`
 * and auto-publishes/updates inventory (`super_admin` only).
 */
export async function importVendorSyncPayloadAction(rawJsonOrObject: unknown) {
  const session = await requireSuperAdmin()

  let candidate: unknown = rawJsonOrObject
  if (typeof rawJsonOrObject === "string") {
    try {
      candidate = JSON.parse(rawJsonOrObject) as unknown
    } catch {
      return {
        success: false as const,
        error: "Invalid JSON syntax in vendor sync payload.",
      }
    }
  }

  // Convenience unwrap if SAER HTTP wrapper `{ exportedAtPkt, payload: ... }` was pasted manually
  if (
    candidate &&
    typeof candidate === "object" &&
    "payload" in candidate &&
    !("schemaVersion" in candidate)
  ) {
    candidate = (candidate as { payload: unknown }).payload
  }

  const parsed = alRamlahVendorSyncPayloadV2Schema.safeParse(candidate)
  if (!parsed.success) {
    return {
      success: false as const,
      error:
        parsed.error.issues[0]?.message ||
        "Payload does not match al-ramlah-vendor-sync/v2 schema.",
    }
  }

  try {
    const summary = await withTransaction(async (tx) => {
      const res = await ingestVendorSyncPayloadTx(tx, parsed.data)

      await recordAuditLog(
        {
          actorId: session.user.id,
          actorRole: session.user.role,
          action: "vendor_sync.manual_import",
          entityType: "vendor_sync",
          entityId: res.supplierId,
          after: { ...res },
        },
        tx
      )

      return res
    })

    revalidateVendorInventorySurface()
    const indexNowPaths: string[] = []
    if (summary.autoPublishedPackages > 0 || summary.autoUpdatedPackages > 0) {
      indexNowPaths.push("/umrah-packages")
    }
    if (summary.autoPublishedTickets > 0 || summary.autoUpdatedTickets > 0) {
      indexNowPaths.push("/group-tickets")
    }
    if (indexNowPaths.length > 0) {
      void notifyIndexNow(indexNowPaths).catch(() => undefined)
    }
    return { success: true as const, summary }
  } catch (err: unknown) {
    return {
      success: false as const,
      error:
        err instanceof Error ? err.message : "Failed to ingest vendor payload.",
    }
  }
}

const updateSupplierMarkupSchema = z.object({
  supplierId: z.string().uuid("Invalid supplier ID."),
  umrahMarkupMode: z.enum(["fixed_pkr", "percent"]),
  umrahMarkupValue: z.number().int().min(0).max(50_000_000),
  ticketMarkupMode: z.enum(["fixed_pkr", "percent"]),
  ticketMarkupValue: z.number().int().min(0).max(50_000_000),
  upskyCommissionDeductionPkr: z
    .number()
    .int()
    .min(0)
    .max(50_000_000)
    .optional(),
  overwriteCustomMarkups: z.boolean().optional().default(false),
})

/**
 * Updates supplier Umrah & Ticket markup rules and bulk-recalculates retail PKR across
 * all linked `group_packages` and `group_tickets` (`super_admin` only), preserving `0` ("On Request").
 */
export async function updateSupplierMarkupAndRecalculateAction(
  rawInput: unknown
) {
  const session = await requireSuperAdmin()

  const parsed = updateSupplierMarkupSchema.safeParse(rawInput)
  if (!parsed.success) {
    return {
      success: false as const,
      error:
        parsed.error.issues[0]?.message ?? "Invalid supplier markup settings.",
    }
  }

  const input = parsed.data
  const now = new Date()

  try {
    const result = await withTransaction(async (tx) => {
      const [existingSupplier] = await tx
        .select()
        .from(schema.suppliers)
        .where(eq(schema.suppliers.id, input.supplierId))
        .limit(1)

      if (!existingSupplier) {
        throw new Error("Supplier record not found.")
      }

      await tx
        .update(schema.suppliers)
        .set({
          umrahMarkupMode: input.umrahMarkupMode,
          umrahMarkupValue: input.umrahMarkupValue,
          ticketMarkupMode: input.ticketMarkupMode,
          ticketMarkupValue: input.ticketMarkupValue,
          ...(input.upskyCommissionDeductionPkr !== undefined
            ? {
                upskyCommissionDeductionPkr: input.upskyCommissionDeductionPkr,
              }
            : {}),
          updatedAt: now,
        })
        .where(eq(schema.suppliers.id, input.supplierId))

      const [supplierPackages, supplierTickets] = await Promise.all([
        tx
          .select()
          .from(schema.groupPackages)
          .where(eq(schema.groupPackages.supplierId, input.supplierId)),
        tx
          .select()
          .from(schema.groupTickets)
          .where(eq(schema.groupTickets.supplierId, input.supplierId)),
      ])

      const pkgUpdates: Array<{
        id: string
        sharingPricePkr: number
        quintPricePkr: number
        quadPricePkr: number
        triplePricePkr: number
        doublePricePkr: number
        childWithoutBedPricePkr: number
        infantPricePkr: number
        multiHotelOptions: (typeof schema.groupPackages.$inferSelect)["multiHotelOptions"]
      }> = []
      let skippedCustomPackagesCount = 0

      for (const pkg of supplierPackages) {
        if (pkg.hasCustomMarkup === true && !input.overwriteCustomMarkups) {
          skippedCustomPackagesCount += 1
          continue
        }

        const hasAnyNet =
          (pkg.netSharingPkr ?? 0) > 0 ||
          (pkg.netQuintPkr ?? 0) > 0 ||
          (pkg.netQuadPkr ?? 0) > 0 ||
          (pkg.netTriplePkr ?? 0) > 0 ||
          (pkg.netDoublePkr ?? 0) > 0

        const parsedMulti = parseMultiHotelOptionsJsonb(pkg.multiHotelOptions)
        const updatedMulti = parsedMulti.map((opt) => ({
          ...opt,
          sharingPricePkr:
            opt.netSharingPkr !== undefined && opt.netSharingPkr !== null
              ? computeVendorRetailPricePkr(
                  opt.netSharingPkr,
                  input.umrahMarkupMode,
                  input.umrahMarkupValue
                )
              : opt.sharingPricePkr,
          quintPricePkr:
            opt.netQuintPkr !== undefined && opt.netQuintPkr !== null
              ? computeVendorRetailPricePkr(
                  opt.netQuintPkr,
                  input.umrahMarkupMode,
                  input.umrahMarkupValue
                )
              : (opt.quintPricePkr ?? 0),
          quadPricePkr:
            opt.netQuadPkr !== undefined && opt.netQuadPkr !== null
              ? computeVendorRetailPricePkr(
                  opt.netQuadPkr,
                  input.umrahMarkupMode,
                  input.umrahMarkupValue
                )
              : opt.quadPricePkr,
          triplePricePkr:
            opt.netTriplePkr !== undefined && opt.netTriplePkr !== null
              ? computeVendorRetailPricePkr(
                  opt.netTriplePkr,
                  input.umrahMarkupMode,
                  input.umrahMarkupValue
                )
              : opt.triplePricePkr,
          doublePricePkr:
            opt.netDoublePkr !== undefined && opt.netDoublePkr !== null
              ? computeVendorRetailPricePkr(
                  opt.netDoublePkr,
                  input.umrahMarkupMode,
                  input.umrahMarkupValue
                )
              : opt.doublePricePkr,
        }))

        pkgUpdates.push({
          id: pkg.id,
          sharingPricePkr: hasAnyNet
            ? computeVendorRetailPricePkr(
                pkg.netSharingPkr,
                input.umrahMarkupMode,
                input.umrahMarkupValue
              )
            : pkg.sharingPricePkr,
          quintPricePkr: hasAnyNet
            ? computeVendorRetailPricePkr(
                pkg.netQuintPkr,
                input.umrahMarkupMode,
                input.umrahMarkupValue
              )
            : pkg.quintPricePkr,
          quadPricePkr: hasAnyNet
            ? computeVendorRetailPricePkr(
                pkg.netQuadPkr,
                input.umrahMarkupMode,
                input.umrahMarkupValue
              )
            : pkg.quadPricePkr,
          triplePricePkr: hasAnyNet
            ? computeVendorRetailPricePkr(
                pkg.netTriplePkr,
                input.umrahMarkupMode,
                input.umrahMarkupValue
              )
            : pkg.triplePricePkr,
          doublePricePkr: hasAnyNet
            ? computeVendorRetailPricePkr(
                pkg.netDoublePkr,
                input.umrahMarkupMode,
                input.umrahMarkupValue
              )
            : pkg.doublePricePkr,
          childWithoutBedPricePkr: hasAnyNet
            ? computeVendorRetailPricePkr(
                pkg.netChildWithoutBedPkr,
                input.umrahMarkupMode,
                input.umrahMarkupValue
              )
            : pkg.childWithoutBedPricePkr,
          infantPricePkr:
            (pkg.netInfantPkr ?? 0) > 0
              ? computeVendorInfantRetailPricePkr(
                  pkg.netInfantPkr,
                  input.umrahMarkupMode,
                  input.umrahMarkupValue
                )
              : pkg.infantPricePkr,
          multiHotelOptions: updatedMulti,
        })
      }

      if (pkgUpdates.length > 0) {
        const nowIso = now.toISOString()
        const chunkSize = 150
        for (let i = 0; i < pkgUpdates.length; i += chunkSize) {
          const chunk = pkgUpdates.slice(i, i + chunkSize)
          const valuesSql = sql.join(
            chunk.map(
              (u) => sql`(
                ${u.id}::uuid,
                ${u.sharingPricePkr}::bigint,
                ${u.quintPricePkr}::bigint,
                ${u.quadPricePkr}::bigint,
                ${u.triplePricePkr}::bigint,
                ${u.doublePricePkr}::bigint,
                ${u.childWithoutBedPricePkr}::bigint,
                ${u.infantPricePkr}::bigint,
                ${input.umrahMarkupMode}::markup_mode,
                ${input.umrahMarkupValue}::integer,
                ${JSON.stringify(u.multiHotelOptions)}::jsonb
              )`
            ),
            sql`, `
          )
          await tx.execute(sql`
            UPDATE group_packages AS gp
            SET
              sharing_price_pkr = v.sharing_price_pkr,
              quint_price_pkr = v.quint_price_pkr,
              quad_price_pkr = v.quad_price_pkr,
              triple_price_pkr = v.triple_price_pkr,
              double_price_pkr = v.double_price_pkr,
              child_without_bed_price_pkr = v.child_without_bed_price_pkr,
              infant_price_pkr = v.infant_price_pkr,
              markup_mode = v.markup_mode,
              markup_value = v.markup_value,
              has_custom_markup = false,
              multi_hotel_options = v.multi_hotel_options,
              updated_at = ${nowIso}::timestamptz
            FROM (VALUES ${valuesSql}) AS v(
              id, sharing_price_pkr, quint_price_pkr, quad_price_pkr,
              triple_price_pkr, double_price_pkr, child_without_bed_price_pkr,
              infant_price_pkr, markup_mode, markup_value, multi_hotel_options
            )
            WHERE gp.id = v.id
          `)
        }
      }

      const ticketUpdates: Array<{
        id: string
        adultPricePkr: number
        childPricePkr: number
        infantPricePkr: number
      }> = []
      let skippedCustomTicketsCount = 0

      for (const t of supplierTickets) {
        if (t.hasCustomMarkup === true && !input.overwriteCustomMarkups) {
          skippedCustomTicketsCount += 1
          continue
        }
        if ((t.netAdultPkr ?? 0) <= 0) {
          continue
        }
        ticketUpdates.push({
          id: t.id,
          adultPricePkr: Math.max(
            1,
            computeVendorRetailPricePkr(
              t.netAdultPkr,
              input.ticketMarkupMode,
              input.ticketMarkupValue
            )
          ),
          childPricePkr: computeVendorRetailPricePkr(
            t.netChildPkr,
            input.ticketMarkupMode,
            input.ticketMarkupValue
          ),
          infantPricePkr:
            (t.netInfantPkr ?? 0) > 0
              ? computeVendorInfantRetailPricePkr(
                  t.netInfantPkr,
                  input.ticketMarkupMode,
                  input.ticketMarkupValue
                )
              : t.infantPricePkr,
        })
      }

      if (ticketUpdates.length > 0) {
        const nowIso = now.toISOString()
        const chunkSize = 150
        for (let i = 0; i < ticketUpdates.length; i += chunkSize) {
          const chunk = ticketUpdates.slice(i, i + chunkSize)
          const valuesSql = sql.join(
            chunk.map(
              (t) => sql`(
                ${t.id}::uuid,
                ${t.adultPricePkr}::bigint,
                ${t.childPricePkr}::bigint,
                ${t.infantPricePkr}::bigint,
                ${input.ticketMarkupMode}::markup_mode,
                ${input.ticketMarkupValue}::integer
              )`
            ),
            sql`, `
          )
          await tx.execute(sql`
            UPDATE group_tickets AS gt
            SET
              adult_price_pkr = v.adult_price_pkr,
              child_price_pkr = v.child_price_pkr,
              infant_price_pkr = v.infant_price_pkr,
              markup_mode = v.markup_mode,
              markup_value = v.markup_value,
              has_custom_markup = false,
              updated_at = ${nowIso}::timestamptz
            FROM (VALUES ${valuesSql}) AS v(
              id, adult_price_pkr, child_price_pkr, infant_price_pkr, markup_mode, markup_value
            )
            WHERE gt.id = v.id
          `)
        }
      }

      await recordAuditLog(
        {
          actorId: session.user.id,
          actorRole: session.user.role,
          action: "vendor_sync.update_markup_and_recalculate",
          entityType: "supplier",
          entityId: input.supplierId,
          before: {
            umrahMarkupMode: existingSupplier.umrahMarkupMode,
            umrahMarkupValue: existingSupplier.umrahMarkupValue,
            ticketMarkupMode: existingSupplier.ticketMarkupMode,
            ticketMarkupValue: existingSupplier.ticketMarkupValue,
          },
          after: {
            umrahMarkupMode: input.umrahMarkupMode,
            umrahMarkupValue: input.umrahMarkupValue,
            ticketMarkupMode: input.ticketMarkupMode,
            ticketMarkupValue: input.ticketMarkupValue,
            overwriteCustomMarkups: input.overwriteCustomMarkups,
            updatedPackagesCount: pkgUpdates.length,
            updatedTicketsCount: ticketUpdates.length,
            skippedCustomPackagesCount,
            skippedCustomTicketsCount,
          },
        },
        tx
      )

      return {
        supplierId: input.supplierId,
        updatedPackagesCount: pkgUpdates.length,
        updatedTicketsCount: ticketUpdates.length,
        skippedCustomPackagesCount,
        skippedCustomTicketsCount,
      }
    })

    revalidateVendorInventorySurface()
    return { success: true as const, ...result }
  } catch (err: unknown) {
    return {
      success: false as const,
      error:
        err instanceof Error
          ? err.message
          : "Failed to update supplier markup rules.",
    }
  }
}

const toggleInventoryActiveSchema = z.object({
  itemType: z.enum(["umrah_package", "group_ticket"]),
  id: z.string().uuid("Invalid inventory item ID."),
  isActive: z.boolean(),
})

/**
 * Toggles `isActive` on a published `group_packages` or `group_tickets` record and syncs
 * linked `vendor_sync_items.status` (`published` vs `dismissed`) (`admin` / `super_admin`).
 */
export async function toggleInventoryActiveAction(rawInput: unknown) {
  const session = await requireAdmin()

  const parsed = toggleInventoryActiveSchema.safeParse(rawInput)
  if (!parsed.success) {
    return {
      success: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid toggle request.",
    }
  }

  const { itemType, id, isActive } = parsed.data
  const now = new Date()
  const nextSyncStatus = isActive ? "published" : "dismissed"

  try {
    const out = await withTransaction(async (tx) => {
      let targetSlug: string | null = null

      if (itemType === "umrah_package") {
        const [updated] = await tx
          .update(schema.groupPackages)
          .set({ isActive, updatedAt: now })
          .where(eq(schema.groupPackages.id, id))
          .returning({
            id: schema.groupPackages.id,
            slug: schema.groupPackages.slug,
          })

        if (!updated) {
          throw new Error("Umrah package not found.")
        }
        targetSlug = updated.slug

        await tx
          .update(schema.vendorSyncItems)
          .set({ status: nextSyncStatus, updatedAt: now })
          .where(eq(schema.vendorSyncItems.publishedPackageId, id))
      } else {
        const [updated] = await tx
          .update(schema.groupTickets)
          .set({ isActive, updatedAt: now })
          .where(eq(schema.groupTickets.id, id))
          .returning({
            id: schema.groupTickets.id,
            slug: schema.groupTickets.slug,
          })

        if (!updated) {
          throw new Error("Group ticket not found.")
        }
        targetSlug = updated.slug

        await tx
          .update(schema.vendorSyncItems)
          .set({ status: nextSyncStatus, updatedAt: now })
          .where(eq(schema.vendorSyncItems.publishedTicketId, id))
      }

      await recordAuditLog(
        {
          actorId: session.user.id,
          actorRole: session.user.role,
          action: "vendor_sync.toggle_inventory_active",
          entityType: itemType,
          entityId: id,
          after: { isActive, syncStatus: nextSyncStatus },
        },
        tx
      )

      return { targetSlug }
    })

    revalidateVendorInventorySurface(
      itemType === "umrah_package" && out.targetSlug
        ? [out.targetSlug]
        : ["/group-tickets"]
    )
    if (isActive) {
      void notifyIndexNow(
        itemType === "umrah_package" && out.targetSlug
          ? ["/umrah-packages", `/umrah-packages/${out.targetSlug}`]
          : ["/group-tickets"]
      ).catch(() => undefined)
    }

    return { success: true as const, itemType, id, isActive }
  } catch (err: unknown) {
    return {
      success: false as const,
      error:
        err instanceof Error
          ? err.message
          : "Failed to toggle inventory visibility.",
    }
  }
}

/**
 * Curates 1..N staged `umrah_package` items (either legacy multi-row selections or Flight-Matrix
 * `hotelOptions[]` filtered via `selectedOptionRefs` + `primaryOptionRef`) into a live `group_packages`
 * record (and `group_departures` batch when flight dates exist) with retail PKR computed server-side.
 */
export async function curateAndPublishStagedFlightGroupAction(
  rawInput: unknown
) {
  const session = await requireSuperAdmin()
  const parsed = curateAndPublishStagedFlightGroupSchema.safeParse(rawInput)
  if (!parsed.success) {
    return {
      success: false as const,
      error: parsed.error.issues[0]?.message || "Invalid curation parameters.",
    }
  }

  const input = parsed.data
  const uniqueIds = Array.from(new Set(input.syncItemIds))
  const selectedOptionRefsSet =
    input.selectedOptionRefs && input.selectedOptionRefs.length > 0
      ? new Set(input.selectedOptionRefs)
      : null

  try {
    const result = await withTransaction(async (tx) => {
      const items = await tx.query.vendorSyncItems.findMany({
        where: and(
          inArray(schema.vendorSyncItems.id, uniqueIds),
          eq(schema.vendorSyncItems.itemKind, "umrah_package")
        ),
        with: {
          supplier: true,
        },
      })

      if (items.length === 0) {
        throw new Error("No matching staged Umrah packages found.")
      }

      interface ExpandedCandidateEntry {
        row: (typeof items)[number]
        pkg: AlRamlahVendorSyncPackageV2
        isFromMatrix: boolean
      }

      const decodedEntries: ExpandedCandidateEntry[] = []

      for (const row of items) {
        const hydrated =
          hydrateStoredVendorPackagePayload(row.payloadJson) ?? row.payloadJson
        const pkg = parseStagedPackagePayload(hydrated)
        if (!pkg) continue

        if (pkg.hotelOptions && pkg.hotelOptions.length > 0) {
          let chosenOptions: AlRamlahVendorSyncHotelOptionV2[]
          if (selectedOptionRefsSet) {
            chosenOptions = pkg.hotelOptions.filter((opt) =>
              selectedOptionRefsSet.has(opt.optionRef)
            )
            if (
              chosenOptions.length === 0 &&
              selectedOptionRefsSet.has(pkg.vendorExternalRef)
            ) {
              decodedEntries.push({ row, pkg, isFromMatrix: true })
              continue
            }
          } else {
            chosenOptions =
              pkg.hotelOptions.length > 50
                ? pkg.hotelOptions.slice(0, 10)
                : pkg.hotelOptions
          }

          for (const opt of chosenOptions) {
            decodedEntries.push({
              row,
              pkg: expandHotelOptionToPackageV2(pkg, opt),
              isFromMatrix: true,
            })
          }
        } else {
          if (
            selectedOptionRefsSet &&
            !selectedOptionRefsSet.has(pkg.vendorExternalRef)
          ) {
            continue
          }
          decodedEntries.push({ row, pkg, isFromMatrix: false })
        }
      }

      if (decodedEntries.length === 0) {
        throw new Error(
          selectedOptionRefsSet
            ? "None of the selected hotel options matched this flight group."
            : "Selected sync items contain invalid package payloads."
        )
      }

      if (decodedEntries.length > 50) {
        throw new Error(
          "Cannot bundle more than 50 hotel options in one group package."
        )
      }

      const sortedItems = [...decodedEntries].sort((a, b) => {
        const aIsPrimary = input.primaryOptionRef
          ? a.pkg.vendorExternalRef === input.primaryOptionRef
          : Boolean(
              input.primarySyncItemId && a.row.id === input.primarySyncItemId
            )
        const bIsPrimary = input.primaryOptionRef
          ? b.pkg.vendorExternalRef === input.primaryOptionRef
          : Boolean(
              input.primarySyncItemId && b.row.id === input.primarySyncItemId
            )

        if (aIsPrimary !== bIsPrimary) {
          return aIsPrimary ? -1 : 1
        }
        return lowestPositiveEntryPrice(a.pkg) - lowestPositiveEntryPrice(b.pkg)
      })

      const primaryEntry = sortedItems[0]!
      const primaryRow = primaryEntry.row
      const primaryPkg = primaryEntry.pkg
      const supplier = primaryRow.supplier

      const markupMode = input.markupMode ?? supplier.umrahMarkupMode
      const markupValue = input.markupValue ?? supplier.umrahMarkupValue

      const sharingNet = toOptionalPositiveInt(primaryPkg.trueNetPkr.sharing)
      const quintNet = toOptionalPositiveInt(primaryPkg.trueNetPkr.quint)
      const quadNet = toOptionalPositiveInt(primaryPkg.trueNetPkr.quad)
      const tripleNet = toOptionalPositiveInt(primaryPkg.trueNetPkr.triple)
      const doubleNet = toOptionalPositiveInt(primaryPkg.trueNetPkr.double)
      const childWithoutBedNet = toOptionalPositiveInt(
        primaryPkg.trueNetPkr.childWithoutBed
      )
      const infantNet = toOptionalPositiveInt(primaryPkg.trueNetPkr.infant)

      const sharingRetail = computeVendorRetailPricePkr(
        sharingNet,
        markupMode,
        markupValue
      )
      const quintRetail = computeVendorRetailPricePkr(
        quintNet,
        markupMode,
        markupValue
      )
      const quadRetail = computeVendorRetailPricePkr(
        quadNet,
        markupMode,
        markupValue
      )
      const tripleRetail = computeVendorRetailPricePkr(
        tripleNet,
        markupMode,
        markupValue
      )
      const doubleRetail = computeVendorRetailPricePkr(
        doubleNet,
        markupMode,
        markupValue
      )
      const childWithoutBedRetail = computeVendorRetailPricePkr(
        childWithoutBedNet,
        markupMode,
        markupValue
      )
      const infantRetail = computeVendorInfantRetailPricePkr(
        infantNet,
        markupMode,
        markupValue
      )

      const airlineId = await resolveOrCreateAirlineIdTx(
        tx,
        primaryPkg.airlineIataCode,
        primaryPkg.airlineName
      )
      const makkahHotelId = await resolveMatchingHotelIdTx(
        tx,
        "makkah",
        primaryPkg.makkahHotel.name
      )
      const madinahHotelId = await resolveMatchingHotelIdTx(
        tx,
        "madinah",
        primaryPkg.madinahHotel?.name
      )

      const multiHotelOptions = sortedItems.slice(1).map((entry, idx) => {
        const optPkg = entry.pkg
        const optSharingNet = toOptionalPositiveInt(optPkg.trueNetPkr.sharing)
        const optQuintNet = toOptionalPositiveInt(optPkg.trueNetPkr.quint)
        const optQuadNet = toOptionalPositiveInt(optPkg.trueNetPkr.quad)
        const optTripleNet = toOptionalPositiveInt(optPkg.trueNetPkr.triple)
        const optDoubleNet = toOptionalPositiveInt(optPkg.trueNetPkr.double)

        const madinahName =
          optPkg.madinahHotel?.name ||
          primaryPkg.madinahHotel?.name ||
          "Madinah Hotel"
        const madinahDist = optPkg.madinahHotel
          ? formatVendorHotelDistanceLabel(
              optPkg.madinahHotel.distanceMeters,
              optPkg.madinahHotel.isShuttle,
              optPkg.madinahHotel.road
            )
          : primaryPkg.madinahHotel
            ? formatVendorHotelDistanceLabel(
                primaryPkg.madinahHotel.distanceMeters,
                primaryPkg.madinahHotel.isShuttle,
                primaryPkg.madinahHotel.road
              )
            : "Markazia"

        return {
          pkgCode: `ART-OPT-${idx + 2}`,
          label: `${optPkg.makkahHotel.name} / ${madinahName}`,
          makkahHotelName: optPkg.makkahHotel.name,
          makkahDistance: formatVendorHotelDistanceLabel(
            optPkg.makkahHotel.distanceMeters,
            optPkg.makkahHotel.isShuttle,
            optPkg.makkahHotel.road
          ),
          makkahShuttle: optPkg.makkahHotel.isShuttle,
          madinahHotelName: madinahName,
          madinahDistance: madinahDist,
          madinahShuttle: optPkg.madinahHotel?.isShuttle ?? false,
          sharingPricePkr: computeVendorRetailPricePkr(
            optSharingNet,
            markupMode,
            markupValue
          ),
          quintPricePkr: computeVendorRetailPricePkr(
            optQuintNet,
            markupMode,
            markupValue
          ),
          quadPricePkr: computeVendorRetailPricePkr(
            optQuadNet,
            markupMode,
            markupValue
          ),
          triplePricePkr: computeVendorRetailPricePkr(
            optTripleNet,
            markupMode,
            markupValue
          ),
          doublePricePkr: computeVendorRetailPricePkr(
            optDoubleNet,
            markupMode,
            markupValue
          ),
          vendorExternalRef: optPkg.vendorExternalRef,
          netSharingPkr: optSharingNet,
          netQuintPkr: optQuintNet,
          netQuadPkr: optQuadNet,
          netTriplePkr: optTripleNet,
          netDoublePkr: optDoubleNet,
        }
      })

      const durationDays = resolveVendorDurationDays(primaryPkg)
      const resolvedTitle =
        sanitizeVendorFreeText(input.title?.trim() || primaryPkg.title) ||
        primaryPkg.title
      const resolvedTier =
        input.tier ??
        inferPackageTierFromSpecs(
          primaryPkg.makkahHotel.distanceMeters,
          primaryPkg.makkahHotel.stars,
          primaryPkg.makkahHotel.isShuttle
        )

      const now = new Date()
      const todayPktIso = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Karachi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(now)
      const matchedByPrimaryRef = (
        await tx
          .select({ id: schema.groupPackages.id })
          .from(schema.groupPackages)
          .where(
            and(
              eq(schema.groupPackages.supplierId, supplier.id),
              eq(
                schema.groupPackages.vendorExternalRef,
                primaryPkg.vendorExternalRef
              )
            )
          )
          .limit(1)
      )[0]?.id

      let fallbackAutoPkgId: string | null = null
      if (
        primaryEntry.isFromMatrix &&
        !matchedByPrimaryRef &&
        primaryRow.publishedPackageId
      ) {
        const [linkedPkg] = await tx
          .select({
            id: schema.groupPackages.id,
            isCuratedInStudio: schema.groupPackages.isCuratedInStudio,
            multiHotelOptions: schema.groupPackages.multiHotelOptions,
          })
          .from(schema.groupPackages)
          .where(eq(schema.groupPackages.id, primaryRow.publishedPackageId))
          .limit(1)

        if (
          linkedPkg &&
          !linkedPkg.isCuratedInStudio &&
          (linkedPkg.multiHotelOptions ?? []).length === 0
        ) {
          fallbackAutoPkgId = linkedPkg.id
        }
      }

      const existingPublishedId = primaryEntry.isFromMatrix
        ? (matchedByPrimaryRef ?? fallbackAutoPkgId ?? null)
        : (primaryRow.publishedPackageId ?? matchedByPrimaryRef ?? null)

      let existingSlug: string | null = null
      if (existingPublishedId) {
        const [exPkg] = await tx
          .select({ slug: schema.groupPackages.slug })
          .from(schema.groupPackages)
          .where(eq(schema.groupPackages.id, existingPublishedId))
          .limit(1)
        existingSlug = exPkg?.slug ?? null
      }

      const neutralFallbackSlug = buildNeutralUmrahPackageSlug(
        supplier.id,
        primaryPkg
      )
      const slug = await allocateUniquePackageSlugTx(
        tx,
        input.title?.trim() ? resolvedTitle : neutralFallbackSlug,
        existingSlug
      )

      const cleanAirlineName = sanitizeVendorFreeText(primaryPkg.airlineName)
      const highlights: string[] = [
        primaryPkg.packageMode === "land_only"
          ? "Land-Only Hotel & Ground Arrangement"
          : `${cleanAirlineName || "Group Carrier"} (${primaryPkg.sectorSummary})`,
        `${primaryPkg.makkahNights} Nights Makkah · ${primaryPkg.madinahNights} Nights Madinah`,
        primaryPkg.makkahHotel.isShuttle
          ? "24/7 Haram Shuttle Hotel"
          : "Walking Distance Makkah Accommodation",
      ]

      const packageValues = {
        title: resolvedTitle,
        slug,
        tier: resolvedTier,
        packageMode: primaryPkg.packageMode,
        durationDays,
        makkahNights: primaryPkg.makkahNights,
        madinahNights: primaryPkg.madinahNights,
        airlineId,
        makkahHotelId,
        madinahHotelId,
        makkahHotelNameSnapshot: primaryPkg.makkahHotel.name,
        makkahDistanceMeters: primaryPkg.makkahHotel.distanceMeters,
        makkahStars: normalizeHotelStarRating(primaryPkg.makkahHotel.stars),
        makkahIsShuttle: primaryPkg.makkahHotel.isShuttle,
        madinahHotelNameSnapshot: primaryPkg.madinahHotel?.name ?? null,
        madinahDistanceMeters: primaryPkg.madinahHotel?.distanceMeters ?? null,
        madinahStars: normalizeHotelStarRating(primaryPkg.madinahHotel?.stars),
        madinahIsShuttle: primaryPkg.madinahHotel?.isShuttle ?? false,
        includesVisa: primaryPkg.includesVisa,
        includesTransport: primaryPkg.includesTransport,
        includesZiyarat: primaryPkg.includesZiyarat,
        sharingPricePkr: sharingRetail,
        quintPricePkr: quintRetail,
        quadPricePkr: quadRetail,
        triplePricePkr: tripleRetail,
        doublePricePkr: doubleRetail,
        childWithoutBedPricePkr: childWithoutBedRetail,
        infantPricePkr: infantRetail,
        supplierId: supplier.id,
        vendorExternalRef: primaryPkg.vendorExternalRef,
        netSharingPkr: sharingNet,
        netQuintPkr: quintNet,
        netQuadPkr: quadNet,
        netTriplePkr: tripleNet,
        netDoublePkr: doubleNet,
        netChildWithoutBedPkr: childWithoutBedNet,
        netInfantPkr: infantNet,
        markupMode,
        markupValue,
        isCuratedInStudio: true,
        lastSyncedAt: now,
        multiHotelOptions,
        highlights,
        isFeatured: input.isFeatured,
        isActive: input.isActive,
        updatedAt: now,
      }

      let packageRow: typeof schema.groupPackages.$inferSelect
      if (existingPublishedId && existingSlug) {
        const [updated] = await tx
          .update(schema.groupPackages)
          .set(packageValues)
          .where(eq(schema.groupPackages.id, existingPublishedId))
          .returning()
        packageRow = updated!
      } else {
        const [inserted] = await tx
          .insert(schema.groupPackages)
          .values({
            ...packageValues,
            giftedInclusions: [],
            sortOrder: 0,
          })
          .returning()
        packageRow = inserted!
      }

      let departureId: string | null =
        !primaryEntry.isFromMatrix ||
        (Boolean(primaryRow.publishedPackageId) &&
          existingPublishedId === primaryRow.publishedPackageId)
          ? (primaryRow.publishedDepartureId ?? null)
          : null

      if (
        primaryPkg.packageMode === "with_flight" &&
        primaryPkg.outboundFlight?.departureDate
      ) {
        const departureCityId = await resolveDepartureCityIdTx(
          tx,
          primaryPkg.gatewayCode
        )
        if (departureCityId) {
          const depDate = primaryPkg.outboundFlight.departureDate
          const rawRet = primaryPkg.returnFlight?.departureDate
          const retDate =
            rawRet && rawRet >= depDate
              ? rawRet
              : addDaysToIsoDate(depDate, Math.max(1, durationDays - 1))

          const flightSummary = [
            `${primaryPkg.outboundFlight.flightNumber} (${depDate}${primaryPkg.outboundFlight.departureTime ? ` ${primaryPkg.outboundFlight.departureTime}` : ""})`,
            primaryPkg.returnFlight
              ? `${primaryPkg.returnFlight.flightNumber} (${retDate}${primaryPkg.returnFlight.departureTime ? ` ${primaryPkg.returnFlight.departureTime}` : ""})`
              : null,
          ]
            .filter(Boolean)
            .join(" / ")

          const existingDep =
            (departureId
              ? (
                  await tx
                    .select()
                    .from(schema.groupDepartures)
                    .where(
                      and(
                        eq(schema.groupDepartures.id, departureId),
                        eq(schema.groupDepartures.packageId, packageRow.id)
                      )
                    )
                    .limit(1)
                )[0]
              : undefined) ??
            (
              await tx
                .select()
                .from(schema.groupDepartures)
                .where(
                  and(
                    eq(schema.groupDepartures.packageId, packageRow.id),
                    eq(
                      schema.groupDepartures.vendorExternalRef,
                      primaryPkg.vendorExternalRef
                    )
                  )
                )
                .limit(1)
            )[0]

          if (existingDep) {
            const seatCapacity = input.totalSeatsOverride
              ? {
                  totalSeats: Math.max(
                    1,
                    existingDep.bookedSeats,
                    input.totalSeatsOverride
                  ),
                  vendorReportedSeats: Math.max(
                    0,
                    Math.floor(primaryPkg.seatsAvailable)
                  ),
                  soldOutByVendor: false,
                }
              : computeSyncedTotalSeats({
                  existingTotalSeats: existingDep.totalSeats,
                  bookedSeats: existingDep.bookedSeats,
                  previousVendorReportedSeats: existingDep.vendorReportedSeats,
                  nextVendorSeatsAvailable: primaryPkg.seatsAvailable,
                })
            const resolvedDepStatus = computeSyncedInventoryStatus({
              seatCapacity,
              bookedSeats: existingDep.bookedSeats,
              currentStatus: existingDep.status,
              departureDateIso: depDate,
              todayPktIso,
              forceClosed: !input.isActive,
            })
            await tx
              .update(schema.groupDepartures)
              .set({
                departureCityId,
                departureDate: depDate,
                returnDate: retDate,
                totalSeats: seatCapacity.totalSeats,
                vendorReportedSeats: seatCapacity.vendorReportedSeats,
                status: resolvedDepStatus,
                vendorExternalRef: primaryPkg.vendorExternalRef,
                outboundFlightNumber: primaryPkg.outboundFlight.flightNumber,
                returnFlightNumber:
                  primaryPkg.returnFlight?.flightNumber ?? null,
                flightScheduleSummary: flightSummary,
                routingNote: primaryPkg.sectorSummary || null,
                baggageAllowance:
                  primaryPkg.outboundFlight.baggage ??
                  primaryPkg.returnFlight?.baggage ??
                  null,
                lastSyncedAt: now,
                updatedAt: now,
              })
              .where(eq(schema.groupDepartures.id, existingDep.id))
            departureId = existingDep.id
          } else {
            const seatCapacity = input.totalSeatsOverride
              ? {
                  totalSeats: Math.max(1, input.totalSeatsOverride),
                  vendorReportedSeats: Math.max(
                    0,
                    Math.floor(primaryPkg.seatsAvailable)
                  ),
                  soldOutByVendor: false,
                }
              : computeSyncedTotalSeats({
                  nextVendorSeatsAvailable: primaryPkg.seatsAvailable,
                })
            const batchStatus = computeSyncedInventoryStatus({
              seatCapacity,
              bookedSeats: 0,
              departureDateIso: depDate,
              todayPktIso,
              forceClosed: !input.isActive,
            })
            const batchCode = await allocateUniqueBatchCodeTx(
              tx,
              supplier.id,
              primaryPkg.vendorExternalRef
            )
            const [insertedDep] = await tx
              .insert(schema.groupDepartures)
              .values({
                packageId: packageRow.id,
                batchCode,
                departureCityId,
                departureDate: depDate,
                returnDate: retDate,
                totalSeats: seatCapacity.totalSeats,
                bookedSeats: 0,
                vendorReportedSeats: seatCapacity.vendorReportedSeats,
                status: batchStatus,
                vendorExternalRef: primaryPkg.vendorExternalRef,
                lastSyncedAt: now,
                outboundFlightNumber: primaryPkg.outboundFlight.flightNumber,
                returnFlightNumber:
                  primaryPkg.returnFlight?.flightNumber ?? null,
                flightScheduleSummary: flightSummary,
                routingNote: primaryPkg.sectorSummary || null,
                baggageAllowance:
                  primaryPkg.outboundFlight.baggage ??
                  primaryPkg.returnFlight?.baggage ??
                  null,
              })
              .returning({ id: schema.groupDepartures.id })
            departureId = insertedDep?.id ?? null
          }
        }
      }

      const publishedSyncIds = Array.from(
        new Set(sortedItems.map((entry) => entry.row.id))
      )
      await tx
        .update(schema.vendorSyncItems)
        .set({
          status: "published",
          publishedPackageId: packageRow.id,
          publishedDepartureId: departureId,
          updatedAt: now,
        })
        .where(inArray(schema.vendorSyncItems.id, publishedSyncIds))

      await recordAuditLog(
        {
          actorId: session.user.id,
          actorRole: session.user.role,
          action: "vendor_sync.publish_package_group",
          entityType: "group_package",
          entityId: packageRow.id,
          after: {
            slug: packageRow.slug,
            supplierId: supplier.id,
            bundledOptionCount: sortedItems.length,
            departureId,
          },
        },
        tx
      )

      return {
        packageId: packageRow.id,
        slug: packageRow.slug,
        departureId,
        bundledOptions: sortedItems.length,
      }
    })

    revalidateVendorInventorySurface([result.slug])
    if (input.isActive) {
      void notifyIndexNow([
        "/umrah-packages",
        `/umrah-packages/${result.slug}`,
      ]).catch(() => undefined)
    }
    return { success: true as const, ...result }
  } catch (err: unknown) {
    return {
      success: false as const,
      error:
        err instanceof Error
          ? err.message
          : "Failed to publish staged flight group.",
    }
  }
}

/**
 * Publishes 1..N staged `group_ticket` vendor sync items into live `group_tickets` inventory (`super_admin` only).
 */
export async function publishStagedGroupTicketsAction(rawInput: unknown) {
  const session = await requireSuperAdmin()
  const parsed = publishStagedGroupTicketsSchema.safeParse(rawInput)
  if (!parsed.success) {
    return {
      success: false as const,
      error:
        parsed.error.issues[0]?.message || "Invalid ticket publish parameters.",
    }
  }

  const input = parsed.data
  const uniqueIds = Array.from(new Set(input.syncItemIds))

  try {
    const result = await withTransaction(async (tx) => {
      const items = await tx.query.vendorSyncItems.findMany({
        where: and(
          inArray(schema.vendorSyncItems.id, uniqueIds),
          eq(schema.vendorSyncItems.itemKind, "group_ticket")
        ),
        with: {
          supplier: true,
        },
      })

      if (items.length === 0) {
        throw new Error("No matching staged group tickets found.")
      }

      const now = new Date()
      const todayPktIso = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Karachi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(now)
      const publishedTicketIds: string[] = []
      const airlineCache = new Map<string, string | null>()
      const departureCityCache = new Map<string, string | null>()

      for (const item of items) {
        const payload = parseStagedTicketPayload(item.payloadJson)
        if (!payload) continue

        const supplier = item.supplier
        const markupMode = input.markupMode ?? supplier.ticketMarkupMode
        const markupValue = input.markupValue ?? supplier.ticketMarkupValue

        const netAdult = Math.max(1, Math.round(payload.trueNetPkr.adult))
        const netChild = toOptionalPositiveInt(payload.trueNetPkr.child)
        const netInfant = toOptionalPositiveInt(payload.trueNetPkr.infant)

        const retailAdult = Math.max(
          1,
          computeVendorRetailPricePkr(netAdult, markupMode, markupValue)
        )
        const retailChild = computeVendorRetailPricePkr(
          netChild,
          markupMode,
          markupValue
        )
        const retailInfant = computeVendorInfantRetailPricePkr(
          netInfant,
          markupMode,
          markupValue
        )

        const airlineCacheKey = `${(payload.airlineIataCode ?? "").trim().toUpperCase()}::${payload.airlineName.trim().toLowerCase()}`
        let airlineId = airlineCache.get(airlineCacheKey)
        if (airlineId === undefined) {
          airlineId = await resolveOrCreateAirlineIdTx(
            tx,
            payload.airlineIataCode,
            payload.airlineName
          )
          airlineCache.set(airlineCacheKey, airlineId)
        }

        const cityCacheKey = payload.originCode.trim().toUpperCase()
        let departureCityId = departureCityCache.get(cityCacheKey)
        if (departureCityId === undefined) {
          departureCityId = await resolveDepartureCityIdTx(
            tx,
            payload.originCode
          )
          departureCityCache.set(cityCacheKey, departureCityId)
        }

        const existingId =
          item.publishedTicketId ??
          (
            await tx
              .select({ id: schema.groupTickets.id })
              .from(schema.groupTickets)
              .where(
                and(
                  eq(schema.groupTickets.supplierId, supplier.id),
                  eq(
                    schema.groupTickets.vendorExternalRef,
                    payload.vendorExternalRef
                  )
                )
              )
              .limit(1)
          )[0]?.id ??
          null

        const safeReturnDate =
          payload.returnDate && payload.returnDate >= payload.outboundDate
            ? payload.returnDate
            : null

        const cleanAirlineName =
          sanitizeVendorFreeText(payload.airlineName) || payload.airlineName

        let savedId: string
        if (existingId) {
          const [existingTicket] = await tx
            .select({
              bookedSeats: schema.groupTickets.bookedSeats,
              totalSeats: schema.groupTickets.totalSeats,
              vendorReportedSeats: schema.groupTickets.vendorReportedSeats,
              status: schema.groupTickets.status,
            })
            .from(schema.groupTickets)
            .where(eq(schema.groupTickets.id, existingId))
            .limit(1)
          const booked = existingTicket?.bookedSeats ?? 0
          const seatCapacity = computeSyncedTotalSeats({
            existingTotalSeats: existingTicket?.totalSeats ?? null,
            bookedSeats: booked,
            previousVendorReportedSeats:
              existingTicket?.vendorReportedSeats ?? null,
            nextVendorSeatsAvailable: payload.seatsAvailable,
          })
          const updatedTicketStatus = computeSyncedInventoryStatus({
            seatCapacity,
            bookedSeats: booked,
            currentStatus: existingTicket?.status ?? null,
            departureDateIso: payload.outboundDate,
            todayPktIso,
            forceClosed: !input.isActive,
          })
          const [updated] = await tx
            .update(schema.groupTickets)
            .set({
              category: payload.category,
              isRoundTrip: payload.isRoundTrip,
              departureCityId,
              originCode: payload.originCode,
              destinationCode: payload.destinationCode,
              sector: payload.sector,
              airlineId,
              airlineNameSnapshot: cleanAirlineName,
              outboundFlightNumber: payload.outboundFlightNumber,
              outboundDate: payload.outboundDate,
              outboundTime: payload.outboundTime,
              returnFlightNumber: payload.returnFlightNumber,
              returnDate: safeReturnDate,
              returnTime: payload.returnTime,
              baggageAllowance: payload.baggage,
              mealIncluded: payload.mealIncluded,
              totalSeats: seatCapacity.totalSeats,
              vendorReportedSeats: seatCapacity.vendorReportedSeats,
              status: updatedTicketStatus,
              adultPricePkr: retailAdult,
              childPricePkr: retailChild,
              infantPricePkr: retailInfant,
              netAdultPkr: netAdult,
              netChildPkr: netChild,
              netInfantPkr: netInfant,
              markupMode,
              markupValue,
              upstreamSource: payload.upstreamSource ?? null,
              lastSyncedAt: now,
              isFeatured: input.isFeatured,
              isActive: input.isActive,
              updatedAt: now,
            })
            .where(eq(schema.groupTickets.id, existingId))
            .returning({ id: schema.groupTickets.id })
          savedId = updated!.id
        } else {
          const seatCapacity = computeSyncedTotalSeats({
            nextVendorSeatsAvailable: payload.seatsAvailable,
          })
          const status = computeSyncedInventoryStatus({
            seatCapacity,
            bookedSeats: 0,
            departureDateIso: payload.outboundDate,
            todayPktIso,
            forceClosed: !input.isActive,
          })
          const { slug, ticketCode } = await allocateUniqueTicketSlugAndCodeTx(
            tx,
            supplier.id,
            {
              vendorExternalRef: payload.vendorExternalRef,
              originCode: payload.originCode,
              destinationCode: payload.destinationCode,
              outboundFlightNumber: payload.outboundFlightNumber,
              outboundDate: payload.outboundDate,
            }
          )
          const [inserted] = await tx
            .insert(schema.groupTickets)
            .values({
              slug,
              ticketCode,
              category: payload.category,
              isRoundTrip: payload.isRoundTrip,
              departureCityId,
              originCode: payload.originCode,
              destinationCode: payload.destinationCode,
              sector: payload.sector,
              airlineId,
              airlineNameSnapshot: cleanAirlineName,
              outboundFlightNumber: payload.outboundFlightNumber,
              outboundDate: payload.outboundDate,
              outboundTime: payload.outboundTime,
              returnFlightNumber: payload.returnFlightNumber,
              returnDate: safeReturnDate,
              returnTime: payload.returnTime,
              baggageAllowance: payload.baggage,
              mealIncluded: payload.mealIncluded,
              totalSeats: seatCapacity.totalSeats,
              bookedSeats: 0,
              vendorReportedSeats: seatCapacity.vendorReportedSeats,
              status,
              adultPricePkr: retailAdult,
              childPricePkr: retailChild,
              infantPricePkr: retailInfant,
              supplierId: supplier.id,
              vendorExternalRef: payload.vendorExternalRef,
              upstreamSource: payload.upstreamSource ?? null,
              netAdultPkr: netAdult,
              netChildPkr: netChild,
              netInfantPkr: netInfant,
              markupMode,
              markupValue,
              lastSyncedAt: now,
              isFeatured: input.isFeatured,
              isActive: input.isActive,
              sortOrder: 0,
            })
            .returning({ id: schema.groupTickets.id })
          savedId = inserted!.id
        }

        await tx
          .update(schema.vendorSyncItems)
          .set({
            status: "published",
            publishedTicketId: savedId,
            updatedAt: now,
          })
          .where(eq(schema.vendorSyncItems.id, item.id))

        publishedTicketIds.push(savedId)
      }

      if (publishedTicketIds.length === 0) {
        throw new Error("No valid staged tickets could be published.")
      }

      await recordAuditLog(
        {
          actorId: session.user.id,
          actorRole: session.user.role,
          action: "vendor_sync.publish_tickets",
          entityType: "group_ticket",
          entityId: publishedTicketIds[0],
          after: {
            publishedCount: publishedTicketIds.length,
            ticketIds: publishedTicketIds,
          },
        },
        tx
      )

      return {
        publishedCount: publishedTicketIds.length,
        ticketIds: publishedTicketIds,
      }
    })

    revalidateVendorInventorySurface(["/group-tickets"])
    if (input.isActive) {
      void notifyIndexNow(["/group-tickets"]).catch(() => undefined)
    }
    return { success: true as const, ...result }
  } catch (err: unknown) {
    return {
      success: false as const,
      error:
        err instanceof Error
          ? err.message
          : "Failed to publish staged group tickets.",
    }
  }
}

/**
 * Dismisses staged vendor sync items so they remain suppressed during future syncs (`super_admin` only).
 */
export async function dismissVendorSyncItemsAction(rawInput: unknown) {
  const session = await requireSuperAdmin()
  const parsed = dismissVendorSyncItemsSchema.safeParse(rawInput)
  if (!parsed.success) {
    return {
      success: false as const,
      error: parsed.error.issues[0]?.message || "Invalid dismiss request.",
    }
  }

  const uniqueIds = Array.from(new Set(parsed.data.syncItemIds))

  try {
    const updatedRows = await withTransaction(async (tx) => {
      const updated = await tx
        .update(schema.vendorSyncItems)
        .set({ status: "dismissed", updatedAt: new Date() })
        .where(inArray(schema.vendorSyncItems.id, uniqueIds))
        .returning({ id: schema.vendorSyncItems.id })

      await recordAuditLog(
        {
          actorId: session.user.id,
          actorRole: session.user.role,
          action: "vendor_sync.dismiss_items",
          entityType: "vendor_sync",
          entityId: updated[0]?.id ?? null,
          after: { dismissedCount: updated.length, syncItemIds: uniqueIds },
        },
        tx
      )

      return updated
    })

    revalidateVendorInventorySurface()
    return { success: true as const, dismissedCount: updatedRows.length }
  } catch (err: unknown) {
    return {
      success: false as const,
      error:
        err instanceof Error
          ? err.message
          : "Failed to dismiss vendor sync items.",
    }
  }
}
