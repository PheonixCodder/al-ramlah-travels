"use server"

import crypto from "node:crypto"
import { revalidatePath } from "next/cache"
import { and, eq, inArray, sql } from "drizzle-orm"
import { withTransaction, type TransactionClient } from "@/db"
import * as schema from "@/db/schema"
import { recordAuditLog } from "@/lib/audit-log"
import { requireSuperAdmin } from "@/lib/auth-guard"
import {
  addDaysToIsoDate,
  computeVendorRetailPricePkr,
  formatVendorHotelDistanceLabel,
  inferPackageTierFromSpecs,
  ingestVendorSyncPayloadTx,
  normalizeHotelStarRating,
  parseStagedPackagePayload,
  parseStagedTicketPayload,
  resolveVendorDurationDays,
  slugifyVendorSegment,
} from "@/lib/domain/vendor-sync"
import { revalidatePublicSeoPaths } from "@/lib/seo/revalidate-public"
import {
  alRamlahVendorSyncPayloadV2Schema,
  curateAndPublishStagedFlightGroupSchema,
  dismissVendorSyncItemsSchema,
  publishStagedGroupTicketsSchema,
  type AlRamlahVendorSyncPackageV2,
} from "@/lib/validations/vendor-sync"

function revalidateVendorInventorySurface(
  extraSlugs?: ReadonlyArray<string | null | undefined>
): void {
  try {
    revalidatePath("/")
    revalidatePath("/admin")
    revalidatePath("/admin/studio")
    revalidatePath("/admin/catalog")
    revalidatePath("/admin/desk")
    revalidatePath("/group-tickets")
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
  const cleanName = airlineName.trim()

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
  const baseSlug = slugifyVendorSegment(baseTitle, 100)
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
  prefix: string,
  gateway: string,
  departureDate: string,
  flightNumber: string | null | undefined
): Promise<string> {
  const dateTag = departureDate.replace(/-/g, "").slice(2, 8) || "261201"
  const fltTag = (flightNumber ?? "GRP")
    .replace(/[^A-Z0-9]/gi, "")
    .toUpperCase()
    .slice(0, 8)
  const gw = gateway.trim().toUpperCase().slice(0, 3) || "PK"
  const pre = prefix.trim().toUpperCase().slice(0, 4) || "VND"
  const base = `${pre}-${gw}-${fltTag}-${dateTag}`.slice(0, 26)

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
  codePrefix: string,
  originCode: string,
  destinationCode: string,
  outboundDate: string,
  flightNumber: string
): Promise<{ slug: string; ticketCode: string }> {
  const flightClean = flightNumber
    .replace(/[^A-Z0-9]/gi, "")
    .toUpperCase()
    .slice(0, 8)
  const dateTag = outboundDate.replace(/-/g, "").slice(2, 8)
  const baseCode =
    `${codePrefix}-${originCode}-${destinationCode}-${flightClean || "FLT"}-${dateTag}`.slice(
      0,
      42
    )

  let ticketCode = baseCode
  const [existingCode] = await tx
    .select({ id: schema.groupTickets.id })
    .from(schema.groupTickets)
    .where(eq(schema.groupTickets.ticketCode, ticketCode))
    .limit(1)
  if (existingCode) {
    ticketCode = `${baseCode.slice(0, 37)}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`
  }

  const baseSlug = slugifyVendorSegment(
    `${originCode}-${destinationCode}-${flightNumber}-${outboundDate}-${codePrefix}`,
    120
  )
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

/**
 * Imports a raw JSON string or object containing `al-ramlah-vendor-sync/v2` into `vendor_sync_items`
 * and auto-updates published records when configured (`super_admin` only).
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
    return { success: true as const, summary }
  } catch (err: unknown) {
    return {
      success: false as const,
      error:
        err instanceof Error ? err.message : "Failed to ingest vendor payload.",
    }
  }
}

/**
 * Curates 1..N staged `umrah_package` items from the same flight group into a live `group_packages`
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

      const decodedItems = items
        .map((row) => ({
          row,
          pkg: parseStagedPackagePayload(row.payloadJson),
        }))
        .filter(
          (
            entry
          ): entry is {
            row: (typeof items)[number]
            pkg: AlRamlahVendorSyncPackageV2
          } => entry.pkg !== null
        )

      if (decodedItems.length === 0) {
        throw new Error("Selected sync items contain invalid package payloads.")
      }

      const sortedItems = [...decodedItems].sort((a, b) => {
        if (input.primarySyncItemId) {
          if (a.row.id === input.primarySyncItemId) return -1
          if (b.row.id === input.primarySyncItemId) return 1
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
      const infantRetail = infantNet ?? 0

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
          pkgCode: `${supplier.codePrefix}-OPT-${idx + 2}`,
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
      const resolvedTitle = input.title?.trim() || primaryPkg.title
      const resolvedTier =
        input.tier ??
        inferPackageTierFromSpecs(
          primaryPkg.makkahHotel.distanceMeters,
          primaryPkg.makkahHotel.stars,
          primaryPkg.makkahHotel.isShuttle
        )

      const now = new Date()
      const existingPublishedId =
        primaryRow.publishedPackageId ??
        (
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
        )[0]?.id ??
        null

      let existingSlug: string | null = null
      if (existingPublishedId) {
        const [exPkg] = await tx
          .select({ slug: schema.groupPackages.slug })
          .from(schema.groupPackages)
          .where(eq(schema.groupPackages.id, existingPublishedId))
          .limit(1)
        existingSlug = exPkg?.slug ?? null
      }

      const slug = await allocateUniquePackageSlugTx(
        tx,
        `${resolvedTitle}-${supplier.codePrefix}`,
        existingSlug
      )

      const highlights: string[] = [
        primaryPkg.packageMode === "land_only"
          ? "Land-Only Hotel & Ground Arrangement"
          : `${primaryPkg.airlineName} (${primaryPkg.sectorSummary})`,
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

      let departureId: string | null = primaryRow.publishedDepartureId ?? null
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

          const seats = Math.max(
            1,
            input.totalSeatsOverride ?? primaryPkg.seatsAvailable
          )
          const batchStatus =
            primaryPkg.seatsAvailable <= 0 && !input.totalSeatsOverride
              ? "closed"
              : seats <= 5
                ? "filling_fast"
                : "open"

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
                    .where(eq(schema.groupDepartures.id, departureId))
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
            const safeTotal = Math.max(seats, existingDep.bookedSeats, 1)
            await tx
              .update(schema.groupDepartures)
              .set({
                departureCityId,
                departureDate: depDate,
                returnDate: retDate,
                totalSeats: safeTotal,
                status:
                  existingDep.bookedSeats >= safeTotal
                    ? "sold_out"
                    : batchStatus,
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
            const batchCode = await allocateUniqueBatchCodeTx(
              tx,
              supplier.codePrefix,
              primaryPkg.gatewayCode,
              depDate,
              primaryPkg.outboundFlight.flightNumber
            )
            const [insertedDep] = await tx
              .insert(schema.groupDepartures)
              .values({
                packageId: packageRow.id,
                batchCode,
                departureCityId,
                departureDate: depDate,
                returnDate: retDate,
                totalSeats: seats,
                bookedSeats: 0,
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

      const publishedSyncIds = sortedItems.map((entry) => entry.row.id)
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
      const publishedTicketIds: string[] = []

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
        const retailInfant = netInfant ?? 0

        const airlineId = await resolveOrCreateAirlineIdTx(
          tx,
          payload.airlineIataCode,
          payload.airlineName
        )
        const departureCityId = await resolveDepartureCityIdTx(
          tx,
          payload.originCode
        )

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

        const seats = Math.max(1, payload.seatsAvailable)
        const status =
          payload.seatsAvailable <= 0
            ? "closed"
            : seats <= 5
              ? "filling_fast"
              : "open"

        const safeReturnDate =
          payload.returnDate && payload.returnDate >= payload.outboundDate
            ? payload.returnDate
            : null

        let savedId: string
        if (existingId) {
          const [existingTicket] = await tx
            .select({ bookedSeats: schema.groupTickets.bookedSeats })
            .from(schema.groupTickets)
            .where(eq(schema.groupTickets.id, existingId))
            .limit(1)
          const booked = existingTicket?.bookedSeats ?? 0
          const nextTotal = Math.max(
            booked + Math.max(0, payload.seatsAvailable),
            1
          )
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
              airlineNameSnapshot: payload.airlineName,
              outboundFlightNumber: payload.outboundFlightNumber,
              outboundDate: payload.outboundDate,
              outboundTime: payload.outboundTime,
              returnFlightNumber: payload.returnFlightNumber,
              returnDate: safeReturnDate,
              returnTime: payload.returnTime,
              baggageAllowance: payload.baggage,
              mealIncluded: payload.mealIncluded,
              totalSeats: nextTotal,
              status: booked >= nextTotal ? "sold_out" : status,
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
          const { slug, ticketCode } = await allocateUniqueTicketSlugAndCodeTx(
            tx,
            supplier.codePrefix,
            payload.originCode,
            payload.destinationCode,
            payload.outboundDate,
            payload.outboundFlightNumber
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
              airlineNameSnapshot: payload.airlineName,
              outboundFlightNumber: payload.outboundFlightNumber,
              outboundDate: payload.outboundDate,
              outboundTime: payload.outboundTime,
              returnFlightNumber: payload.returnFlightNumber,
              returnDate: safeReturnDate,
              returnTime: payload.returnTime,
              baggageAllowance: payload.baggage,
              mealIncluded: payload.mealIncluded,
              totalSeats: seats,
              bookedSeats: 0,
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
