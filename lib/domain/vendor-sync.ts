import { and, eq, or } from "drizzle-orm"
import type { TransactionClient } from "@/db"
import * as schema from "@/db/schema"
import type { MarkupMode, VendorAdapter } from "@/db/schema/suppliers"
import type { PackageTier } from "@/db/schema/packages"
import type {
  AlRamlahVendorSyncPackageV2,
  AlRamlahVendorSyncPayloadV2,
  AlRamlahVendorSyncTicketV2,
} from "@/lib/validations/vendor-sync"
import {
  alRamlahVendorSyncPackageV2Schema,
  alRamlahVendorSyncTicketV2Schema,
} from "@/lib/validations/vendor-sync"

export type VendorSlugKey = AlRamlahVendorSyncPayloadV2["vendor"]

export interface VendorAdapterMetadata {
  vendor: VendorSlugKey
  adapter: Exclude<VendorAdapter, "manual">
  slug: string
  name: string
  codePrefix: string
  defaultUmrahMarkupPkr: number
  defaultTicketMarkupPkr: number
  defaultUpskyDeductionPkr: number
}

export interface VendorSyncIngestionSummary {
  vendor: VendorSlugKey
  supplierId: string
  supplierName: string
  stagedPackages: number
  autoUpdatedPackages: number
  stagedTickets: number
  autoUpdatedTickets: number
}

const VENDOR_METADATA_MAP: Record<VendorSlugKey, VendorAdapterMetadata> = {
  upsky: {
    vendor: "upsky",
    adapter: "upsky_mcp",
    slug: "upsky",
    name: "UpSky Group of Travels",
    codePrefix: "UPK",
    defaultUmrahMarkupPkr: 20_000,
    defaultTicketMarkupPkr: 4_000,
    defaultUpskyDeductionPkr: 22_000,
  },
  saer: {
    vendor: "saer",
    adapter: "saer_mcp",
    slug: "saer",
    name: "SAER.PK",
    codePrefix: "SAR",
    defaultUmrahMarkupPkr: 20_000,
    defaultTicketMarkupPkr: 4_000,
    defaultUpskyDeductionPkr: 0,
  },
  tfctours: {
    vendor: "tfctours",
    adapter: "tfc_mcp",
    slug: "tfc",
    name: "The Flight Centre",
    codePrefix: "TFC",
    defaultUmrahMarkupPkr: 20_000,
    defaultTicketMarkupPkr: 4_000,
    defaultUpskyDeductionPkr: 0,
  },
}

export function getVendorAdapterMetadata(
  vendor: VendorSlugKey
): VendorAdapterMetadata {
  return VENDOR_METADATA_MAP[vendor]
}

/**
 * Pure retail pricing helper (`Spec 0032` / `CONST-DOM-03`):
 * NEVER adds fixed or percentage markup onto unpriced (`null`, `undefined`, or `<= 0`) vendor rates.
 * Unpriced room tiers strictly return `0` ("On Request").
 */
export function computeVendorRetailPricePkr(
  netPkr: number | null | undefined,
  mode: MarkupMode,
  value: number
): number {
  if (
    netPkr === null ||
    netPkr === undefined ||
    !Number.isFinite(netPkr) ||
    netPkr <= 0
  ) {
    return 0
  }
  const safeValue = Number.isFinite(value) && value >= 0 ? value : 0
  if (mode === "percent") {
    return Math.round(netPkr * (1 + safeValue / 100))
  }
  return Math.round(netPkr + safeValue)
}

/**
 * Infers a standardized Al Ramlah package tier from Makkah distance, star rating, and shuttle status.
 */
export function inferPackageTierFromSpecs(
  makkahDistanceMeters: number | null | undefined,
  makkahStars: number | null | undefined,
  isShuttle: boolean
): PackageTier {
  const stars = makkahStars ?? 0
  const dist = makkahDistanceMeters ?? null

  if (!isShuttle && stars >= 5 && (dist === null || dist <= 150)) {
    return "vip_5star"
  }
  if (!isShuttle && stars >= 4 && (dist === null || dist <= 400)) {
    return "gold"
  }
  if (!isShuttle && (stars >= 3 || (dist !== null && dist <= 900))) {
    return "silver"
  }
  if (isShuttle || (dist !== null && dist <= 1800)) {
    return "bronze"
  }
  return "economy"
}

export function resolveVendorDurationDays(
  pkg: Pick<
    AlRamlahVendorSyncPackageV2,
    "durationDays" | "makkahNights" | "madinahNights"
  >
): number {
  if (pkg.durationDays > 0) {
    return Math.min(90, pkg.durationDays)
  }
  return Math.max(1, Math.min(90, pkg.makkahNights + pkg.madinahNights + 1))
}

export function formatVendorHotelDistanceLabel(
  distanceMeters: number | null | undefined,
  isShuttle: boolean,
  road?: string | null
): string {
  if (isShuttle) {
    return distanceMeters && distanceMeters > 0
      ? `${distanceMeters}m Shuttle`
      : "Dedicated Shuttle"
  }
  if (distanceMeters !== null && distanceMeters !== undefined) {
    return `${distanceMeters}m Haram`
  }
  return road?.trim() || "Walking Distance"
}

export function normalizeHotelStarRating(
  stars: number | null | undefined
): number | null {
  if (stars === null || stars === undefined || !Number.isFinite(stars)) {
    return null
  }
  const rounded = Math.round(stars)
  if (rounded <= 0) return null
  return Math.max(1, Math.min(5, rounded))
}

export function slugifyVendorSegment(input: string, maxLen = 96): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return (base || "item").slice(0, maxLen)
}

export function addDaysToIsoDate(isoDate: string, daysOffset: number): string {
  const parts = isoDate.split("-").map((p) => Number.parseInt(p, 10))
  const utc = new Date(
    Date.UTC(
      parts[0] || 2026,
      (parts[1] || 1) - 1,
      (parts[2] || 1) + daysOffset
    )
  )
  return [
    String(utc.getUTCFullYear()).padStart(4, "0"),
    String(utc.getUTCMonth() + 1).padStart(2, "0"),
    String(utc.getUTCDate()).padStart(2, "0"),
  ].join("-")
}

function toIntOrNull(val: number | null | undefined): number | null {
  if (val === null || val === undefined || !Number.isFinite(val) || val <= 0) {
    return null
  }
  return Math.round(val)
}

async function ensureSupplierForVendorTx(
  tx: TransactionClient,
  meta: VendorAdapterMetadata
): Promise<typeof schema.suppliers.$inferSelect> {
  const [existing] = await tx
    .select()
    .from(schema.suppliers)
    .where(
      or(
        eq(schema.suppliers.vendorAdapter, meta.adapter),
        eq(schema.suppliers.slug, meta.slug)
      )
    )
    .limit(1)

  if (existing) {
    return existing
  }

  const [created] = await tx
    .insert(schema.suppliers)
    .values({
      name: meta.name,
      slug: meta.slug,
      codePrefix: meta.codePrefix,
      vendorAdapter: meta.adapter,
      umrahMarkupMode: "fixed_pkr",
      umrahMarkupValue: meta.defaultUmrahMarkupPkr,
      ticketMarkupMode: "fixed_pkr",
      ticketMarkupValue: meta.defaultTicketMarkupPkr,
      upskyCommissionDeductionPkr: meta.defaultUpskyDeductionPkr,
      autoUpdatePublishedOnSync: true,
      isActive: true,
    })
    .returning()

  return created
}

function buildDepartureStatusFromAvailableSeats(
  availableSeats: number,
  bookedSeats: number
): "open" | "filling_fast" | "sold_out" | "closed" {
  if (availableSeats <= 0) {
    return bookedSeats > 0 ? "sold_out" : "closed"
  }
  if (availableSeats <= 5) {
    return "filling_fast"
  }
  return "open"
}

async function autoUpdateLinkedDepartureSeatsTx(
  tx: TransactionClient,
  packageId: string,
  vendorExternalRef: string,
  seatsAvailable: number,
  now: Date
): Promise<string | null> {
  const deps = await tx
    .select()
    .from(schema.groupDepartures)
    .where(eq(schema.groupDepartures.packageId, packageId))

  const matchingDep =
    deps.find((d) => d.vendorExternalRef === vendorExternalRef) ??
    (deps.length === 1 ? deps[0] : undefined)

  if (!matchingDep) {
    return null
  }

  const nextStatus = buildDepartureStatusFromAvailableSeats(
    seatsAvailable,
    matchingDep.bookedSeats
  )
  const nextTotalSeats =
    seatsAvailable <= 0
      ? Math.max(matchingDep.bookedSeats, 1)
      : Math.max(matchingDep.bookedSeats + seatsAvailable, 1)

  await tx
    .update(schema.groupDepartures)
    .set({
      totalSeats: nextTotalSeats,
      status: nextStatus,
      lastSyncedAt: now,
      updatedAt: now,
    })
    .where(eq(schema.groupDepartures.id, matchingDep.id))

  return matchingDep.id
}

async function upsertVendorSyncItemTx(
  tx: TransactionClient,
  params: {
    supplierId: string
    itemKind: "umrah_package" | "group_ticket"
    vendorExternalRef: string
    flightGroupKey: string | null
    upstreamSource: string | null
    payloadJson: Record<string, unknown>
    status: "staged" | "published" | "dismissed"
    publishedPackageId?: string | null
    publishedDepartureId?: string | null
    publishedTicketId?: string | null
    now: Date
  }
): Promise<void> {
  await tx
    .insert(schema.vendorSyncItems)
    .values({
      supplierId: params.supplierId,
      itemKind: params.itemKind,
      vendorExternalRef: params.vendorExternalRef,
      flightGroupKey: params.flightGroupKey,
      upstreamSource: params.upstreamSource,
      payloadJson: params.payloadJson,
      status: params.status,
      publishedPackageId: params.publishedPackageId ?? null,
      publishedDepartureId: params.publishedDepartureId ?? null,
      publishedTicketId: params.publishedTicketId ?? null,
      lastSyncedAt: params.now,
    })
    .onConflictDoUpdate({
      target: [
        schema.vendorSyncItems.supplierId,
        schema.vendorSyncItems.vendorExternalRef,
      ],
      set: {
        itemKind: params.itemKind,
        flightGroupKey: params.flightGroupKey,
        upstreamSource: params.upstreamSource,
        payloadJson: params.payloadJson,
        status: params.status,
        ...(params.publishedPackageId !== undefined
          ? { publishedPackageId: params.publishedPackageId }
          : {}),
        ...(params.publishedDepartureId !== undefined
          ? { publishedDepartureId: params.publishedDepartureId }
          : {}),
        ...(params.publishedTicketId !== undefined
          ? { publishedTicketId: params.publishedTicketId }
          : {}),
        lastSyncedAt: params.now,
        updatedAt: params.now,
      },
    })
}

async function syncSinglePackageItemTx(
  tx: TransactionClient,
  supplier: typeof schema.suppliers.$inferSelect,
  pkg: AlRamlahVendorSyncPackageV2,
  now: Date
): Promise<"staged" | "auto_updated" | "dismissed"> {
  const existingSync = await tx.query.vendorSyncItems.findFirst({
    where: and(
      eq(schema.vendorSyncItems.supplierId, supplier.id),
      eq(schema.vendorSyncItems.vendorExternalRef, pkg.vendorExternalRef)
    ),
  })

  // Locate primary published package or any bundled multiHotelOptions entry
  const vendorPackages = await tx
    .select()
    .from(schema.groupPackages)
    .where(eq(schema.groupPackages.supplierId, supplier.id))

  const primaryPublished = vendorPackages.find(
    (row) => row.vendorExternalRef === pkg.vendorExternalRef
  )
  const parentOptionPublished = !primaryPublished
    ? vendorPackages.find((row) =>
        (row.multiHotelOptions ?? []).some(
          (opt) => opt.vendorExternalRef === pkg.vendorExternalRef
        )
      )
    : undefined

  const targetPublishedPkg = primaryPublished ?? parentOptionPublished

  if (targetPublishedPkg && supplier.autoUpdatePublishedOnSync) {
    const mode = targetPublishedPkg.markupMode ?? supplier.umrahMarkupMode
    const value = targetPublishedPkg.markupValue ?? supplier.umrahMarkupValue

    const sharingNet = toIntOrNull(pkg.trueNetPkr.sharing)
    const quintNet = toIntOrNull(pkg.trueNetPkr.quint)
    const quadNet = toIntOrNull(pkg.trueNetPkr.quad)
    const tripleNet = toIntOrNull(pkg.trueNetPkr.triple)
    const doubleNet = toIntOrNull(pkg.trueNetPkr.double)
    const childWithoutBedNet = toIntOrNull(pkg.trueNetPkr.childWithoutBed)
    const infantNet = toIntOrNull(pkg.trueNetPkr.infant)

    const retailSharing = computeVendorRetailPricePkr(sharingNet, mode, value)
    const retailQuint = computeVendorRetailPricePkr(quintNet, mode, value)
    const retailQuad = computeVendorRetailPricePkr(quadNet, mode, value)
    const retailTriple = computeVendorRetailPricePkr(tripleNet, mode, value)
    const retailDouble = computeVendorRetailPricePkr(doubleNet, mode, value)
    const retailChildWithoutBed = computeVendorRetailPricePkr(
      childWithoutBedNet,
      mode,
      value
    )

    let linkedDepId: string | null = existingSync?.publishedDepartureId ?? null

    if (primaryPublished) {
      await tx
        .update(schema.groupPackages)
        .set({
          sharingPricePkr: retailSharing,
          quintPricePkr: retailQuint,
          quadPricePkr: retailQuad,
          triplePricePkr: retailTriple,
          doublePricePkr: retailDouble,
          childWithoutBedPricePkr: retailChildWithoutBed,
          ...(infantNet !== null ? { infantPricePkr: infantNet } : {}),
          netSharingPkr: sharingNet,
          netQuintPkr: quintNet,
          netQuadPkr: quadNet,
          netTriplePkr: tripleNet,
          netDoublePkr: doubleNet,
          netChildWithoutBedPkr: childWithoutBedNet,
          netInfantPkr: infantNet,
          makkahHotelNameSnapshot: pkg.makkahHotel.name,
          makkahDistanceMeters: pkg.makkahHotel.distanceMeters,
          makkahStars: normalizeHotelStarRating(pkg.makkahHotel.stars),
          makkahIsShuttle: pkg.makkahHotel.isShuttle,
          madinahHotelNameSnapshot: pkg.madinahHotel?.name ?? null,
          madinahDistanceMeters: pkg.madinahHotel?.distanceMeters ?? null,
          madinahStars: normalizeHotelStarRating(pkg.madinahHotel?.stars),
          madinahIsShuttle: pkg.madinahHotel?.isShuttle ?? false,
          lastSyncedAt: now,
          updatedAt: now,
        })
        .where(eq(schema.groupPackages.id, primaryPublished.id))

      linkedDepId = await autoUpdateLinkedDepartureSeatsTx(
        tx,
        primaryPublished.id,
        pkg.vendorExternalRef,
        pkg.seatsAvailable,
        now
      )
    } else if (parentOptionPublished) {
      const updatedOptions = (
        parentOptionPublished.multiHotelOptions ?? []
      ).map((opt) =>
        opt.vendorExternalRef === pkg.vendorExternalRef
          ? {
              ...opt,
              makkahHotelName: pkg.makkahHotel.name,
              makkahDistance: formatVendorHotelDistanceLabel(
                pkg.makkahHotel.distanceMeters,
                pkg.makkahHotel.isShuttle,
                pkg.makkahHotel.road
              ),
              makkahShuttle: pkg.makkahHotel.isShuttle,
              madinahHotelName: pkg.madinahHotel?.name ?? opt.madinahHotelName,
              madinahDistance: pkg.madinahHotel
                ? formatVendorHotelDistanceLabel(
                    pkg.madinahHotel.distanceMeters,
                    pkg.madinahHotel.isShuttle,
                    pkg.madinahHotel.road
                  )
                : opt.madinahDistance,
              madinahShuttle: pkg.madinahHotel?.isShuttle ?? false,
              sharingPricePkr: retailSharing,
              quintPricePkr: retailQuint,
              quadPricePkr: retailQuad,
              triplePricePkr: retailTriple,
              doublePricePkr: retailDouble,
              netSharingPkr: sharingNet,
              netQuintPkr: quintNet,
              netQuadPkr: quadNet,
              netTriplePkr: tripleNet,
              netDoublePkr: doubleNet,
            }
          : opt
      )

      await tx
        .update(schema.groupPackages)
        .set({
          multiHotelOptions: updatedOptions,
          lastSyncedAt: now,
          updatedAt: now,
        })
        .where(eq(schema.groupPackages.id, parentOptionPublished.id))
    }

    await upsertVendorSyncItemTx(tx, {
      supplierId: supplier.id,
      itemKind: "umrah_package",
      vendorExternalRef: pkg.vendorExternalRef,
      flightGroupKey: pkg.flightGroupKey,
      upstreamSource: pkg.upstreamSource ?? null,
      payloadJson: pkg as unknown as Record<string, unknown>,
      status: "published",
      publishedPackageId: targetPublishedPkg.id,
      publishedDepartureId: linkedDepId,
      now,
    })

    return "auto_updated"
  }

  const nextStatus =
    existingSync?.status === "dismissed"
      ? "dismissed"
      : existingSync?.status === "published" && targetPublishedPkg
        ? "published"
        : "staged"

  await upsertVendorSyncItemTx(tx, {
    supplierId: supplier.id,
    itemKind: "umrah_package",
    vendorExternalRef: pkg.vendorExternalRef,
    flightGroupKey: pkg.flightGroupKey,
    upstreamSource: pkg.upstreamSource ?? null,
    payloadJson: pkg as unknown as Record<string, unknown>,
    status: nextStatus,
    publishedPackageId: targetPublishedPkg?.id ?? null,
    now,
  })

  return nextStatus === "dismissed" ? "dismissed" : "staged"
}

async function syncSingleTicketItemTx(
  tx: TransactionClient,
  supplier: typeof schema.suppliers.$inferSelect,
  ticket: AlRamlahVendorSyncTicketV2,
  now: Date
): Promise<"staged" | "auto_updated" | "dismissed"> {
  const existingSync = await tx.query.vendorSyncItems.findFirst({
    where: and(
      eq(schema.vendorSyncItems.supplierId, supplier.id),
      eq(schema.vendorSyncItems.vendorExternalRef, ticket.vendorExternalRef)
    ),
  })

  const [publishedTicket] = await tx
    .select()
    .from(schema.groupTickets)
    .where(
      and(
        eq(schema.groupTickets.supplierId, supplier.id),
        eq(schema.groupTickets.vendorExternalRef, ticket.vendorExternalRef)
      )
    )
    .limit(1)

  if (publishedTicket && supplier.autoUpdatePublishedOnSync) {
    const mode = publishedTicket.markupMode ?? supplier.ticketMarkupMode
    const value = publishedTicket.markupValue ?? supplier.ticketMarkupValue

    const netAdult = Math.max(1, Math.round(ticket.trueNetPkr.adult))
    const netChild = toIntOrNull(ticket.trueNetPkr.child)
    const netInfant = toIntOrNull(ticket.trueNetPkr.infant)

    const retailAdult = Math.max(
      1,
      computeVendorRetailPricePkr(netAdult, mode, value)
    )
    const retailChild = computeVendorRetailPricePkr(netChild, mode, value)
    const retailInfant = netInfant ?? 0

    const nextStatus = buildDepartureStatusFromAvailableSeats(
      ticket.seatsAvailable,
      publishedTicket.bookedSeats
    )
    const nextTotalSeats =
      ticket.seatsAvailable <= 0
        ? Math.max(publishedTicket.bookedSeats, 1)
        : Math.max(publishedTicket.bookedSeats + ticket.seatsAvailable, 1)

    await tx
      .update(schema.groupTickets)
      .set({
        totalSeats: nextTotalSeats,
        status: nextStatus,
        adultPricePkr: retailAdult,
        childPricePkr: retailChild,
        infantPricePkr: retailInfant,
        netAdultPkr: netAdult,
        netChildPkr: netChild,
        netInfantPkr: netInfant,
        baggageAllowance: ticket.baggage ?? publishedTicket.baggageAllowance,
        mealIncluded: ticket.mealIncluded,
        lastSyncedAt: now,
        updatedAt: now,
      })
      .where(eq(schema.groupTickets.id, publishedTicket.id))

    await upsertVendorSyncItemTx(tx, {
      supplierId: supplier.id,
      itemKind: "group_ticket",
      vendorExternalRef: ticket.vendorExternalRef,
      flightGroupKey: null,
      upstreamSource: ticket.upstreamSource ?? null,
      payloadJson: ticket as unknown as Record<string, unknown>,
      status: "published",
      publishedTicketId: publishedTicket.id,
      now,
    })

    return "auto_updated"
  }

  const nextStatus =
    existingSync?.status === "dismissed"
      ? "dismissed"
      : existingSync?.status === "published" && publishedTicket
        ? "published"
        : "staged"

  await upsertVendorSyncItemTx(tx, {
    supplierId: supplier.id,
    itemKind: "group_ticket",
    vendorExternalRef: ticket.vendorExternalRef,
    flightGroupKey: null,
    upstreamSource: ticket.upstreamSource ?? null,
    payloadJson: ticket as unknown as Record<string, unknown>,
    status: nextStatus,
    publishedTicketId: publishedTicket?.id ?? null,
    now,
  })

  return nextStatus === "dismissed" ? "dismissed" : "staged"
}

/**
 * Ingests a validated `al-ramlah-vendor-sync/v2` payload idempotently inside a PostgreSQL transaction (`Spec 0032`):
 * - Upserts staged `vendor_sync_items` (preserving `"dismissed"` suppression).
 * - When an item is already published to `group_packages` or `group_tickets` AND
 *   `supplier.autoUpdatePublishedOnSync` is `true`, recomputes retail PKR tiers
 *   respecting `CONST-DOM-03` (`0` / `null` net stays `0` "On Request") and syncs seat inventory.
 */
export async function ingestVendorSyncPayloadTx(
  tx: TransactionClient,
  payload: AlRamlahVendorSyncPayloadV2
): Promise<VendorSyncIngestionSummary> {
  const meta = getVendorAdapterMetadata(payload.vendor)
  const supplier = await ensureSupplierForVendorTx(tx, meta)
  const now = new Date()

  let stagedPackages = 0
  let autoUpdatedPackages = 0
  let stagedTickets = 0
  let autoUpdatedTickets = 0

  for (const pkg of payload.packages) {
    const outcome = await syncSinglePackageItemTx(tx, supplier, pkg, now)
    if (outcome === "auto_updated") {
      autoUpdatedPackages += 1
    } else if (outcome === "staged") {
      stagedPackages += 1
    }
  }

  for (const ticket of payload.tickets) {
    const outcome = await syncSingleTicketItemTx(tx, supplier, ticket, now)
    if (outcome === "auto_updated") {
      autoUpdatedTickets += 1
    } else if (outcome === "staged") {
      stagedTickets += 1
    }
  }

  return {
    vendor: payload.vendor,
    supplierId: supplier.id,
    supplierName: supplier.name,
    stagedPackages,
    autoUpdatedPackages,
    stagedTickets,
    autoUpdatedTickets,
  }
}

export function parseStagedPackagePayload(
  raw: Record<string, unknown>
): AlRamlahVendorSyncPackageV2 | null {
  const parsed = alRamlahVendorSyncPackageV2Schema.safeParse(raw)
  return parsed.success ? parsed.data : null
}

export function parseStagedTicketPayload(
  raw: Record<string, unknown>
): AlRamlahVendorSyncTicketV2 | null {
  const parsed = alRamlahVendorSyncTicketV2Schema.safeParse(raw)
  return parsed.success ? parsed.data : null
}
