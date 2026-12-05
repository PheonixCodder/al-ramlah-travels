import crypto from "node:crypto"
import { eq, inArray, or, sql } from "drizzle-orm"
import type { TransactionClient } from "@/db"
import * as schema from "@/db/schema"
import type { MarkupMode, VendorAdapter } from "@/db/schema/suppliers"
import type { GroupTicketCategory, PackageTier } from "@/db/schema/packages"
import type {
  AlRamlahVendorSyncHotelV2,
  AlRamlahVendorSyncPackageV2,
  AlRamlahVendorSyncPayloadV2,
  AlRamlahVendorSyncTicketV2,
} from "@/lib/validations/vendor-sync"
import {
  compactVendorPackagePayloadForStorage,
  hydrateStoredVendorPackagePayload,
} from "@/lib/domain/vendor-sync-compact"
import { computeInventorySeatStatus } from "@/lib/domain/seat-status"
import {
  alRamlahVendorSyncPackageV2Schema,
  alRamlahVendorSyncTicketV2Schema,
} from "@/lib/validations/vendor-sync"
import {
  buildCorridorRouteSlug,
  resolveAnyPakistanGatewayCity,
} from "@/lib/seo/slugs"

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
  stagedPackageOptions: number
  autoUpdatedPackages: number
  autoPublishedPackages: number
  stagedTickets: number
  autoUpdatedTickets: number
  autoPublishedTickets: number
  syncedHotels: number
  seededCities: number
  seededAirlines: number
  closedMissingPackages?: number
  closedMissingTickets?: number
}

export interface AutoPublishBackfillSummary {
  publishedPackages: number
  publishedTickets: number
  cleanedHotels: number
  normalizedSlugs: number
  seededCities: number
  seededAirlines: number
}

const VENDOR_SYNC_UPSERT_CHUNK_SIZE = 200
const BULK_INSERT_CHUNK_SIZE = 200
const BULK_UPDATE_CHUNK_SIZE = 150
const HOTEL_INSERT_CHUNK_SIZE = 200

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

interface PakistanSeedGatewayDef {
  airportCode: string
  cityName: string
  airportName: string
  sortOrder: number
}

const PAKISTAN_SEED_GATEWAYS: Readonly<Record<string, PakistanSeedGatewayDef>> =
  {
    ISB: {
      airportCode: "ISB",
      cityName: "Islamabad / Rawalpindi",
      airportName: "Islamabad International Airport",
      sortOrder: 1,
    },
    LHE: {
      airportCode: "LHE",
      cityName: "Lahore",
      airportName: "Allama Iqbal International Airport",
      sortOrder: 2,
    },
    KHI: {
      airportCode: "KHI",
      cityName: "Karachi",
      airportName: "Jinnah International Airport",
      sortOrder: 3,
    },
    PEW: {
      airportCode: "PEW",
      cityName: "Peshawar",
      airportName: "Bacha Khan International Airport",
      sortOrder: 4,
    },
    MUX: {
      airportCode: "MUX",
      cityName: "Multan",
      airportName: "Multan International Airport",
      sortOrder: 5,
    },
    SKT: {
      airportCode: "SKT",
      cityName: "Sialkot",
      airportName: "Sialkot International Airport",
      sortOrder: 6,
    },
    LYP: {
      airportCode: "LYP",
      cityName: "Faisalabad",
      airportName: "Faisalabad International Airport",
      sortOrder: 7,
    },
    UET: {
      airportCode: "UET",
      cityName: "Quetta",
      airportName: "Quetta International Airport",
      sortOrder: 8,
    },
    DGK: {
      airportCode: "DGK",
      cityName: "Dera Ghazi Khan",
      airportName: "Dera Ghazi Khan International Airport",
      sortOrder: 9,
    },
    RYK: {
      airportCode: "RYK",
      cityName: "Rahim Yar Khan",
      airportName: "Shaikh Zayed International Airport",
      sortOrder: 10,
    },
  }

interface AirlineDirectoryDef {
  iataCode: string
  name: string
  isDirectAvailable: boolean
  isConnectingAvailable: boolean
  sortOrder: number
}

const KNOWN_AIRLINES_DIRECTORY: Readonly<Record<string, AirlineDirectoryDef>> =
  {
    SV: {
      iataCode: "SV",
      name: "Saudia",
      isDirectAvailable: true,
      isConnectingAvailable: false,
      sortOrder: 1,
    },
    PK: {
      iataCode: "PK",
      name: "Pakistan International Airlines",
      isDirectAvailable: true,
      isConnectingAvailable: true,
      sortOrder: 2,
    },
    "9P": {
      iataCode: "9P",
      name: "Fly Jinnah",
      isDirectAvailable: true,
      isConnectingAvailable: false,
      sortOrder: 10,
    },
    PF: {
      iataCode: "PF",
      name: "AirSial",
      isDirectAvailable: true,
      isConnectingAvailable: false,
      sortOrder: 11,
    },
    PA: {
      iataCode: "PA",
      name: "Airblue",
      isDirectAvailable: true,
      isConnectingAvailable: false,
      sortOrder: 5,
    },
    ER: {
      iataCode: "ER",
      name: "SereneAir",
      isDirectAvailable: true,
      isConnectingAvailable: false,
      sortOrder: 6,
    },
    XY: {
      iataCode: "XY",
      name: "flynas",
      isDirectAvailable: true,
      isConnectingAvailable: true,
      sortOrder: 12,
    },
    F3: {
      iataCode: "F3",
      name: "flyadeal",
      isDirectAvailable: true,
      isConnectingAvailable: false,
      sortOrder: 13,
    },
    OV: {
      iataCode: "OV",
      name: "SalamAir",
      isDirectAvailable: false,
      isConnectingAvailable: true,
      sortOrder: 14,
    },
    FZ: {
      iataCode: "FZ",
      name: "flydubai",
      isDirectAvailable: false,
      isConnectingAvailable: true,
      sortOrder: 15,
    },
    G9: {
      iataCode: "G9",
      name: "Air Arabia",
      isDirectAvailable: false,
      isConnectingAvailable: true,
      sortOrder: 16,
    },
    EK: {
      iataCode: "EK",
      name: "Emirates",
      isDirectAvailable: false,
      isConnectingAvailable: true,
      sortOrder: 3,
    },
    QR: {
      iataCode: "QR",
      name: "Qatar Airways",
      isDirectAvailable: false,
      isConnectingAvailable: true,
      sortOrder: 4,
    },
    EY: {
      iataCode: "EY",
      name: "Etihad Airways",
      isDirectAvailable: false,
      isConnectingAvailable: true,
      sortOrder: 17,
    },
    GF: {
      iataCode: "GF",
      name: "Gulf Air",
      isDirectAvailable: false,
      isConnectingAvailable: true,
      sortOrder: 18,
    },
    WY: {
      iataCode: "WY",
      name: "Oman Air",
      isDirectAvailable: false,
      isConnectingAvailable: true,
      sortOrder: 19,
    },
    KU: {
      iataCode: "KU",
      name: "Kuwait Airways",
      isDirectAvailable: false,
      isConnectingAvailable: true,
      sortOrder: 20,
    },
    J9: {
      iataCode: "J9",
      name: "Jazeera Airways",
      isDirectAvailable: false,
      isConnectingAvailable: true,
      sortOrder: 21,
    },
    TK: {
      iataCode: "TK",
      name: "Turkish Airlines",
      isDirectAvailable: false,
      isConnectingAvailable: true,
      sortOrder: 22,
    },
    UL: {
      iataCode: "UL",
      name: "SriLankan Airlines",
      isDirectAvailable: false,
      isConnectingAvailable: true,
      sortOrder: 23,
    },
    BA: {
      iataCode: "BA",
      name: "British Airways",
      isDirectAvailable: true,
      isConnectingAvailable: true,
      sortOrder: 24,
    },
  }

const VENDOR_NAME_SCRUB_RE =
  /\b(?:saer(?:\.pk)?|upsky(?:\s+group\s+of\s+travels)?|the\s+flight\s+centre|tfc(?:\s+tours)?)\b/gi
const VENDOR_PREFIX_SLUG_OR_CODE_RE = /^(?:sar|upk|tfc|saer|upsky)-/i
const VENDOR_SUFFIX_SLUG_RE = /-(?:sar|upk|tfc|saer|upsky)$/i
const SYNCED_VIA_NOTES_RE = /^\s*synced\s+via\s+[^(]+(?:\(([^)]+)\))?.*$/i

export function getVendorAdapterMetadata(
  vendor: VendorSlugKey
): VendorAdapterMetadata {
  return VENDOR_METADATA_MAP[vendor]
}

export function resolveUpskyCommissionDeductionPkr(
  supplier?: { upskyCommissionDeductionPkr?: number | null } | null
): number {
  return (
    supplier?.upskyCommissionDeductionPkr ??
    VENDOR_METADATA_MAP.upsky.defaultUpskyDeductionPkr
  )
}

export const MIN_HOTEL_BEDS_BY_ROOM_TYPE: Record<
  "sharing" | "double" | "triple" | "quad" | "quint",
  number
> = {
  sharing: 1,
  double: 2,
  triple: 3,
  quad: 4,
  quint: 5,
}

export function getMinHotelBedsForRoomType(roomType: string): number {
  const normalized = roomType.trim().toLowerCase()
  if (
    normalized === "sharing" ||
    normalized === "double" ||
    normalized === "triple" ||
    normalized === "quad" ||
    normalized === "quint"
  ) {
    return MIN_HOTEL_BEDS_BY_ROOM_TYPE[normalized]
  }
  return 1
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
 * Infant retail markup helper (`CONST-DOM-03` & `CONST-SEO-03`):
 * Returns `0` for null/zero/negative net costs, and guarantees retail infant fare
 * is always strictly greater than `netCostPkr` (`>= +PKR 2,500`).
 */
export function computeVendorInfantRetailPricePkr(
  netCostPkr: number | null | undefined,
  markupMode: MarkupMode | "percentage",
  markupValue: number
): number {
  if (
    netCostPkr === null ||
    netCostPkr === undefined ||
    !Number.isFinite(netCostPkr) ||
    netCostPkr <= 0
  ) {
    return 0
  }
  const safeValue = Number.isFinite(markupValue) ? Math.max(0, markupValue) : 0
  if (markupMode === "percent" || markupMode === "percentage") {
    const bump = Math.max(2500, Math.round((netCostPkr * safeValue) / 100))
    return Math.round(netCostPkr + bump)
  }
  const bump = Math.max(2500, Math.round(safeValue * 0.25))
  return Math.round(netCostPkr + bump)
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

function getTodayPktIsoDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
}

function toIntOrNull(val: number | null | undefined): number | null {
  if (val === null || val === undefined || !Number.isFinite(val) || val <= 0) {
    return null
  }
  return Math.round(val)
}

function chunkArray<T>(items: readonly T[], chunkSize: number): T[][] {
  if (items.length === 0) return []
  const chunks: T[][] = []
  for (let i = 0; i < items.length; i += chunkSize) {
    chunks.push(items.slice(i, i + chunkSize))
  }
  return chunks
}

function clearGlobalFlightMatrixCacheDirect(): void {
  const g = globalThis as {
    __alRamlahFlightMatrixCache?: unknown
    __alRamlahFlightMatrixBuildPromise?: unknown
  }
  g.__alRamlahFlightMatrixCache = undefined
  g.__alRamlahFlightMatrixBuildPromise = undefined
}

export function sanitizeVendorFreeText(input: string): string {
  return input
    .replace(VENDOR_NAME_SCRUB_RE, "")
    .replace(/\(\s*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.)])/g, "$1")
    .trim()
}

export function scrubLegacySyncedLocationNotes(
  raw: string | null | undefined
): string | null {
  if (typeof raw !== "string") return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  const m = SYNCED_VIA_NOTES_RE.exec(trimmed)
  if (m) {
    const road = m[1] ? sanitizeVendorFreeText(m[1]) : ""
    return road || null
  }
  if (/synced\s+via/i.test(trimmed)) {
    const paren = /\(([^)]+)\)/.exec(trimmed)
    const road = paren?.[1] ? sanitizeVendorFreeText(paren[1]) : ""
    return road || null
  }
  const clean = sanitizeVendorFreeText(trimmed)
  return clean || null
}

function buildNeutralIdentityHash(
  supplierId: string,
  vendorExternalRef: string
): string {
  return crypto
    .createHash("sha256")
    .update(`${supplierId}:${vendorExternalRef}`)
    .digest("hex")
}

export function buildNeutralPackageBatchCode(
  supplierId: string,
  vendorExternalRef: string
): string {
  const hash8 = buildNeutralIdentityHash(supplierId, vendorExternalRef)
    .slice(0, 8)
    .toUpperCase()
  return `ART-UF-${hash8}`
}

export function buildNeutralTicketCode(
  supplierId: string,
  vendorExternalRef: string
): string {
  const hash8 = buildNeutralIdentityHash(supplierId, vendorExternalRef)
    .slice(0, 8)
    .toUpperCase()
  return `ART-TK-${hash8}`
}

export function buildNeutralUmrahPackageSlug(
  supplierId: string,
  pkg: Pick<
    AlRamlahVendorSyncPackageV2,
    | "vendorExternalRef"
    | "packageMode"
    | "durationDays"
    | "makkahNights"
    | "madinahNights"
    | "gatewayCode"
    | "airlineIataCode"
    | "outboundFlight"
  >,
  usedSlugs?: Set<string>
): string {
  const digest = buildNeutralIdentityHash(supplierId, pkg.vendorExternalRef)
  const hash6 = digest.slice(0, 6)
  const durationDays = resolveVendorDurationDays(pkg)
  const gatewayInfo = resolveAnyPakistanGatewayCity(pkg.gatewayCode)
  const gatewaySlug =
    gatewayInfo?.slug ?? slugifyVendorSegment(pkg.gatewayCode, 16)
  const flightSlug =
    pkg.packageMode === "land_only"
      ? "land-only"
      : slugifyVendorSegment(
          pkg.outboundFlight?.flightNumber || pkg.airlineIataCode || "flight",
          20
        )
  const depDate =
    pkg.packageMode === "land_only"
      ? "flexible"
      : pkg.outboundFlight?.departureDate || "scheduled"

  const rawBase = `${durationDays}-day-umrah-${gatewaySlug}-${flightSlug}-${depDate}`
  const sanitizedBase = slugifyVendorSegment(
    rawBase.replace(VENDOR_NAME_SCRUB_RE, ""),
    108
  )
  let candidate = `${sanitizedBase}-${hash6}`.slice(0, 120)
  if (usedSlugs) {
    if (usedSlugs.has(candidate)) {
      candidate = `${sanitizedBase}-${digest.slice(0, 10)}`.slice(0, 120)
    }
    let counter = 2
    while (usedSlugs.has(candidate) && counter < 50) {
      candidate = `${sanitizedBase}-${hash6}-${counter}`.slice(0, 120)
      counter += 1
    }
    usedSlugs.add(candidate)
  }
  return candidate
}

export function buildNeutralTicketSlug(
  supplierId: string,
  ticket: Pick<
    AlRamlahVendorSyncTicketV2,
    | "vendorExternalRef"
    | "originCode"
    | "destinationCode"
    | "outboundFlightNumber"
    | "outboundDate"
  >,
  usedSlugs?: Set<string>
): string {
  const digest = buildNeutralIdentityHash(supplierId, ticket.vendorExternalRef)
  const hash6 = digest.slice(0, 6)
  const routeSlug = buildCorridorRouteSlug(
    ticket.originCode,
    ticket.destinationCode
  )
  const flightSlug = slugifyVendorSegment(ticket.outboundFlightNumber, 20)
  const base = slugifyVendorSegment(
    `${routeSlug}-${flightSlug}-${ticket.outboundDate}`,
    108
  )
  let candidate = `${base}-${hash6}`.slice(0, 136)
  if (usedSlugs) {
    if (usedSlugs.has(candidate)) {
      candidate = `${base}-${digest.slice(0, 10)}`.slice(0, 136)
    }
    let counter = 2
    while (usedSlugs.has(candidate) && counter < 50) {
      candidate = `${base}-${hash6}-${counter}`.slice(0, 136)
      counter += 1
    }
    usedSlugs.add(candidate)
  }
  return candidate
}

function buildNeutralPackageTitle(
  pkg: AlRamlahVendorSyncPackageV2,
  resolvedAirlineName: string
): string {
  const durationDays = resolveVendorDurationDays(pkg)
  if (pkg.packageMode === "land_only") {
    return `${durationDays} Days Land-Only Umrah Package (${pkg.makkahNights}N Makkah · ${pkg.madinahNights}N Madinah)`
  }
  const gatewayDef = PAKISTAN_SEED_GATEWAYS[pkg.gatewayCode.toUpperCase()]
  const gatewayInfo = resolveAnyPakistanGatewayCity(pkg.gatewayCode)
  const cityName =
    gatewayInfo?.cityName ?? gatewayDef?.cityName ?? pkg.gatewayCode
  const flightNo = pkg.outboundFlight?.flightNumber?.trim()
  const carrierPart = flightNo
    ? `${resolvedAirlineName} ${flightNo}`
    : resolvedAirlineName
  return `${durationDays} Days Umrah Package from ${cityName} (${carrierPart})`
}

function extractIataFromFlightNumber(
  flightNumber: string | null | undefined
): string | null {
  if (!flightNumber) return null
  const match = /^([A-Z0-9]{2})[-\s]?\d+/i.exec(flightNumber.trim())
  return match?.[1] ? match[1].toUpperCase() : null
}

function resolveCleanAirlineIdentity(
  iataCode: string | null | undefined,
  airlineName: string,
  flightNumber?: string | null
): { iataCode: string | null; name: string } {
  const explicitIata = (iataCode ?? "").trim().toUpperCase()
  const inferredIata =
    explicitIata && /^[A-Z0-9]{2,3}$/.test(explicitIata)
      ? explicitIata
      : extractIataFromFlightNumber(flightNumber)

  const known = inferredIata
    ? KNOWN_AIRLINES_DIRECTORY[inferredIata]
    : undefined
  const cleanRawName = sanitizeVendorFreeText(airlineName)
  const resolvedName =
    known?.name ??
    (cleanRawName && !/land\s*only/i.test(cleanRawName)
      ? cleanRawName
      : "Group Carrier")

  return {
    iataCode:
      inferredIata && /^[A-Z0-9]{2,3}$/.test(inferredIata)
        ? inferredIata
        : null,
    name: resolvedName,
  }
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

export interface ComputeSyncedTotalSeatsParams {
  existingTotalSeats?: number | null
  bookedSeats?: number | null
  previousVendorReportedSeats?: number | null
  nextVendorSeatsAvailable: number
}

export interface SyncedSeatCapacityResult {
  totalSeats: number
  vendorReportedSeats: number
  soldOutByVendor: boolean
}

/**
 * Pure upstream delta seat capacity helper (`Spec 0036`, `AUD-08`):
 * Tracks `vendorReportedSeats` as a baseline so subsequent vendor updates shift
 * `totalSeats` by the true upstream delta without double-counting local `bookedSeats`.
 */
export function computeSyncedTotalSeats(
  params: ComputeSyncedTotalSeatsParams
): SyncedSeatCapacityResult {
  const vendorSeats = Math.max(
    0,
    Math.floor(Number(params.nextVendorSeatsAvailable ?? 0))
  )
  const booked = Math.max(0, Math.floor(Number(params.bookedSeats ?? 0)))

  if (
    params.existingTotalSeats === null ||
    params.existingTotalSeats === undefined
  ) {
    return {
      totalSeats: Math.max(1, booked, vendorSeats),
      vendorReportedSeats: vendorSeats,
      soldOutByVendor: vendorSeats <= 0,
    }
  }

  const existingTotal = Math.max(
    1,
    Math.floor(Number(params.existingTotalSeats))
  )

  if (
    params.previousVendorReportedSeats !== null &&
    params.previousVendorReportedSeats !== undefined
  ) {
    const prevVendor = Math.max(
      0,
      Math.floor(Number(params.previousVendorReportedSeats))
    )
    const delta = vendorSeats - prevVendor
    const rawTotal = existingTotal + delta
    const totalSeats = Math.max(1, booked, rawTotal)
    return {
      totalSeats,
      vendorReportedSeats: vendorSeats,
      soldOutByVendor: vendorSeats <= 0 || totalSeats <= booked,
    }
  }

  const totalSeats =
    booked === 0 ? Math.max(1, vendorSeats) : Math.max(1, booked, existingTotal)
  return {
    totalSeats,
    vendorReportedSeats: vendorSeats,
    soldOutByVendor: vendorSeats <= 0 || totalSeats <= booked,
  }
}

export function computeSyncedInventoryStatus(params: {
  seatCapacity: SyncedSeatCapacityResult
  bookedSeats: number
  currentStatus?: string | null
  departureDateIso?: string | null
  todayPktIso?: string | null
  forceClosed?: boolean
}): "open" | "filling_fast" | "sold_out" | "closed" {
  const safeBooked = Math.max(0, Math.floor(Number(params.bookedSeats ?? 0)))
  if (params.forceClosed || params.currentStatus === "closed") {
    return "closed"
  }
  if (
    params.departureDateIso &&
    params.todayPktIso &&
    params.departureDateIso < params.todayPktIso
  ) {
    return params.seatCapacity.soldOutByVendor && safeBooked > 0
      ? "sold_out"
      : "closed"
  }
  if (params.seatCapacity.soldOutByVendor) {
    return "sold_out"
  }
  return computeInventorySeatStatus({
    totalSeats: params.seatCapacity.totalSeats,
    bookedSeats: safeBooked,
    currentStatus: params.currentStatus,
    preserveClosed: true,
  })
}

interface ExistingSyncMeta {
  id: string
  vendorExternalRef: string
  status: "staged" | "published" | "dismissed"
  publishedPackageId: string | null
  publishedDepartureId: string | null
  publishedTicketId: string | null
}

interface PackageOptionRateSource {
  optionRef: string
  makkahHotel: AlRamlahVendorSyncHotelV2
  madinahHotel: AlRamlahVendorSyncHotelV2 | null
  trueNetPkr: AlRamlahVendorSyncPackageV2["trueNetPkr"]
}

type VendorSyncItemInsertRow = typeof schema.vendorSyncItems.$inferInsert

function lowestPositiveTrueNet(
  net: AlRamlahVendorSyncPackageV2["trueNetPkr"]
): number {
  const candidates = [
    net.sharing,
    net.quint,
    net.quad,
    net.triple,
    net.double,
  ].filter(
    (n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0
  )
  return candidates.length > 0
    ? Math.min(...candidates)
    : Number.MAX_SAFE_INTEGER
}

function pickCheapestPositiveOptionForPackage(
  pkg: AlRamlahVendorSyncPackageV2
): PackageOptionRateSource {
  const candidates: PackageOptionRateSource[] = [
    {
      optionRef: pkg.vendorExternalRef,
      makkahHotel: pkg.makkahHotel,
      madinahHotel: pkg.madinahHotel,
      trueNetPkr: pkg.trueNetPkr,
    },
    ...(pkg.hotelOptions ?? []).map((opt) => ({
      optionRef: opt.optionRef,
      makkahHotel: opt.makkahHotel,
      madinahHotel: opt.madinahHotel,
      trueNetPkr: opt.trueNetPkr,
    })),
  ]

  let best = candidates[0]!
  let bestScore = lowestPositiveTrueNet(best.trueNetPkr)
  for (let i = 1; i < candidates.length; i += 1) {
    const candidate = candidates[i]!
    const score = lowestPositiveTrueNet(candidate.trueNetPkr)
    if (score < bestScore) {
      best = candidate
      bestScore = score
    }
  }
  return best
}

async function seedMissingCitiesAndAirlinesTx(
  tx: TransactionClient,
  packages: readonly AlRamlahVendorSyncPackageV2[],
  tickets: readonly AlRamlahVendorSyncTicketV2[],
  existingCityMap: Map<string, typeof schema.departureCities.$inferSelect>,
  existingAirlineByCode: Map<string, typeof schema.airlines.$inferSelect>,
  existingAirlineByName: Map<string, typeof schema.airlines.$inferSelect>
): Promise<{ seededCities: number; seededAirlines: number }> {
  const now = new Date()
  const citiesToInsert: Array<typeof schema.departureCities.$inferInsert> = []
  const seenNewCities = new Set<string>()

  const considerGatewayCode = (rawCode: string | null | undefined): void => {
    const code = (rawCode ?? "").trim().toUpperCase()
    if (!code || existingCityMap.has(code) || seenNewCities.has(code)) return
    const def = PAKISTAN_SEED_GATEWAYS[code]
    if (!def) return
    seenNewCities.add(code)
    citiesToInsert.push({
      id: crypto.randomUUID(),
      cityName: def.cityName,
      airportCode: def.airportCode,
      airportName: def.airportName,
      isActive: true,
      sortOrder: def.sortOrder,
      createdAt: now,
      updatedAt: now,
    })
  }

  for (const pkg of packages) {
    if (pkg.packageMode === "with_flight") {
      considerGatewayCode(pkg.gatewayCode)
    }
  }
  for (const tkt of tickets) {
    considerGatewayCode(tkt.originCode)
  }

  if (citiesToInsert.length > 0) {
    for (const batch of chunkArray(citiesToInsert, BULK_INSERT_CHUNK_SIZE)) {
      await tx
        .insert(schema.departureCities)
        .values(batch)
        .onConflictDoUpdate({
          target: schema.departureCities.airportCode,
          set: { updatedAt: now },
        })
    }
    const refreshedCities = await tx.select().from(schema.departureCities)
    for (const c of refreshedCities) {
      existingCityMap.set(c.airportCode.trim().toUpperCase(), c)
    }
  }

  const airlinesToInsert: Array<typeof schema.airlines.$inferInsert> = []
  const seenNewAirlines = new Set<string>()

  const considerAirline = (
    iataRaw: string | null | undefined,
    nameRaw: string,
    flightNo?: string | null
  ): void => {
    const resolved = resolveCleanAirlineIdentity(iataRaw, nameRaw, flightNo)
    if (!resolved.iataCode) return
    if (
      existingAirlineByCode.has(resolved.iataCode) ||
      seenNewAirlines.has(resolved.iataCode)
    ) {
      return
    }
    seenNewAirlines.add(resolved.iataCode)
    const dirDef = KNOWN_AIRLINES_DIRECTORY[resolved.iataCode]
    airlinesToInsert.push({
      id: crypto.randomUUID(),
      name: dirDef?.name ?? resolved.name,
      iataCode: resolved.iataCode,
      logoUrl: null,
      isDirectAvailable: dirDef?.isDirectAvailable ?? true,
      isConnectingAvailable: dirDef?.isConnectingAvailable ?? true,
      isActive: true,
      sortOrder: dirDef?.sortOrder ?? 50,
      createdAt: now,
      updatedAt: now,
    })
  }

  for (const pkg of packages) {
    if (pkg.packageMode === "with_flight") {
      considerAirline(
        pkg.airlineIataCode,
        pkg.airlineName,
        pkg.outboundFlight?.flightNumber
      )
    }
  }
  for (const tkt of tickets) {
    considerAirline(
      tkt.airlineIataCode,
      tkt.airlineName,
      tkt.outboundFlightNumber
    )
  }

  if (airlinesToInsert.length > 0) {
    for (const batch of chunkArray(airlinesToInsert, BULK_INSERT_CHUNK_SIZE)) {
      await tx
        .insert(schema.airlines)
        .values(batch)
        .onConflictDoUpdate({
          target: schema.airlines.iataCode,
          set: { updatedAt: now },
        })
    }
    const refreshedAirlines = await tx.select().from(schema.airlines)
    for (const a of refreshedAirlines) {
      existingAirlineByCode.set(a.iataCode.trim().toUpperCase(), a)
      existingAirlineByName.set(a.name.trim().toLowerCase(), a)
    }
  }

  return {
    seededCities: citiesToInsert.length,
    seededAirlines: airlinesToInsert.length,
  }
}

async function bulkUpsertVendorSyncItemsTx(
  tx: TransactionClient,
  rows: readonly VendorSyncItemInsertRow[]
): Promise<void> {
  if (rows.length === 0) return

  // Deduplicate by (supplierId, vendorExternalRef) so PostgreSQL ON CONFLICT DO UPDATE never sees duplicates in one batch
  const dedupedByKey = new Map<string, VendorSyncItemInsertRow>()
  for (const row of rows) {
    dedupedByKey.set(`${row.supplierId}::${row.vendorExternalRef}`, row)
  }

  for (const batch of chunkArray(
    Array.from(dedupedByKey.values()),
    VENDOR_SYNC_UPSERT_CHUNK_SIZE
  )) {
    await tx
      .insert(schema.vendorSyncItems)
      .values(batch)
      .onConflictDoUpdate({
        target: [
          schema.vendorSyncItems.supplierId,
          schema.vendorSyncItems.vendorExternalRef,
        ],
        set: {
          itemKind: sql`excluded.item_kind`,
          flightGroupKey: sql`excluded.flight_group_key`,
          upstreamSource: sql`excluded.upstream_source`,
          payloadJson: sql`excluded.payload_json`,
          status: sql`excluded.status`,
          publishedPackageId: sql`excluded.published_package_id`,
          publishedDepartureId: sql`excluded.published_departure_id`,
          publishedTicketId: sql`excluded.published_ticket_id`,
          lastSyncedAt: sql`excluded.last_synced_at`,
          updatedAt: sql`excluded.updated_at`,
        },
      })
  }
}

interface PackageBulkUpdatePayload {
  id: string
  title: string
  slug: string
  tier: PackageTier
  packageMode: "with_flight" | "land_only"
  durationDays: number
  makkahNights: number
  madinahNights: number
  airlineId: string | null
  makkahHotelNameSnapshot: string | null
  makkahDistanceMeters: number | null
  makkahStars: number | null
  makkahIsShuttle: boolean
  madinahHotelNameSnapshot: string | null
  madinahDistanceMeters: number | null
  madinahStars: number | null
  madinahIsShuttle: boolean
  includesVisa: boolean
  includesTransport: boolean
  includesZiyarat: boolean
  sharingPricePkr: number
  quintPricePkr: number
  quadPricePkr: number
  triplePricePkr: number
  doublePricePkr: number
  childWithoutBedPricePkr: number
  infantPricePkr: number
  netSharingPkr: number | null
  netQuintPkr: number | null
  netQuadPkr: number | null
  netTriplePkr: number | null
  netDoublePkr: number | null
  netChildWithoutBedPkr: number | null
  netInfantPkr: number | null
  highlights: string[]
  isActive: boolean
}

interface DepartureBulkUpdatePayload {
  id: string
  batchCode: string
  departureCityId: string
  departureDate: string
  returnDate: string
  totalSeats: number
  vendorReportedSeats: number
  status: "open" | "filling_fast" | "sold_out" | "closed"
  outboundFlightNumber: string | null
  returnFlightNumber: string | null
  flightScheduleSummary: string | null
  routingNote: string | null
  baggageAllowance: string | null
}

interface TicketBulkUpdatePayload {
  id: string
  slug: string
  ticketCode: string
  category: GroupTicketCategory
  isRoundTrip: boolean
  departureCityId: string | null
  originCode: string
  destinationCode: string
  sector: string
  airlineId: string | null
  airlineNameSnapshot: string
  outboundFlightNumber: string
  outboundDate: string
  outboundTime: string | null
  returnFlightNumber: string | null
  returnDate: string | null
  returnTime: string | null
  baggageAllowance: string | null
  mealIncluded: boolean
  totalSeats: number
  vendorReportedSeats: number
  status: "open" | "filling_fast" | "sold_out" | "closed"
  adultPricePkr: number
  childPricePkr: number
  infantPricePkr: number
  netAdultPkr: number
  netChildPkr: number | null
  netInfantPkr: number | null
  upstreamSource: string | null
  isActive: boolean
}

async function applyAutoPublishPackageUpdatesTx(
  tx: TransactionClient,
  rows: readonly PackageBulkUpdatePayload[],
  now: Date
): Promise<void> {
  if (rows.length === 0) return
  if (rows.length <= 5) {
    for (const r of rows) {
      await tx
        .update(schema.groupPackages)
        .set({
          title: r.title,
          slug: r.slug,
          tier: r.tier,
          packageMode: r.packageMode,
          durationDays: r.durationDays,
          makkahNights: r.makkahNights,
          madinahNights: r.madinahNights,
          airlineId: r.airlineId,
          makkahHotelNameSnapshot: r.makkahHotelNameSnapshot,
          makkahDistanceMeters: r.makkahDistanceMeters,
          makkahStars: r.makkahStars,
          makkahIsShuttle: r.makkahIsShuttle,
          madinahHotelNameSnapshot: r.madinahHotelNameSnapshot,
          madinahDistanceMeters: r.madinahDistanceMeters,
          madinahStars: r.madinahStars,
          madinahIsShuttle: r.madinahIsShuttle,
          includesVisa: r.includesVisa,
          includesTransport: r.includesTransport,
          includesZiyarat: r.includesZiyarat,
          sharingPricePkr: r.sharingPricePkr,
          quintPricePkr: r.quintPricePkr,
          quadPricePkr: r.quadPricePkr,
          triplePricePkr: r.triplePricePkr,
          doublePricePkr: r.doublePricePkr,
          childWithoutBedPricePkr: r.childWithoutBedPricePkr,
          infantPricePkr: r.infantPricePkr,
          netSharingPkr: r.netSharingPkr,
          netQuintPkr: r.netQuintPkr,
          netQuadPkr: r.netQuadPkr,
          netTriplePkr: r.netTriplePkr,
          netDoublePkr: r.netDoublePkr,
          netChildWithoutBedPkr: r.netChildWithoutBedPkr,
          netInfantPkr: r.netInfantPkr,
          multiHotelOptions: [],
          highlights: r.highlights,
          isActive: r.isActive,
          lastSyncedAt: now,
          updatedAt: now,
        })
        .where(eq(schema.groupPackages.id, r.id))
    }
    return
  }

  const nowIso = now.toISOString()
  for (const batch of chunkArray(rows, BULK_UPDATE_CHUNK_SIZE)) {
    const valuesSql = sql.join(
      batch.map(
        (r) => sql`(
          ${r.id}::uuid,
          ${r.title}::text,
          ${r.slug}::text,
          ${r.tier}::package_tier,
          ${r.packageMode}::umrah_package_mode,
          ${r.durationDays}::integer,
          ${r.makkahNights}::integer,
          ${r.madinahNights}::integer,
          ${r.airlineId}::uuid,
          ${r.makkahHotelNameSnapshot}::text,
          ${r.makkahDistanceMeters}::integer,
          ${r.makkahStars}::integer,
          ${r.makkahIsShuttle}::boolean,
          ${r.madinahHotelNameSnapshot}::text,
          ${r.madinahDistanceMeters}::integer,
          ${r.madinahStars}::integer,
          ${r.madinahIsShuttle}::boolean,
          ${r.includesVisa}::boolean,
          ${r.includesTransport}::boolean,
          ${r.includesZiyarat}::boolean,
          ${r.sharingPricePkr}::bigint,
          ${r.quintPricePkr}::bigint,
          ${r.quadPricePkr}::bigint,
          ${r.triplePricePkr}::bigint,
          ${r.doublePricePkr}::bigint,
          ${r.childWithoutBedPricePkr}::bigint,
          ${r.infantPricePkr}::bigint,
          ${r.netSharingPkr}::bigint,
          ${r.netQuintPkr}::bigint,
          ${r.netQuadPkr}::bigint,
          ${r.netTriplePkr}::bigint,
          ${r.netDoublePkr}::bigint,
          ${r.netChildWithoutBedPkr}::bigint,
          ${r.netInfantPkr}::bigint,
          ${JSON.stringify(r.highlights)}::jsonb,
          ${r.isActive}::boolean
        )`
      ),
      sql`, `
    )

    await tx.execute(sql`
      UPDATE group_packages AS gp
      SET
        title = v.title,
        slug = v.slug,
        tier = v.tier,
        package_mode = v.package_mode,
        duration_days = v.duration_days,
        makkah_nights = v.makkah_nights,
        madinah_nights = v.madinah_nights,
        airline_id = v.airline_id,
        makkah_hotel_name_snapshot = v.makkah_hotel_name_snapshot,
        makkah_distance_meters = v.makkah_distance_meters,
        makkah_stars = v.makkah_stars,
        makkah_is_shuttle = v.makkah_is_shuttle,
        madinah_hotel_name_snapshot = v.madinah_hotel_name_snapshot,
        madinah_distance_meters = v.madinah_distance_meters,
        madinah_stars = v.madinah_stars,
        madinah_is_shuttle = v.madinah_is_shuttle,
        includes_visa = v.includes_visa,
        includes_transport = v.includes_transport,
        includes_ziyarat = v.includes_ziyarat,
        sharing_price_pkr = v.sharing_price_pkr,
        quint_price_pkr = v.quint_price_pkr,
        quad_price_pkr = v.quad_price_pkr,
        triple_price_pkr = v.triple_price_pkr,
        double_price_pkr = v.double_price_pkr,
        child_without_bed_price_pkr = v.child_without_bed_price_pkr,
        infant_price_pkr = v.infant_price_pkr,
        net_sharing_pkr = v.net_sharing_pkr,
        net_quint_pkr = v.net_quint_pkr,
        net_quad_pkr = v.net_quad_pkr,
        net_triple_pkr = v.net_triple_pkr,
        net_double_pkr = v.net_double_pkr,
        net_child_without_bed_pkr = v.net_child_without_bed_pkr,
        net_infant_pkr = v.net_infant_pkr,
        multi_hotel_options = '[]'::jsonb,
        highlights = v.highlights,
        is_active = v.is_active,
        last_synced_at = ${nowIso}::timestamptz,
        updated_at = ${nowIso}::timestamptz
      FROM (VALUES ${valuesSql}) AS v(
        id, title, slug, tier, package_mode, duration_days, makkah_nights, madinah_nights,
        airline_id, makkah_hotel_name_snapshot, makkah_distance_meters, makkah_stars, makkah_is_shuttle,
        madinah_hotel_name_snapshot, madinah_distance_meters, madinah_stars, madinah_is_shuttle,
        includes_visa, includes_transport, includes_ziyarat,
        sharing_price_pkr, quint_price_pkr, quad_price_pkr, triple_price_pkr, double_price_pkr,
        child_without_bed_price_pkr, infant_price_pkr,
        net_sharing_pkr, net_quint_pkr, net_quad_pkr, net_triple_pkr, net_double_pkr,
        net_child_without_bed_pkr, net_infant_pkr, highlights, is_active
      )
      WHERE gp.id = v.id
    `)
  }
}

async function applyAutoPublishDepartureUpdatesTx(
  tx: TransactionClient,
  rows: readonly DepartureBulkUpdatePayload[],
  now: Date
): Promise<void> {
  if (rows.length === 0) return
  if (rows.length <= 5) {
    for (const r of rows) {
      await tx
        .update(schema.groupDepartures)
        .set({
          batchCode: r.batchCode,
          departureCityId: r.departureCityId,
          departureDate: r.departureDate,
          returnDate: r.returnDate,
          totalSeats: r.totalSeats,
          vendorReportedSeats: r.vendorReportedSeats,
          status: r.status,
          outboundFlightNumber: r.outboundFlightNumber,
          returnFlightNumber: r.returnFlightNumber,
          flightScheduleSummary: r.flightScheduleSummary,
          routingNote: r.routingNote,
          baggageAllowance: r.baggageAllowance,
          lastSyncedAt: now,
          updatedAt: now,
        })
        .where(eq(schema.groupDepartures.id, r.id))
    }
    return
  }

  const nowIso = now.toISOString()
  for (const batch of chunkArray(rows, BULK_UPDATE_CHUNK_SIZE)) {
    const valuesSql = sql.join(
      batch.map(
        (r) => sql`(
          ${r.id}::uuid,
          ${r.batchCode}::varchar,
          ${r.departureCityId}::uuid,
          ${r.departureDate}::date,
          ${r.returnDate}::date,
          ${r.totalSeats}::integer,
          ${r.vendorReportedSeats}::integer,
          ${r.status}::group_departure_status,
          ${r.outboundFlightNumber}::text,
          ${r.returnFlightNumber}::text,
          ${r.flightScheduleSummary}::text,
          ${r.routingNote}::text,
          ${r.baggageAllowance}::text
        )`
      ),
      sql`, `
    )

    await tx.execute(sql`
      UPDATE group_departures AS gd
      SET
        batch_code = v.batch_code,
        departure_city_id = v.departure_city_id,
        departure_date = v.departure_date,
        return_date = v.return_date,
        total_seats = v.total_seats,
        vendor_reported_seats = v.vendor_reported_seats,
        status = v.status,
        outbound_flight_number = v.outbound_flight_number,
        return_flight_number = v.return_flight_number,
        flight_schedule_summary = v.flight_schedule_summary,
        routing_note = v.routing_note,
        baggage_allowance = v.baggage_allowance,
        last_synced_at = ${nowIso}::timestamptz,
        updated_at = ${nowIso}::timestamptz
      FROM (VALUES ${valuesSql}) AS v(
        id, batch_code, departure_city_id, departure_date, return_date,
        total_seats, vendor_reported_seats, status, outbound_flight_number, return_flight_number,
        flight_schedule_summary, routing_note, baggage_allowance
      )
      WHERE gd.id = v.id
    `)
  }
}

async function applyAutoPublishTicketUpdatesTx(
  tx: TransactionClient,
  rows: readonly TicketBulkUpdatePayload[],
  now: Date
): Promise<void> {
  if (rows.length === 0) return
  if (rows.length <= 5) {
    for (const r of rows) {
      await tx
        .update(schema.groupTickets)
        .set({
          slug: r.slug,
          ticketCode: r.ticketCode,
          category: r.category,
          isRoundTrip: r.isRoundTrip,
          departureCityId: r.departureCityId,
          originCode: r.originCode,
          destinationCode: r.destinationCode,
          sector: r.sector,
          airlineId: r.airlineId,
          airlineNameSnapshot: r.airlineNameSnapshot,
          outboundFlightNumber: r.outboundFlightNumber,
          outboundDate: r.outboundDate,
          outboundTime: r.outboundTime,
          returnFlightNumber: r.returnFlightNumber,
          returnDate: r.returnDate,
          returnTime: r.returnTime,
          baggageAllowance: r.baggageAllowance,
          mealIncluded: r.mealIncluded,
          totalSeats: r.totalSeats,
          vendorReportedSeats: r.vendorReportedSeats,
          status: r.status,
          adultPricePkr: r.adultPricePkr,
          childPricePkr: r.childPricePkr,
          infantPricePkr: r.infantPricePkr,
          netAdultPkr: r.netAdultPkr,
          netChildPkr: r.netChildPkr,
          netInfantPkr: r.netInfantPkr,
          upstreamSource: r.upstreamSource,
          isActive: r.isActive,
          lastSyncedAt: now,
          updatedAt: now,
        })
        .where(eq(schema.groupTickets.id, r.id))
    }
    return
  }

  const nowIso = now.toISOString()
  for (const batch of chunkArray(rows, BULK_UPDATE_CHUNK_SIZE)) {
    const valuesSql = sql.join(
      batch.map(
        (r) => sql`(
          ${r.id}::uuid,
          ${r.slug}::text,
          ${r.ticketCode}::varchar,
          ${r.category}::group_ticket_category,
          ${r.isRoundTrip}::boolean,
          ${r.departureCityId}::uuid,
          ${r.originCode}::varchar,
          ${r.destinationCode}::varchar,
          ${r.sector}::varchar,
          ${r.airlineId}::uuid,
          ${r.airlineNameSnapshot}::text,
          ${r.outboundFlightNumber}::varchar,
          ${r.outboundDate}::date,
          ${r.outboundTime}::varchar,
          ${r.returnFlightNumber}::varchar,
          ${r.returnDate}::date,
          ${r.returnTime}::varchar,
          ${r.baggageAllowance}::text,
          ${r.mealIncluded}::boolean,
          ${r.totalSeats}::integer,
          ${r.vendorReportedSeats}::integer,
          ${r.status}::group_departure_status,
          ${r.adultPricePkr}::bigint,
          ${r.childPricePkr}::bigint,
          ${r.infantPricePkr}::bigint,
          ${r.netAdultPkr}::bigint,
          ${r.netChildPkr}::bigint,
          ${r.netInfantPkr}::bigint,
          ${r.upstreamSource}::varchar,
          ${r.isActive}::boolean
        )`
      ),
      sql`, `
    )

    await tx.execute(sql`
      UPDATE group_tickets AS gt
      SET
        slug = v.slug,
        ticket_code = v.ticket_code,
        category = v.category,
        is_round_trip = v.is_round_trip,
        departure_city_id = v.departure_city_id,
        origin_code = v.origin_code,
        destination_code = v.destination_code,
        sector = v.sector,
        airline_id = v.airline_id,
        airline_name_snapshot = v.airline_name_snapshot,
        outbound_flight_number = v.outbound_flight_number,
        outbound_date = v.outbound_date,
        outbound_time = v.outbound_time,
        return_flight_number = v.return_flight_number,
        return_date = v.return_date,
        return_time = v.return_time,
        baggage_allowance = v.baggage_allowance,
        meal_included = v.meal_included,
        total_seats = v.total_seats,
        vendor_reported_seats = v.vendor_reported_seats,
        status = v.status,
        adult_price_pkr = v.adult_price_pkr,
        child_price_pkr = v.child_price_pkr,
        infant_price_pkr = v.infant_price_pkr,
        net_adult_pkr = v.net_adult_pkr,
        net_child_pkr = v.net_child_pkr,
        net_infant_pkr = v.net_infant_pkr,
        upstream_source = v.upstream_source,
        is_active = v.is_active,
        last_synced_at = ${nowIso}::timestamptz,
        updated_at = ${nowIso}::timestamptz
      FROM (VALUES ${valuesSql}) AS v(
        id, slug, ticket_code, category, is_round_trip, departure_city_id,
        origin_code, destination_code, sector, airline_id, airline_name_snapshot,
        outbound_flight_number, outbound_date, outbound_time,
        return_flight_number, return_date, return_time,
        baggage_allowance, meal_included, total_seats, vendor_reported_seats, status,
        adult_price_pkr, child_price_pkr, infant_price_pkr,
        net_adult_pkr, net_child_pkr, net_infant_pkr, upstream_source, is_active
      )
      WHERE gt.id = v.id
    `)
  }
}

async function autoUpdateDepartureFromPrefetchTx(
  tx: TransactionClient,
  depsByPackageId: ReadonlyMap<
    string,
    Array<typeof schema.groupDepartures.$inferSelect>
  >,
  packageId: string,
  candidateRefs: ReadonlySet<string>,
  seatsAvailable: number,
  departureDateIso: string | null | undefined,
  todayPktIso: string,
  now: Date,
  isPackageActive = true
): Promise<string | null> {
  const deps = depsByPackageId.get(packageId) ?? []
  const matchingDep =
    deps.find(
      (d) =>
        d.vendorExternalRef !== null && candidateRefs.has(d.vendorExternalRef)
    ) ?? (deps.length === 1 ? deps[0] : undefined)

  if (!matchingDep) {
    return null
  }

  const seatCapacity = computeSyncedTotalSeats({
    existingTotalSeats: matchingDep.totalSeats,
    bookedSeats: matchingDep.bookedSeats,
    previousVendorReportedSeats: matchingDep.vendorReportedSeats,
    nextVendorSeatsAvailable: seatsAvailable,
  })
  const nextStatus = computeSyncedInventoryStatus({
    seatCapacity,
    bookedSeats: matchingDep.bookedSeats,
    currentStatus: matchingDep.status,
    departureDateIso: departureDateIso ?? matchingDep.departureDate,
    todayPktIso,
    forceClosed: !isPackageActive,
  })

  await tx
    .update(schema.groupDepartures)
    .set({
      totalSeats: seatCapacity.totalSeats,
      vendorReportedSeats: seatCapacity.vendorReportedSeats,
      status: nextStatus,
      lastSyncedAt: now,
      updatedAt: now,
    })
    .where(eq(schema.groupDepartures.id, matchingDep.id))

  return matchingDep.id
}

async function syncCalculatorCatalogHotelsTx(
  tx: TransactionClient,
  _meta: VendorAdapterMetadata,
  catalog: AlRamlahVendorSyncPayloadV2["calculatorCatalog"]
): Promise<number> {
  const incomingHotels = catalog?.hotels ?? []
  if (incomingHotels.length === 0) {
    return 0
  }

  const existingHotels = await tx
    .select({
      id: schema.hotels.id,
      name: schema.hotels.name,
      city: schema.hotels.city,
      distanceMeters: schema.hotels.distanceMeters,
      starRating: schema.hotels.starRating,
    })
    .from(schema.hotels)

  const seenHotelKeys = new Set<string>(
    existingHotels.map((h) => `${h.city}::${h.name.trim().toLowerCase()}`)
  )

  const hotelsToInsert: Array<typeof schema.hotels.$inferInsert> = []
  for (const h of incomingHotels) {
    const cleanName = sanitizeVendorFreeText(h.name)
    if (!cleanName) continue
    const key = `${h.city}::${cleanName.toLowerCase()}`
    if (seenHotelKeys.has(key)) {
      continue
    }
    seenHotelKeys.add(key)

    const cleanRoad = h.road ? sanitizeVendorFreeText(h.road) : ""
    hotelsToInsert.push({
      name: cleanName,
      city: h.city,
      starRating: normalizeHotelStarRating(h.stars) ?? (h.isShuttle ? 3 : 4),
      distanceMeters: Math.max(
        0,
        Math.round(h.distanceMeters ?? (h.isShuttle ? 1500 : 500))
      ),
      distanceLabel: formatVendorHotelDistanceLabel(
        h.distanceMeters,
        h.isShuttle,
        cleanRoad || null
      ),
      accessType: h.isShuttle ? "shuttle" : "walking",
      imageUrl: "",
      locationNotes: cleanRoad || null,
      isActive: true,
    })
  }

  for (const batch of chunkArray(hotelsToInsert, HOTEL_INSERT_CHUNK_SIZE)) {
    await tx.insert(schema.hotels).values(batch)
  }

  return hotelsToInsert.length
}

/**
 * Ingests a validated `al-ramlah-vendor-sync/v2` payload idempotently inside a PostgreSQL transaction (`Spec 0032`):
 * - Auto-seeds missing Pakistan `departure_cities` and `airlines` once per transaction.
 * - Auto-publishes every non-dismissed synced flight group (`group_packages` + `group_departures`, keeping
 *   `multiHotelOptions: []` while the 512+ hotel matrix lives in `vendor_sync_items.payloadJson.hotelOptions`)
 *   and every non-dismissed synced ticket (`group_tickets`) with neutral `ART-*` codes & vendor-free slugs.
 * - Preserves curated multi-hotel packages and existing `"On Request"` (`0` / `null`) pricing invariants (`CONST-DOM-03`).
 * - Executes DB writes in batched/chunked operations (zero N+1 roundtrips).
 */
export async function ingestVendorSyncPayloadTx(
  tx: TransactionClient,
  payload: AlRamlahVendorSyncPayloadV2,
  options?: { autoPublish?: boolean }
): Promise<VendorSyncIngestionSummary> {
  const autoPublish = options?.autoPublish !== false
  const meta = getVendorAdapterMetadata(payload.vendor)
  const supplier = await ensureSupplierForVendorTx(tx, meta)
  const now = new Date()
  const todayPktIso = getTodayPktIsoDate()

  // 1. Prefetch existing sync items, reference catalogs, group packages, departures, and tickets
  const hasPackages = payload.packages.length > 0
  const hasTickets = payload.tickets.length > 0

  const [
    existingSyncRows,
    existingCitiesRows,
    existingAirlinesRows,
    existingGroupPackages,
    existingTickets,
  ] = await Promise.all([
    hasPackages || hasTickets
      ? tx
          .select({
            id: schema.vendorSyncItems.id,
            vendorExternalRef: schema.vendorSyncItems.vendorExternalRef,
            status: schema.vendorSyncItems.status,
            publishedPackageId: schema.vendorSyncItems.publishedPackageId,
            publishedDepartureId: schema.vendorSyncItems.publishedDepartureId,
            publishedTicketId: schema.vendorSyncItems.publishedTicketId,
          })
          .from(schema.vendorSyncItems)
          .where(eq(schema.vendorSyncItems.supplierId, supplier.id))
      : Promise.resolve([]),
    autoPublish && (hasPackages || hasTickets)
      ? tx.select().from(schema.departureCities)
      : Promise.resolve([]),
    autoPublish && (hasPackages || hasTickets)
      ? tx.select().from(schema.airlines)
      : Promise.resolve([]),
    hasPackages
      ? tx
          .select()
          .from(schema.groupPackages)
          .where(eq(schema.groupPackages.supplierId, supplier.id))
      : Promise.resolve([]),
    hasTickets
      ? tx
          .select()
          .from(schema.groupTickets)
          .where(eq(schema.groupTickets.supplierId, supplier.id))
      : Promise.resolve([]),
  ])

  const existingSyncMap = new Map<string, ExistingSyncMeta>()
  for (const row of existingSyncRows) {
    existingSyncMap.set(row.vendorExternalRef, row)
  }

  const cityByCode = new Map<
    string,
    typeof schema.departureCities.$inferSelect
  >()
  for (const c of existingCitiesRows) {
    cityByCode.set(c.airportCode.trim().toUpperCase(), c)
  }

  const airlineByCode = new Map<string, typeof schema.airlines.$inferSelect>()
  const airlineByNameLower = new Map<
    string,
    typeof schema.airlines.$inferSelect
  >()
  for (const a of existingAirlinesRows) {
    airlineByCode.set(a.iataCode.trim().toUpperCase(), a)
    airlineByNameLower.set(a.name.trim().toLowerCase(), a)
  }

  // Deduplicate incoming payloads
  const dedupedPackagesMap = new Map<string, AlRamlahVendorSyncPackageV2>()
  for (const pkg of payload.packages) {
    dedupedPackagesMap.set(pkg.vendorExternalRef, pkg)
  }
  const dedupedTicketsMap = new Map<string, AlRamlahVendorSyncTicketV2>()
  for (const ticket of payload.tickets) {
    dedupedTicketsMap.set(ticket.vendorExternalRef, ticket)
  }

  const dedupedPackages = Array.from(dedupedPackagesMap.values())
  const dedupedTickets = Array.from(dedupedTicketsMap.values())

  // Seed missing Pakistan departure cities & airlines when auto-publishing
  const { seededCities, seededAirlines } = autoPublish
    ? await seedMissingCitiesAndAirlinesTx(
        tx,
        dedupedPackages,
        dedupedTickets,
        cityByCode,
        airlineByCode,
        airlineByNameLower
      )
    : { seededCities: 0, seededAirlines: 0 }

  const existingPackageIds = existingGroupPackages.map((gp) => gp.id)
  const existingDepartures =
    existingPackageIds.length > 0
      ? await tx
          .select()
          .from(schema.groupDepartures)
          .where(inArray(schema.groupDepartures.packageId, existingPackageIds))
      : []

  const packageById = new Map<
    string,
    typeof schema.groupPackages.$inferSelect
  >()
  const packageByPrimaryRef = new Map<
    string,
    Array<typeof schema.groupPackages.$inferSelect>
  >()
  const packagesByOptionRef = new Map<
    string,
    Array<typeof schema.groupPackages.$inferSelect>
  >()
  const usedPackageSlugs = new Set<string>()
  for (const gp of existingGroupPackages) {
    packageById.set(gp.id, gp)
    usedPackageSlugs.add(gp.slug)
    if (gp.vendorExternalRef) {
      const list = packageByPrimaryRef.get(gp.vendorExternalRef) ?? []
      list.push(gp)
      packageByPrimaryRef.set(gp.vendorExternalRef, list)
    }
    for (const opt of gp.multiHotelOptions ?? []) {
      if (opt.vendorExternalRef) {
        const list = packagesByOptionRef.get(opt.vendorExternalRef) ?? []
        list.push(gp)
        packagesByOptionRef.set(opt.vendorExternalRef, list)
      }
    }
  }

  const departuresByPackageId = new Map<
    string,
    Array<typeof schema.groupDepartures.$inferSelect>
  >()
  const usedBatchCodes = new Set<string>()
  for (const dep of existingDepartures) {
    usedBatchCodes.add(dep.batchCode)
    const list = departuresByPackageId.get(dep.packageId) ?? []
    list.push(dep)
    departuresByPackageId.set(dep.packageId, list)
  }

  const publishedTicketByRef = new Map<
    string,
    typeof schema.groupTickets.$inferSelect
  >()
  const publishedTicketById = new Map<
    string,
    typeof schema.groupTickets.$inferSelect
  >()
  const usedTicketSlugs = new Set<string>()
  const usedTicketCodes = new Set<string>()
  for (const tkt of existingTickets) {
    publishedTicketById.set(tkt.id, tkt)
    usedTicketSlugs.add(tkt.slug)
    usedTicketCodes.add(tkt.ticketCode)
    if (tkt.vendorExternalRef) {
      publishedTicketByRef.set(tkt.vendorExternalRef, tkt)
    }
  }

  const fallbackCityId =
    cityByCode.get("LHE")?.id ?? Array.from(cityByCode.values())[0]?.id ?? null

  let stagedPackages = 0
  let stagedPackageOptions = 0
  let autoUpdatedPackages = 0
  let autoPublishedPackages = 0
  let stagedTickets = 0
  let autoUpdatedTickets = 0
  let autoPublishedTickets = 0

  const syncRowsToUpsert: VendorSyncItemInsertRow[] = []
  const newPackagesToInsert: Array<typeof schema.groupPackages.$inferInsert> =
    []
  const packagesToBulkUpdate: PackageBulkUpdatePayload[] = []
  const newDeparturesToInsert: Array<
    typeof schema.groupDepartures.$inferInsert
  > = []
  const departuresToBulkUpdate: DepartureBulkUpdatePayload[] = []
  const newTicketsToInsert: Array<typeof schema.groupTickets.$inferInsert> = []
  const ticketsToBulkUpdate: TicketBulkUpdatePayload[] = []

  for (const pkg of dedupedPackages) {
    const existingSync = existingSyncMap.get(pkg.vendorExternalRef)

    // Map every selectable optionRef inside this package (primary ref + matrix hotelOptions)
    const optionByRef = new Map<string, PackageOptionRateSource>()
    optionByRef.set(pkg.vendorExternalRef, {
      optionRef: pkg.vendorExternalRef,
      makkahHotel: pkg.makkahHotel,
      madinahHotel: pkg.madinahHotel,
      trueNetPkr: pkg.trueNetPkr,
    })
    for (const opt of pkg.hotelOptions ?? []) {
      optionByRef.set(opt.optionRef, {
        optionRef: opt.optionRef,
        makkahHotel: opt.makkahHotel,
        madinahHotel: opt.madinahHotel,
        trueNetPkr: opt.trueNetPkr,
      })
    }

    const matchedPackagesMap = new Map<
      string,
      typeof schema.groupPackages.$inferSelect
    >()
    const candidateRefs = new Set<string>(optionByRef.keys())

    if (existingSync?.publishedPackageId) {
      const linked = packageById.get(existingSync.publishedPackageId)
      if (linked) matchedPackagesMap.set(linked.id, linked)
    }
    for (const ref of candidateRefs) {
      for (const gp of packageByPrimaryRef.get(ref) ?? []) {
        matchedPackagesMap.set(gp.id, gp)
      }
      for (const gp of packagesByOptionRef.get(ref) ?? []) {
        matchedPackagesMap.set(gp.id, gp)
      }
    }

    const matchedPackages = Array.from(matchedPackagesMap.values())
    const leadPublishedPkg = matchedPackages[0]

    if (existingSync?.status === "dismissed") {
      syncRowsToUpsert.push({
        supplierId: supplier.id,
        itemKind: "umrah_package",
        vendorExternalRef: pkg.vendorExternalRef,
        flightGroupKey: pkg.flightGroupKey,
        upstreamSource: pkg.upstreamSource ?? null,
        payloadJson: compactVendorPackagePayloadForStorage(pkg),
        status: "dismissed",
        publishedPackageId: existingSync.publishedPackageId,
        publishedDepartureId: existingSync.publishedDepartureId,
        publishedTicketId: existingSync.publishedTicketId,
        lastSyncedAt: now,
        updatedAt: now,
      })
      continue
    }

    // Legacy / curated packages (including Studio-curated & multiHotelOptions packages) update in place
    if (
      matchedPackages.length > 0 &&
      (matchedPackages.some(
        (gp) =>
          gp.isCuratedInStudio === true ||
          (gp.multiHotelOptions ?? []).length > 0
      ) ||
        !autoPublish)
    ) {
      if (supplier.autoUpdatePublishedOnSync) {
        let linkedDepId: string | null =
          existingSync?.publishedDepartureId ?? null

        for (const targetPkg of matchedPackages) {
          const mode = targetPkg.markupMode ?? supplier.umrahMarkupMode
          const value = targetPkg.markupValue ?? supplier.umrahMarkupValue

          const primaryOptionMatch = targetPkg.vendorExternalRef
            ? optionByRef.get(targetPkg.vendorExternalRef)
            : undefined

          const hasMatchingMultiOption = (
            targetPkg.multiHotelOptions ?? []
          ).some((opt) =>
            opt.vendorExternalRef
              ? optionByRef.has(opt.vendorExternalRef)
              : false
          )

          const updatedMultiOptions = hasMatchingMultiOption
            ? (targetPkg.multiHotelOptions ?? []).map((opt) => {
                const matchedOpt = opt.vendorExternalRef
                  ? optionByRef.get(opt.vendorExternalRef)
                  : undefined
                if (!matchedOpt) return opt

                const optSharingNet = toIntOrNull(matchedOpt.trueNetPkr.sharing)
                const optQuintNet = toIntOrNull(matchedOpt.trueNetPkr.quint)
                const optQuadNet = toIntOrNull(matchedOpt.trueNetPkr.quad)
                const optTripleNet = toIntOrNull(matchedOpt.trueNetPkr.triple)
                const optDoubleNet = toIntOrNull(matchedOpt.trueNetPkr.double)

                return {
                  ...opt,
                  makkahHotelName: matchedOpt.makkahHotel.name,
                  makkahDistance: formatVendorHotelDistanceLabel(
                    matchedOpt.makkahHotel.distanceMeters,
                    matchedOpt.makkahHotel.isShuttle,
                    matchedOpt.makkahHotel.road
                  ),
                  makkahShuttle: matchedOpt.makkahHotel.isShuttle,
                  madinahHotelName:
                    matchedOpt.madinahHotel?.name ?? opt.madinahHotelName,
                  madinahDistance: matchedOpt.madinahHotel
                    ? formatVendorHotelDistanceLabel(
                        matchedOpt.madinahHotel.distanceMeters,
                        matchedOpt.madinahHotel.isShuttle,
                        matchedOpt.madinahHotel.road
                      )
                    : opt.madinahDistance,
                  madinahShuttle: matchedOpt.madinahHotel?.isShuttle ?? false,
                  sharingPricePkr: computeVendorRetailPricePkr(
                    optSharingNet,
                    mode,
                    value
                  ),
                  quintPricePkr: computeVendorRetailPricePkr(
                    optQuintNet,
                    mode,
                    value
                  ),
                  quadPricePkr: computeVendorRetailPricePkr(
                    optQuadNet,
                    mode,
                    value
                  ),
                  triplePricePkr: computeVendorRetailPricePkr(
                    optTripleNet,
                    mode,
                    value
                  ),
                  doublePricePkr: computeVendorRetailPricePkr(
                    optDoubleNet,
                    mode,
                    value
                  ),
                  netSharingPkr: optSharingNet,
                  netQuintPkr: optQuintNet,
                  netQuadPkr: optQuadNet,
                  netTriplePkr: optTripleNet,
                  netDoublePkr: optDoubleNet,
                }
              })
            : undefined

          if (primaryOptionMatch) {
            const sharingNet = toIntOrNull(
              primaryOptionMatch.trueNetPkr.sharing
            )
            const quintNet = toIntOrNull(primaryOptionMatch.trueNetPkr.quint)
            const quadNet = toIntOrNull(primaryOptionMatch.trueNetPkr.quad)
            const tripleNet = toIntOrNull(primaryOptionMatch.trueNetPkr.triple)
            const doubleNet = toIntOrNull(primaryOptionMatch.trueNetPkr.double)
            const childWithoutBedNet = toIntOrNull(
              primaryOptionMatch.trueNetPkr.childWithoutBed
            )
            const infantNet = toIntOrNull(primaryOptionMatch.trueNetPkr.infant)

            await tx
              .update(schema.groupPackages)
              .set({
                sharingPricePkr: computeVendorRetailPricePkr(
                  sharingNet,
                  mode,
                  value
                ),
                quintPricePkr: computeVendorRetailPricePkr(
                  quintNet,
                  mode,
                  value
                ),
                quadPricePkr: computeVendorRetailPricePkr(quadNet, mode, value),
                triplePricePkr: computeVendorRetailPricePkr(
                  tripleNet,
                  mode,
                  value
                ),
                doublePricePkr: computeVendorRetailPricePkr(
                  doubleNet,
                  mode,
                  value
                ),
                childWithoutBedPricePkr: computeVendorRetailPricePkr(
                  childWithoutBedNet,
                  mode,
                  value
                ),
                ...(infantNet !== null
                  ? {
                      infantPricePkr: computeVendorInfantRetailPricePkr(
                        infantNet,
                        mode,
                        value
                      ),
                    }
                  : {}),
                netSharingPkr: sharingNet,
                netQuintPkr: quintNet,
                netQuadPkr: quadNet,
                netTriplePkr: tripleNet,
                netDoublePkr: doubleNet,
                netChildWithoutBedPkr: childWithoutBedNet,
                netInfantPkr: infantNet,
                makkahHotelNameSnapshot: primaryOptionMatch.makkahHotel.name,
                makkahDistanceMeters:
                  primaryOptionMatch.makkahHotel.distanceMeters,
                makkahStars: normalizeHotelStarRating(
                  primaryOptionMatch.makkahHotel.stars
                ),
                makkahIsShuttle: primaryOptionMatch.makkahHotel.isShuttle,
                madinahHotelNameSnapshot:
                  primaryOptionMatch.madinahHotel?.name ?? null,
                madinahDistanceMeters:
                  primaryOptionMatch.madinahHotel?.distanceMeters ?? null,
                madinahStars: normalizeHotelStarRating(
                  primaryOptionMatch.madinahHotel?.stars
                ),
                madinahIsShuttle:
                  primaryOptionMatch.madinahHotel?.isShuttle ?? false,
                ...(updatedMultiOptions
                  ? { multiHotelOptions: updatedMultiOptions }
                  : {}),
                lastSyncedAt: now,
                updatedAt: now,
              })
              .where(eq(schema.groupPackages.id, targetPkg.id))

            const updatedDepId = await autoUpdateDepartureFromPrefetchTx(
              tx,
              departuresByPackageId,
              targetPkg.id,
              candidateRefs,
              pkg.seatsAvailable,
              pkg.outboundFlight?.departureDate,
              todayPktIso,
              now,
              targetPkg.isActive
            )
            if (targetPkg.id === leadPublishedPkg?.id) {
              linkedDepId = updatedDepId
            }
          } else if (updatedMultiOptions) {
            await tx
              .update(schema.groupPackages)
              .set({
                multiHotelOptions: updatedMultiOptions,
                lastSyncedAt: now,
                updatedAt: now,
              })
              .where(eq(schema.groupPackages.id, targetPkg.id))
          }
        }

        syncRowsToUpsert.push({
          supplierId: supplier.id,
          itemKind: "umrah_package",
          vendorExternalRef: pkg.vendorExternalRef,
          flightGroupKey: pkg.flightGroupKey,
          upstreamSource: pkg.upstreamSource ?? null,
          payloadJson: compactVendorPackagePayloadForStorage(pkg),
          status: "published",
          publishedPackageId: leadPublishedPkg?.id ?? null,
          publishedDepartureId: linkedDepId,
          publishedTicketId: existingSync?.publishedTicketId ?? null,
          lastSyncedAt: now,
          updatedAt: now,
        })
        autoUpdatedPackages += 1
        continue
      }
    }

    if (!autoPublish) {
      const nextStatus =
        existingSync?.status === "published" && leadPublishedPkg
          ? "published"
          : "staged"

      syncRowsToUpsert.push({
        supplierId: supplier.id,
        itemKind: "umrah_package",
        vendorExternalRef: pkg.vendorExternalRef,
        flightGroupKey: pkg.flightGroupKey,
        upstreamSource: pkg.upstreamSource ?? null,
        payloadJson: compactVendorPackagePayloadForStorage(pkg),
        status: nextStatus,
        publishedPackageId: leadPublishedPkg?.id ?? null,
        publishedDepartureId: leadPublishedPkg
          ? (existingSync?.publishedDepartureId ?? null)
          : null,
        publishedTicketId: existingSync?.publishedTicketId ?? null,
        lastSyncedAt: now,
        updatedAt: now,
      })

      if (nextStatus === "staged") {
        stagedPackages += 1
        stagedPackageOptions +=
          pkg.hotelOptions && pkg.hotelOptions.length > 0
            ? pkg.hotelOptions.length
            : 1
      }
      continue
    }

    // Auto-publish flight group (`group_packages` + optional `group_departures`, with `multiHotelOptions: []`)
    const existingAutoPkg =
      (existingSync?.publishedPackageId
        ? packageById.get(existingSync.publishedPackageId)
        : undefined) ?? leadPublishedPkg

    const leadOption = pickCheapestPositiveOptionForPackage(pkg)
    const mode = existingAutoPkg?.markupMode ?? supplier.umrahMarkupMode
    const value = existingAutoPkg?.markupValue ?? supplier.umrahMarkupValue

    const sharingNet = toIntOrNull(leadOption.trueNetPkr.sharing)
    const quintNet = toIntOrNull(leadOption.trueNetPkr.quint)
    const quadNet = toIntOrNull(leadOption.trueNetPkr.quad)
    const tripleNet = toIntOrNull(leadOption.trueNetPkr.triple)
    const doubleNet = toIntOrNull(leadOption.trueNetPkr.double)
    const childWithoutBedNet = toIntOrNull(
      leadOption.trueNetPkr.childWithoutBed
    )
    const infantNet = toIntOrNull(leadOption.trueNetPkr.infant)

    const sharingRetail = computeVendorRetailPricePkr(sharingNet, mode, value)
    const quintRetail = computeVendorRetailPricePkr(quintNet, mode, value)
    const quadRetail = computeVendorRetailPricePkr(quadNet, mode, value)
    const tripleRetail = computeVendorRetailPricePkr(tripleNet, mode, value)
    const doubleRetail = computeVendorRetailPricePkr(doubleNet, mode, value)
    const childWithoutBedRetail = computeVendorRetailPricePkr(
      childWithoutBedNet,
      mode,
      value
    )
    const infantRetail = computeVendorInfantRetailPricePkr(
      infantNet,
      mode,
      value
    )

    const resolvedAirline =
      pkg.packageMode === "with_flight"
        ? resolveCleanAirlineIdentity(
            pkg.airlineIataCode,
            pkg.airlineName,
            pkg.outboundFlight?.flightNumber
          )
        : { iataCode: null, name: "Land Only" }

    const airlineRow =
      pkg.packageMode === "with_flight"
        ? ((resolvedAirline.iataCode
            ? airlineByCode.get(resolvedAirline.iataCode)
            : undefined) ??
          airlineByNameLower.get(resolvedAirline.name.toLowerCase()))
        : undefined

    const durationDays = resolveVendorDurationDays(pkg)
    const tier = inferPackageTierFromSpecs(
      leadOption.makkahHotel.distanceMeters,
      leadOption.makkahHotel.stars,
      leadOption.makkahHotel.isShuttle
    )
    const cleanTitle = buildNeutralPackageTitle(pkg, resolvedAirline.name)
    const highlights = [
      pkg.packageMode === "land_only"
        ? "Land-Only Hotel & Ground Arrangement"
        : `${resolvedAirline.name} (${pkg.sectorSummary || `${pkg.gatewayCode}-${pkg.arrivalAirportCode}`})`,
      `${pkg.makkahNights} Nights Makkah · ${pkg.madinahNights} Nights Madinah`,
      leadOption.makkahHotel.isShuttle
        ? "24/7 Haram Shuttle Hotel"
        : "Walking Distance Makkah Accommodation",
    ]

    const existingSlugBad =
      existingAutoPkg &&
      (VENDOR_PREFIX_SLUG_OR_CODE_RE.test(existingAutoPkg.slug) ||
        VENDOR_SUFFIX_SLUG_RE.test(existingAutoPkg.slug) ||
        VENDOR_NAME_SCRUB_RE.test(existingAutoPkg.slug))
    const resolvedSlug =
      existingAutoPkg && !existingSlugBad
        ? existingAutoPkg.slug
        : buildNeutralUmrahPackageSlug(supplier.id, pkg, usedPackageSlugs)

    const packageId = existingAutoPkg?.id ?? crypto.randomUUID()

    if (existingAutoPkg) {
      if (supplier.autoUpdatePublishedOnSync) {
        packagesToBulkUpdate.push({
          id: existingAutoPkg.id,
          title: cleanTitle,
          slug: resolvedSlug,
          tier,
          packageMode: pkg.packageMode,
          durationDays,
          makkahNights: pkg.makkahNights,
          madinahNights: pkg.madinahNights,
          airlineId: airlineRow?.id ?? existingAutoPkg.airlineId ?? null,
          makkahHotelNameSnapshot: sanitizeVendorFreeText(
            leadOption.makkahHotel.name
          ),
          makkahDistanceMeters: leadOption.makkahHotel.distanceMeters,
          makkahStars: normalizeHotelStarRating(leadOption.makkahHotel.stars),
          makkahIsShuttle: leadOption.makkahHotel.isShuttle,
          madinahHotelNameSnapshot: leadOption.madinahHotel
            ? sanitizeVendorFreeText(leadOption.madinahHotel.name)
            : null,
          madinahDistanceMeters:
            leadOption.madinahHotel?.distanceMeters ?? null,
          madinahStars: normalizeHotelStarRating(
            leadOption.madinahHotel?.stars
          ),
          madinahIsShuttle: leadOption.madinahHotel?.isShuttle ?? false,
          includesVisa: pkg.includesVisa,
          includesTransport: pkg.includesTransport,
          includesZiyarat: pkg.includesZiyarat,
          sharingPricePkr: sharingRetail,
          quintPricePkr: quintRetail,
          quadPricePkr: quadRetail,
          triplePricePkr: tripleRetail,
          doublePricePkr: doubleRetail,
          childWithoutBedPricePkr: childWithoutBedRetail,
          infantPricePkr: infantRetail,
          netSharingPkr: sharingNet,
          netQuintPkr: quintNet,
          netQuadPkr: quadNet,
          netTriplePkr: tripleNet,
          netDoublePkr: doubleNet,
          netChildWithoutBedPkr: childWithoutBedNet,
          netInfantPkr: infantNet,
          highlights,
          isActive: existingAutoPkg.isActive,
        })
      }
      autoUpdatedPackages += 1
    } else {
      newPackagesToInsert.push({
        id: packageId,
        title: cleanTitle,
        slug: resolvedSlug,
        tier,
        packageMode: pkg.packageMode,
        durationDays,
        makkahNights: pkg.makkahNights,
        madinahNights: pkg.madinahNights,
        airlineId: airlineRow?.id ?? null,
        makkahHotelId: null,
        madinahHotelId: null,
        makkahHotelNameSnapshot: sanitizeVendorFreeText(
          leadOption.makkahHotel.name
        ),
        makkahDistanceMeters: leadOption.makkahHotel.distanceMeters,
        makkahStars: normalizeHotelStarRating(leadOption.makkahHotel.stars),
        makkahIsShuttle: leadOption.makkahHotel.isShuttle,
        madinahHotelNameSnapshot: leadOption.madinahHotel
          ? sanitizeVendorFreeText(leadOption.madinahHotel.name)
          : null,
        madinahDistanceMeters: leadOption.madinahHotel?.distanceMeters ?? null,
        madinahStars: normalizeHotelStarRating(leadOption.madinahHotel?.stars),
        madinahIsShuttle: leadOption.madinahHotel?.isShuttle ?? false,
        includesVisa: pkg.includesVisa,
        includesTransport: pkg.includesTransport,
        includesZiyarat: pkg.includesZiyarat,
        sharingPricePkr: sharingRetail,
        quintPricePkr: quintRetail,
        quadPricePkr: quadRetail,
        triplePricePkr: tripleRetail,
        doublePricePkr: doubleRetail,
        childWithoutBedPricePkr: childWithoutBedRetail,
        infantPricePkr: infantRetail,
        supplierId: supplier.id,
        vendorExternalRef: pkg.vendorExternalRef,
        netSharingPkr: sharingNet,
        netQuintPkr: quintNet,
        netQuadPkr: quadNet,
        netTriplePkr: tripleNet,
        netDoublePkr: doubleNet,
        netChildWithoutBedPkr: childWithoutBedNet,
        netInfantPkr: infantNet,
        markupMode: mode,
        markupValue: value,
        hasCustomMarkup: false,
        isCuratedInStudio: false,
        lastSyncedAt: now,
        giftedInclusions: [],
        multiHotelOptions: [],
        highlights,
        isFeatured: false,
        isActive: true,
        sortOrder: 0,
        createdAt: now,
        updatedAt: now,
      })
      autoPublishedPackages += 1
    }

    // Handle linked group_departures row for with_flight packages
    let linkedDepartureId: string | null =
      existingSync?.publishedDepartureId ?? null
    if (
      pkg.packageMode === "with_flight" &&
      pkg.outboundFlight?.departureDate
    ) {
      const existingDepsForPkg = departuresByPackageId.get(packageId) ?? []
      const existingDep =
        (linkedDepartureId
          ? existingDepsForPkg.find((d) => d.id === linkedDepartureId)
          : undefined) ??
        existingDepsForPkg.find(
          (d) => d.vendorExternalRef === pkg.vendorExternalRef
        ) ??
        existingDepsForPkg[0]

      const departureCityId =
        cityByCode.get(pkg.gatewayCode.toUpperCase())?.id ??
        existingDep?.departureCityId ??
        fallbackCityId

      if (departureCityId) {
        const depDate = pkg.outboundFlight.departureDate
        const rawRet = pkg.returnFlight?.departureDate
        const retDate =
          rawRet && rawRet >= depDate
            ? rawRet
            : addDaysToIsoDate(depDate, Math.max(1, durationDays - 1))

        const bookedSeats = existingDep?.bookedSeats ?? 0
        const seatCapacity = computeSyncedTotalSeats({
          existingTotalSeats: existingDep?.totalSeats ?? null,
          bookedSeats,
          previousVendorReportedSeats: existingDep?.vendorReportedSeats ?? null,
          nextVendorSeatsAvailable: pkg.seatsAvailable,
        })
        const nextStatus = computeSyncedInventoryStatus({
          seatCapacity,
          bookedSeats,
          currentStatus: existingDep?.status ?? null,
          departureDateIso: depDate,
          todayPktIso,
          forceClosed: existingAutoPkg ? !existingAutoPkg.isActive : false,
        })

        const flightSummary = [
          `${pkg.outboundFlight.flightNumber} (${depDate}${pkg.outboundFlight.departureTime ? ` ${pkg.outboundFlight.departureTime}` : ""})`,
          pkg.returnFlight
            ? `${pkg.returnFlight.flightNumber} (${retDate}${pkg.returnFlight.departureTime ? ` ${pkg.returnFlight.departureTime}` : ""})`
            : null,
        ]
          .filter(Boolean)
          .join(" / ")

        const baggageAllowance =
          pkg.outboundFlight.baggage ?? pkg.returnFlight?.baggage ?? null

        const neutralBatchCode = buildNeutralPackageBatchCode(
          supplier.id,
          pkg.vendorExternalRef
        )

        if (existingDep) {
          const existingCodeBad = VENDOR_PREFIX_SLUG_OR_CODE_RE.test(
            existingDep.batchCode
          )
          const resolvedBatchCode = existingCodeBad
            ? neutralBatchCode
            : existingDep.batchCode
          linkedDepartureId = existingDep.id

          if (supplier.autoUpdatePublishedOnSync) {
            departuresToBulkUpdate.push({
              id: existingDep.id,
              batchCode: resolvedBatchCode,
              departureCityId,
              departureDate: depDate,
              returnDate: retDate,
              totalSeats: seatCapacity.totalSeats,
              vendorReportedSeats: seatCapacity.vendorReportedSeats,
              status: nextStatus,
              outboundFlightNumber: pkg.outboundFlight.flightNumber,
              returnFlightNumber: pkg.returnFlight?.flightNumber ?? null,
              flightScheduleSummary: flightSummary,
              routingNote: pkg.sectorSummary || null,
              baggageAllowance,
            })
          }
        } else {
          let batchCode = neutralBatchCode
          while (usedBatchCodes.has(batchCode)) {
            const candidate = `ART-UF-${buildNeutralIdentityHash(
              supplier.id,
              `${pkg.vendorExternalRef}:${depDate}`
            )
              .slice(0, 8)
              .toUpperCase()}`
            batchCode = usedBatchCodes.has(candidate)
              ? `ART-UF-${crypto.randomBytes(4).toString("hex").toUpperCase()}`
              : candidate
          }
          usedBatchCodes.add(batchCode)

          const newDepId = crypto.randomUUID()
          linkedDepartureId = newDepId
          newDeparturesToInsert.push({
            id: newDepId,
            packageId,
            batchCode,
            departureCityId,
            departureDate: depDate,
            returnDate: retDate,
            totalSeats: seatCapacity.totalSeats,
            bookedSeats: 0,
            vendorReportedSeats: seatCapacity.vendorReportedSeats,
            status: nextStatus,
            vendorExternalRef: pkg.vendorExternalRef,
            lastSyncedAt: now,
            outboundFlightNumber: pkg.outboundFlight.flightNumber,
            returnFlightNumber: pkg.returnFlight?.flightNumber ?? null,
            flightScheduleSummary: flightSummary,
            routingNote: pkg.sectorSummary || null,
            baggageAllowance,
            createdAt: now,
            updatedAt: now,
          })
        }
      }
    }

    syncRowsToUpsert.push({
      supplierId: supplier.id,
      itemKind: "umrah_package",
      vendorExternalRef: pkg.vendorExternalRef,
      flightGroupKey: pkg.flightGroupKey,
      upstreamSource: pkg.upstreamSource ?? null,
      payloadJson: compactVendorPackagePayloadForStorage(pkg),
      status: "published",
      publishedPackageId: packageId,
      publishedDepartureId: linkedDepartureId,
      publishedTicketId: existingSync?.publishedTicketId ?? null,
      lastSyncedAt: now,
      updatedAt: now,
    })
  }

  for (const ticket of dedupedTickets) {
    const existingSync = existingSyncMap.get(ticket.vendorExternalRef)
    const publishedTicket =
      (existingSync?.publishedTicketId
        ? publishedTicketById.get(existingSync.publishedTicketId)
        : undefined) ?? publishedTicketByRef.get(ticket.vendorExternalRef)

    if (existingSync?.status === "dismissed") {
      syncRowsToUpsert.push({
        supplierId: supplier.id,
        itemKind: "group_ticket",
        vendorExternalRef: ticket.vendorExternalRef,
        flightGroupKey: null,
        upstreamSource: ticket.upstreamSource ?? null,
        payloadJson: ticket as unknown as Record<string, unknown>,
        status: "dismissed",
        publishedPackageId: existingSync.publishedPackageId,
        publishedDepartureId: existingSync.publishedDepartureId,
        publishedTicketId: existingSync.publishedTicketId,
        lastSyncedAt: now,
        updatedAt: now,
      })
      continue
    }

    if (!autoPublish && !publishedTicket) {
      syncRowsToUpsert.push({
        supplierId: supplier.id,
        itemKind: "group_ticket",
        vendorExternalRef: ticket.vendorExternalRef,
        flightGroupKey: null,
        upstreamSource: ticket.upstreamSource ?? null,
        payloadJson: ticket as unknown as Record<string, unknown>,
        status: "staged",
        publishedPackageId: existingSync?.publishedPackageId ?? null,
        publishedDepartureId: existingSync?.publishedDepartureId ?? null,
        publishedTicketId: null,
        lastSyncedAt: now,
        updatedAt: now,
      })
      stagedTickets += 1
      continue
    }

    const mode = publishedTicket?.markupMode ?? supplier.ticketMarkupMode
    const value = publishedTicket?.markupValue ?? supplier.ticketMarkupValue

    const netAdult = Math.max(1, Math.round(ticket.trueNetPkr.adult))
    const netChild = toIntOrNull(ticket.trueNetPkr.child)
    const netInfant = toIntOrNull(ticket.trueNetPkr.infant)

    const retailAdult = Math.max(
      1,
      computeVendorRetailPricePkr(netAdult, mode, value)
    )
    const retailChild = computeVendorRetailPricePkr(netChild, mode, value)
    const retailInfant = computeVendorInfantRetailPricePkr(
      netInfant,
      mode,
      value
    )

    const resolvedAirline = resolveCleanAirlineIdentity(
      ticket.airlineIataCode,
      ticket.airlineName,
      ticket.outboundFlightNumber
    )
    const airlineRow =
      (resolvedAirline.iataCode
        ? airlineByCode.get(resolvedAirline.iataCode)
        : undefined) ??
      airlineByNameLower.get(resolvedAirline.name.toLowerCase())

    const departureCityId =
      cityByCode.get(ticket.originCode.trim().toUpperCase())?.id ?? null

    const safeReturnDate =
      ticket.isRoundTrip &&
      ticket.returnDate &&
      ticket.returnDate >= ticket.outboundDate
        ? ticket.returnDate
        : null

    const bookedSeats = publishedTicket?.bookedSeats ?? 0
    const seatCapacity = computeSyncedTotalSeats({
      existingTotalSeats: publishedTicket?.totalSeats ?? null,
      bookedSeats,
      previousVendorReportedSeats: publishedTicket?.vendorReportedSeats ?? null,
      nextVendorSeatsAvailable: ticket.seatsAvailable,
    })
    const nextStatus = computeSyncedInventoryStatus({
      seatCapacity,
      bookedSeats,
      currentStatus: publishedTicket?.status ?? null,
      departureDateIso: ticket.outboundDate,
      todayPktIso,
      forceClosed: publishedTicket ? !publishedTicket.isActive : false,
    })

    if (publishedTicket) {
      const badSlug =
        VENDOR_PREFIX_SLUG_OR_CODE_RE.test(publishedTicket.slug) ||
        VENDOR_SUFFIX_SLUG_RE.test(publishedTicket.slug) ||
        VENDOR_NAME_SCRUB_RE.test(publishedTicket.slug)
      const badCode = VENDOR_PREFIX_SLUG_OR_CODE_RE.test(
        publishedTicket.ticketCode
      )

      const resolvedSlug = badSlug
        ? buildNeutralTicketSlug(supplier.id, ticket, usedTicketSlugs)
        : publishedTicket.slug
      const resolvedTicketCode = badCode
        ? buildNeutralTicketCode(supplier.id, ticket.vendorExternalRef)
        : publishedTicket.ticketCode

      if (supplier.autoUpdatePublishedOnSync) {
        ticketsToBulkUpdate.push({
          id: publishedTicket.id,
          slug: resolvedSlug,
          ticketCode: resolvedTicketCode,
          category: ticket.category,
          isRoundTrip: ticket.isRoundTrip,
          departureCityId:
            departureCityId ?? publishedTicket.departureCityId ?? null,
          originCode: ticket.originCode,
          destinationCode: ticket.destinationCode,
          sector: ticket.sector,
          airlineId: airlineRow?.id ?? publishedTicket.airlineId ?? null,
          airlineNameSnapshot: resolvedAirline.name,
          outboundFlightNumber: ticket.outboundFlightNumber,
          outboundDate: ticket.outboundDate,
          outboundTime: ticket.outboundTime,
          returnFlightNumber: ticket.isRoundTrip
            ? ticket.returnFlightNumber
            : null,
          returnDate: safeReturnDate,
          returnTime: ticket.isRoundTrip ? ticket.returnTime : null,
          baggageAllowance: ticket.baggage ?? publishedTicket.baggageAllowance,
          mealIncluded: ticket.mealIncluded,
          totalSeats: seatCapacity.totalSeats,
          vendorReportedSeats: seatCapacity.vendorReportedSeats,
          status: nextStatus,
          adultPricePkr: retailAdult,
          childPricePkr: retailChild,
          infantPricePkr: retailInfant,
          netAdultPkr: netAdult,
          netChildPkr: netChild,
          netInfantPkr: netInfant,
          upstreamSource: ticket.upstreamSource ?? null,
          isActive: publishedTicket.isActive,
        })
      }

      syncRowsToUpsert.push({
        supplierId: supplier.id,
        itemKind: "group_ticket",
        vendorExternalRef: ticket.vendorExternalRef,
        flightGroupKey: null,
        upstreamSource: ticket.upstreamSource ?? null,
        payloadJson: ticket as unknown as Record<string, unknown>,
        status: "published",
        publishedPackageId: existingSync?.publishedPackageId ?? null,
        publishedDepartureId: existingSync?.publishedDepartureId ?? null,
        publishedTicketId: publishedTicket.id,
        lastSyncedAt: now,
        updatedAt: now,
      })
      autoUpdatedTickets += 1
      continue
    }

    // Insert new auto-published group ticket
    const ticketId = crypto.randomUUID()
    const slug = buildNeutralTicketSlug(supplier.id, ticket, usedTicketSlugs)
    let ticketCode = buildNeutralTicketCode(
      supplier.id,
      ticket.vendorExternalRef
    )
    while (usedTicketCodes.has(ticketCode)) {
      const candidate = `ART-TK-${buildNeutralIdentityHash(
        supplier.id,
        `${ticket.vendorExternalRef}:${ticket.outboundDate}`
      )
        .slice(0, 8)
        .toUpperCase()}`
      ticketCode = usedTicketCodes.has(candidate)
        ? `ART-TK-${crypto.randomBytes(4).toString("hex").toUpperCase()}`
        : candidate
    }
    usedTicketCodes.add(ticketCode)

    newTicketsToInsert.push({
      id: ticketId,
      slug,
      ticketCode,
      category: ticket.category,
      isRoundTrip: ticket.isRoundTrip,
      departureCityId,
      originCode: ticket.originCode,
      destinationCode: ticket.destinationCode,
      sector: ticket.sector,
      airlineId: airlineRow?.id ?? null,
      airlineNameSnapshot: resolvedAirline.name,
      outboundFlightNumber: ticket.outboundFlightNumber,
      outboundDate: ticket.outboundDate,
      outboundTime: ticket.outboundTime,
      returnFlightNumber: ticket.isRoundTrip ? ticket.returnFlightNumber : null,
      returnDate: safeReturnDate,
      returnTime: ticket.isRoundTrip ? ticket.returnTime : null,
      baggageAllowance: ticket.baggage,
      mealIncluded: ticket.mealIncluded,
      totalSeats: seatCapacity.totalSeats,
      bookedSeats: 0,
      vendorReportedSeats: seatCapacity.vendorReportedSeats,
      status: nextStatus,
      adultPricePkr: retailAdult,
      childPricePkr: retailChild,
      infantPricePkr: retailInfant,
      supplierId: supplier.id,
      vendorExternalRef: ticket.vendorExternalRef,
      upstreamSource: ticket.upstreamSource ?? null,
      netAdultPkr: netAdult,
      netChildPkr: netChild,
      netInfantPkr: netInfant,
      markupMode: mode,
      markupValue: value,
      hasCustomMarkup: false,
      lastSyncedAt: now,
      isFeatured: false,
      isActive: true,
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    })

    syncRowsToUpsert.push({
      supplierId: supplier.id,
      itemKind: "group_ticket",
      vendorExternalRef: ticket.vendorExternalRef,
      flightGroupKey: null,
      upstreamSource: ticket.upstreamSource ?? null,
      payloadJson: ticket as unknown as Record<string, unknown>,
      status: "published",
      publishedPackageId: null,
      publishedDepartureId: null,
      publishedTicketId: ticketId,
      lastSyncedAt: now,
      updatedAt: now,
    })
    autoPublishedTickets += 1
  }

  // Execute batched inserts & updates in FK-safe order before vendor_sync_items upsert
  for (const batch of chunkArray(newPackagesToInsert, BULK_INSERT_CHUNK_SIZE)) {
    await tx.insert(schema.groupPackages).values(batch)
  }
  await applyAutoPublishPackageUpdatesTx(tx, packagesToBulkUpdate, now)

  for (const batch of chunkArray(
    newDeparturesToInsert,
    BULK_INSERT_CHUNK_SIZE
  )) {
    await tx.insert(schema.groupDepartures).values(batch)
  }
  await applyAutoPublishDepartureUpdatesTx(tx, departuresToBulkUpdate, now)

  for (const batch of chunkArray(newTicketsToInsert, BULK_INSERT_CHUNK_SIZE)) {
    await tx.insert(schema.groupTickets).values(batch)
  }
  await applyAutoPublishTicketUpdatesTx(tx, ticketsToBulkUpdate, now)

  await bulkUpsertVendorSyncItemsTx(tx, syncRowsToUpsert)

  const syncedHotels = await syncCalculatorCatalogHotelsTx(
    tx,
    meta,
    payload.calculatorCatalog
  )

  let closedMissingPackages = 0
  let closedMissingTickets = 0

  if (payload.reconciliation && supplier.autoUpdatePublishedOnSync) {
    const activePackageRefs = payload.reconciliation.activePackageRefs
    if (activePackageRefs && activePackageRefs.length > 0) {
      const activePkgRefSet = new Set<string>(activePackageRefs)
      for (const p of dedupedPackages) {
        activePkgRefSet.add(p.vendorExternalRef)
        for (const opt of p.hotelOptions ?? []) {
          activePkgRefSet.add(opt.optionRef)
        }
      }

      const supplierPackages = hasPackages
        ? existingGroupPackages
        : await tx
            .select()
            .from(schema.groupPackages)
            .where(eq(schema.groupPackages.supplierId, supplier.id))

      const supplierPkgIds = supplierPackages.map((gp) => gp.id)
      const supplierDeps = hasPackages
        ? existingDepartures
        : supplierPkgIds.length > 0
          ? await tx
              .select()
              .from(schema.groupDepartures)
              .where(inArray(schema.groupDepartures.packageId, supplierPkgIds))
          : []

      const depsMap = new Map<
        string,
        Array<typeof schema.groupDepartures.$inferSelect>
      >()
      for (const dep of supplierDeps) {
        const list = depsMap.get(dep.packageId) ?? []
        list.push(dep)
        depsMap.set(dep.packageId, list)
      }

      for (const gp of supplierPackages) {
        if (gp.supplierId !== supplier.id || !gp.vendorExternalRef) continue
        const primaryStillActive = activePkgRefSet.has(gp.vendorExternalRef)
        const anyMultiStillActive = (gp.multiHotelOptions ?? []).some((opt) =>
          opt.vendorExternalRef
            ? activePkgRefSet.has(opt.vendorExternalRef)
            : false
        )
        if (primaryStillActive || anyMultiStillActive) continue

        if (gp.packageMode === "land_only" && gp.isActive) {
          await tx
            .update(schema.groupPackages)
            .set({ isActive: false, updatedAt: now })
            .where(eq(schema.groupPackages.id, gp.id))
          closedMissingPackages += 1
        }

        for (const dep of depsMap.get(gp.id) ?? []) {
          if (dep.status !== "open" && dep.status !== "filling_fast") continue
          const nextStatus = dep.bookedSeats > 0 ? "sold_out" : "closed"
          const nextTotalSeats = Math.max(dep.bookedSeats, 1)
          await tx
            .update(schema.groupDepartures)
            .set({
              status: nextStatus,
              totalSeats: nextTotalSeats,
              updatedAt: now,
            })
            .where(eq(schema.groupDepartures.id, dep.id))
          closedMissingPackages += 1
        }
      }
    }

    const activeTicketRefs = payload.reconciliation.activeTicketRefs
    if (activeTicketRefs && activeTicketRefs.length > 0) {
      const activeTktRefSet = new Set<string>(activeTicketRefs)
      for (const t of dedupedTickets) {
        activeTktRefSet.add(t.vendorExternalRef)
      }

      const supplierTickets = hasTickets
        ? existingTickets
        : await tx
            .select()
            .from(schema.groupTickets)
            .where(eq(schema.groupTickets.supplierId, supplier.id))

      for (const tkt of supplierTickets) {
        if (tkt.supplierId !== supplier.id || !tkt.vendorExternalRef) continue
        if (activeTktRefSet.has(tkt.vendorExternalRef)) continue
        if (tkt.status !== "open" && tkt.status !== "filling_fast") continue

        const nextStatus = tkt.bookedSeats > 0 ? "sold_out" : "closed"
        const nextTotalSeats = Math.max(tkt.bookedSeats, 1)
        await tx
          .update(schema.groupTickets)
          .set({
            status: nextStatus,
            totalSeats: nextTotalSeats,
            updatedAt: now,
          })
          .where(eq(schema.groupTickets.id, tkt.id))
        closedMissingTickets += 1
      }
    }
  }

  clearGlobalFlightMatrixCacheDirect()

  return {
    vendor: payload.vendor,
    supplierId: supplier.id,
    supplierName: supplier.name,
    stagedPackages,
    stagedPackageOptions,
    autoUpdatedPackages,
    autoPublishedPackages,
    stagedTickets,
    autoUpdatedTickets,
    autoPublishedTickets,
    syncedHotels,
    seededCities,
    seededAirlines,
    closedMissingPackages,
    closedMissingTickets,
  }
}

/**
 * Reusable backfill helper (`Spec 0032` / Auto-Publish upgrade):
 * 1. Scrubs any `hotels.location_notes` containing `"Synced via ..."` into clean road names or `NULL`.
 * 2. Auto-publishes all non-dismissed staged `vendor_sync_items` (`umrah_package` & `group_ticket`)
 *    into `group_packages`, `group_departures`, and `group_tickets` with neutral `ART-*` codes & slugs.
 * 3. Normalizes any existing `group_packages.slug`, `group_departures.batch_code`, or `group_tickets`
 *    `slug`/`ticket_code` carrying legacy supplier prefixes (`sar-`, `upk-`, `tfc-`, `SAR-`, `UPK-`, `TFC-`).
 */
export async function autoPublishStagedSyncItemsTx(
  tx: TransactionClient,
  options?: {
    supplierId?: string
    normalizeExistingPrefixes?: boolean
  }
): Promise<AutoPublishBackfillSummary> {
  const normalizeExistingPrefixes = options?.normalizeExistingPrefixes !== false
  const now = new Date()
  const todayPktIso = getTodayPktIsoDate()

  // 1. Scrub hotels.location_notes containing 'Synced via' in batched VALUES updates
  let cleanedHotels = 0
  if (normalizeExistingPrefixes) {
    const dirtyHotels = await tx
      .select({
        id: schema.hotels.id,
        locationNotes: schema.hotels.locationNotes,
      })
      .from(schema.hotels)
      .where(sql`${schema.hotels.locationNotes} ILIKE '%synced via%'`)

    const hotelCleanRows = dirtyHotels.map((h) => ({
      id: h.id,
      locationNotes: scrubLegacySyncedLocationNotes(h.locationNotes),
    }))
    cleanedHotels = hotelCleanRows.length

    if (hotelCleanRows.length > 0 && hotelCleanRows.length <= 5) {
      for (const h of hotelCleanRows) {
        await tx
          .update(schema.hotels)
          .set({ locationNotes: h.locationNotes, updatedAt: now })
          .where(eq(schema.hotels.id, h.id))
      }
    } else if (hotelCleanRows.length > 5) {
      const nowIso = now.toISOString()
      for (const batch of chunkArray(hotelCleanRows, BULK_UPDATE_CHUNK_SIZE)) {
        const valuesSql = sql.join(
          batch.map((h) => sql`(${h.id}::uuid, ${h.locationNotes}::text)`),
          sql`, `
        )
        await tx.execute(sql`
          UPDATE hotels AS ht
          SET
            location_notes = v.location_notes,
            updated_at = ${nowIso}::timestamptz
          FROM (VALUES ${valuesSql}) AS v(id, location_notes)
          WHERE ht.id = v.id
        `)
      }
    }
  }

  // 2. Load suppliers, cities, airlines, sync items, and existing catalog rows
  const [
    supplierRows,
    cityRows,
    airlineRows,
    syncRows,
    existingPackages,
    existingDepartures,
    existingTickets,
  ] = await Promise.all([
    tx.select().from(schema.suppliers),
    tx.select().from(schema.departureCities),
    tx.select().from(schema.airlines),
    options?.supplierId
      ? tx
          .select()
          .from(schema.vendorSyncItems)
          .where(eq(schema.vendorSyncItems.supplierId, options.supplierId))
      : tx.select().from(schema.vendorSyncItems),
    tx.select().from(schema.groupPackages),
    tx.select().from(schema.groupDepartures),
    tx.select().from(schema.groupTickets),
  ])

  const supplierById = new Map(supplierRows.map((s) => [s.id, s]))
  const cityByCode = new Map(
    cityRows.map((c) => [c.airportCode.trim().toUpperCase(), c])
  )
  const airlineByCode = new Map(
    airlineRows.map((a) => [a.iataCode.trim().toUpperCase(), a])
  )
  const airlineByName = new Map(
    airlineRows.map((a) => [a.name.trim().toLowerCase(), a])
  )

  const parsedPackages: Array<{
    syncRow: typeof schema.vendorSyncItems.$inferSelect
    pkg: AlRamlahVendorSyncPackageV2
  }> = []
  const parsedTickets: Array<{
    syncRow: typeof schema.vendorSyncItems.$inferSelect
    ticket: AlRamlahVendorSyncTicketV2
  }> = []

  for (const row of syncRows) {
    if (row.status === "dismissed") continue
    if (row.itemKind === "umrah_package") {
      const pkg = parseStagedPackagePayload(row.payloadJson)
      if (pkg) parsedPackages.push({ syncRow: row, pkg })
    } else if (row.itemKind === "group_ticket") {
      const ticket = parseStagedTicketPayload(row.payloadJson)
      if (ticket) parsedTickets.push({ syncRow: row, ticket })
    }
  }

  const { seededCities, seededAirlines } = await seedMissingCitiesAndAirlinesTx(
    tx,
    parsedPackages.map((p) => p.pkg),
    parsedTickets.map((t) => t.ticket),
    cityByCode,
    airlineByCode,
    airlineByName
  )

  const packageById = new Map(existingPackages.map((p) => [p.id, p]))
  const packageBySupplierRef = new Map<
    string,
    typeof schema.groupPackages.$inferSelect
  >()
  const usedPackageSlugs = new Set<string>()
  for (const gp of existingPackages) {
    usedPackageSlugs.add(gp.slug)
    if (gp.supplierId && gp.vendorExternalRef) {
      packageBySupplierRef.set(`${gp.supplierId}::${gp.vendorExternalRef}`, gp)
    }
  }

  const depByPackageId = new Map<
    string,
    Array<typeof schema.groupDepartures.$inferSelect>
  >()
  const usedBatchCodes = new Set<string>()
  for (const dep of existingDepartures) {
    usedBatchCodes.add(dep.batchCode)
    const list = depByPackageId.get(dep.packageId) ?? []
    list.push(dep)
    depByPackageId.set(dep.packageId, list)
  }

  const ticketById = new Map(existingTickets.map((t) => [t.id, t]))
  const ticketBySupplierRef = new Map<
    string,
    typeof schema.groupTickets.$inferSelect
  >()
  const usedTicketSlugs = new Set<string>()
  const usedTicketCodes = new Set<string>()
  for (const t of existingTickets) {
    usedTicketSlugs.add(t.slug)
    usedTicketCodes.add(t.ticketCode)
    if (t.supplierId && t.vendorExternalRef) {
      ticketBySupplierRef.set(`${t.supplierId}::${t.vendorExternalRef}`, t)
    }
  }

  const fallbackCityId =
    cityByCode.get("LHE")?.id ?? Array.from(cityByCode.values())[0]?.id ?? null

  const newPackagesToInsert: Array<typeof schema.groupPackages.$inferInsert> =
    []
  const newDeparturesToInsert: Array<
    typeof schema.groupDepartures.$inferInsert
  > = []
  const newTicketsToInsert: Array<typeof schema.groupTickets.$inferInsert> = []
  const syncItemsToUpdate: Array<{
    id: string
    publishedPackageId: string | null
    publishedDepartureId: string | null
    publishedTicketId: string | null
  }> = []

  let publishedPackages = 0
  let publishedTickets = 0
  let normalizedSlugs = 0

  for (const { syncRow, pkg } of parsedPackages) {
    const supplier = supplierById.get(syncRow.supplierId)
    if (!supplier) continue

    const existingPkg =
      (syncRow.publishedPackageId
        ? packageById.get(syncRow.publishedPackageId)
        : undefined) ??
      packageBySupplierRef.get(`${supplier.id}::${pkg.vendorExternalRef}`)

    if (existingPkg) {
      // Ensure syncRow links cleanly if missing
      const deps = depByPackageId.get(existingPkg.id) ?? []
      let depId = syncRow.publishedDepartureId ?? deps[0]?.id ?? null

      if (
        !depId &&
        pkg.packageMode === "with_flight" &&
        pkg.outboundFlight?.departureDate
      ) {
        const cityId =
          cityByCode.get(pkg.gatewayCode.toUpperCase())?.id ?? fallbackCityId
        if (cityId) {
          const depDate = pkg.outboundFlight.departureDate
          const rawRet = pkg.returnFlight?.departureDate
          const retDate =
            rawRet && rawRet >= depDate
              ? rawRet
              : addDaysToIsoDate(
                  depDate,
                  Math.max(1, resolveVendorDurationDays(pkg) - 1)
                )
          let batchCode = buildNeutralPackageBatchCode(
            supplier.id,
            pkg.vendorExternalRef
          )
          while (usedBatchCodes.has(batchCode)) {
            const candidate = `ART-UF-${buildNeutralIdentityHash(
              supplier.id,
              `${pkg.vendorExternalRef}:${depDate}`
            )
              .slice(0, 8)
              .toUpperCase()}`
            batchCode = usedBatchCodes.has(candidate)
              ? `ART-UF-${crypto.randomBytes(4).toString("hex").toUpperCase()}`
              : candidate
          }
          usedBatchCodes.add(batchCode)
          depId = crypto.randomUUID()
          const existingDepCapacity = computeSyncedTotalSeats({
            nextVendorSeatsAvailable: pkg.seatsAvailable,
          })
          newDeparturesToInsert.push({
            id: depId,
            packageId: existingPkg.id,
            batchCode,
            departureCityId: cityId,
            departureDate: depDate,
            returnDate: retDate,
            totalSeats: existingDepCapacity.totalSeats,
            bookedSeats: 0,
            vendorReportedSeats: existingDepCapacity.vendorReportedSeats,
            status: computeSyncedInventoryStatus({
              seatCapacity: existingDepCapacity,
              bookedSeats: 0,
              departureDateIso: depDate,
              todayPktIso,
              forceClosed: !existingPkg.isActive,
            }),
            vendorExternalRef: pkg.vendorExternalRef,
            lastSyncedAt: now,
            outboundFlightNumber: pkg.outboundFlight.flightNumber,
            returnFlightNumber: pkg.returnFlight?.flightNumber ?? null,
            flightScheduleSummary: `${pkg.outboundFlight.flightNumber} (${depDate})`,
            routingNote: pkg.sectorSummary || null,
            baggageAllowance:
              pkg.outboundFlight.baggage ?? pkg.returnFlight?.baggage ?? null,
            createdAt: now,
            updatedAt: now,
          })
        }
      }

      if (
        syncRow.status !== "published" ||
        syncRow.publishedPackageId !== existingPkg.id ||
        syncRow.publishedDepartureId !== depId
      ) {
        syncItemsToUpdate.push({
          id: syncRow.id,
          publishedPackageId: existingPkg.id,
          publishedDepartureId: depId,
          publishedTicketId: null,
        })
      }
      continue
    }

    const leadOpt = pickCheapestPositiveOptionForPackage(pkg)
    const mode = supplier.umrahMarkupMode
    const value = supplier.umrahMarkupValue

    const sharingNet = toIntOrNull(leadOpt.trueNetPkr.sharing)
    const quintNet = toIntOrNull(leadOpt.trueNetPkr.quint)
    const quadNet = toIntOrNull(leadOpt.trueNetPkr.quad)
    const tripleNet = toIntOrNull(leadOpt.trueNetPkr.triple)
    const doubleNet = toIntOrNull(leadOpt.trueNetPkr.double)
    const childWithoutBedNet = toIntOrNull(leadOpt.trueNetPkr.childWithoutBed)
    const infantNet = toIntOrNull(leadOpt.trueNetPkr.infant)

    const resolvedAirline =
      pkg.packageMode === "with_flight"
        ? resolveCleanAirlineIdentity(
            pkg.airlineIataCode,
            pkg.airlineName,
            pkg.outboundFlight?.flightNumber
          )
        : { iataCode: null, name: "Land Only" }

    const airlineRow =
      pkg.packageMode === "with_flight"
        ? ((resolvedAirline.iataCode
            ? airlineByCode.get(resolvedAirline.iataCode)
            : undefined) ??
          airlineByName.get(resolvedAirline.name.toLowerCase()))
        : undefined

    const durationDays = resolveVendorDurationDays(pkg)
    const pkgId = crypto.randomUUID()
    const slug = buildNeutralUmrahPackageSlug(
      supplier.id,
      pkg,
      usedPackageSlugs
    )

    newPackagesToInsert.push({
      id: pkgId,
      title: buildNeutralPackageTitle(pkg, resolvedAirline.name),
      slug,
      tier: inferPackageTierFromSpecs(
        leadOpt.makkahHotel.distanceMeters,
        leadOpt.makkahHotel.stars,
        leadOpt.makkahHotel.isShuttle
      ),
      packageMode: pkg.packageMode,
      durationDays,
      makkahNights: pkg.makkahNights,
      madinahNights: pkg.madinahNights,
      airlineId: airlineRow?.id ?? null,
      makkahHotelId: null,
      madinahHotelId: null,
      makkahHotelNameSnapshot: sanitizeVendorFreeText(leadOpt.makkahHotel.name),
      makkahDistanceMeters: leadOpt.makkahHotel.distanceMeters,
      makkahStars: normalizeHotelStarRating(leadOpt.makkahHotel.stars),
      makkahIsShuttle: leadOpt.makkahHotel.isShuttle,
      madinahHotelNameSnapshot: leadOpt.madinahHotel
        ? sanitizeVendorFreeText(leadOpt.madinahHotel.name)
        : null,
      madinahDistanceMeters: leadOpt.madinahHotel?.distanceMeters ?? null,
      madinahStars: normalizeHotelStarRating(leadOpt.madinahHotel?.stars),
      madinahIsShuttle: leadOpt.madinahHotel?.isShuttle ?? false,
      includesVisa: pkg.includesVisa,
      includesTransport: pkg.includesTransport,
      includesZiyarat: pkg.includesZiyarat,
      sharingPricePkr: computeVendorRetailPricePkr(sharingNet, mode, value),
      quintPricePkr: computeVendorRetailPricePkr(quintNet, mode, value),
      quadPricePkr: computeVendorRetailPricePkr(quadNet, mode, value),
      triplePricePkr: computeVendorRetailPricePkr(tripleNet, mode, value),
      doublePricePkr: computeVendorRetailPricePkr(doubleNet, mode, value),
      childWithoutBedPricePkr: computeVendorRetailPricePkr(
        childWithoutBedNet,
        mode,
        value
      ),
      infantPricePkr: computeVendorInfantRetailPricePkr(infantNet, mode, value),
      supplierId: supplier.id,
      vendorExternalRef: pkg.vendorExternalRef,
      netSharingPkr: sharingNet,
      netQuintPkr: quintNet,
      netQuadPkr: quadNet,
      netTriplePkr: tripleNet,
      netDoublePkr: doubleNet,
      netChildWithoutBedPkr: childWithoutBedNet,
      netInfantPkr: infantNet,
      markupMode: mode,
      markupValue: value,
      hasCustomMarkup: false,
      isCuratedInStudio: false,
      lastSyncedAt: now,
      giftedInclusions: [],
      multiHotelOptions: [],
      highlights: [
        pkg.packageMode === "land_only"
          ? "Land-Only Hotel & Ground Arrangement"
          : `${resolvedAirline.name} (${pkg.sectorSummary || `${pkg.gatewayCode}-${pkg.arrivalAirportCode}`})`,
        `${pkg.makkahNights} Nights Makkah · ${pkg.madinahNights} Nights Madinah`,
        leadOpt.makkahHotel.isShuttle
          ? "24/7 Haram Shuttle Hotel"
          : "Walking Distance Makkah Accommodation",
      ],
      isFeatured: false,
      isActive: true,
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    })

    let depId: string | null = null
    if (
      pkg.packageMode === "with_flight" &&
      pkg.outboundFlight?.departureDate
    ) {
      const cityId =
        cityByCode.get(pkg.gatewayCode.toUpperCase())?.id ?? fallbackCityId
      if (cityId) {
        const depDate = pkg.outboundFlight.departureDate
        const rawRet = pkg.returnFlight?.departureDate
        const retDate =
          rawRet && rawRet >= depDate
            ? rawRet
            : addDaysToIsoDate(depDate, Math.max(1, durationDays - 1))

        let batchCode = buildNeutralPackageBatchCode(
          supplier.id,
          pkg.vendorExternalRef
        )
        while (usedBatchCodes.has(batchCode)) {
          const candidate = `ART-UF-${buildNeutralIdentityHash(
            supplier.id,
            `${pkg.vendorExternalRef}:${depDate}`
          )
            .slice(0, 8)
            .toUpperCase()}`
          batchCode = usedBatchCodes.has(candidate)
            ? `ART-UF-${crypto.randomBytes(4).toString("hex").toUpperCase()}`
            : candidate
        }
        usedBatchCodes.add(batchCode)

        depId = crypto.randomUUID()
        const newDepCapacity = computeSyncedTotalSeats({
          nextVendorSeatsAvailable: pkg.seatsAvailable,
        })
        newDeparturesToInsert.push({
          id: depId,
          packageId: pkgId,
          batchCode,
          departureCityId: cityId,
          departureDate: depDate,
          returnDate: retDate,
          totalSeats: newDepCapacity.totalSeats,
          bookedSeats: 0,
          vendorReportedSeats: newDepCapacity.vendorReportedSeats,
          status: computeSyncedInventoryStatus({
            seatCapacity: newDepCapacity,
            bookedSeats: 0,
            departureDateIso: depDate,
            todayPktIso,
          }),
          vendorExternalRef: pkg.vendorExternalRef,
          lastSyncedAt: now,
          outboundFlightNumber: pkg.outboundFlight.flightNumber,
          returnFlightNumber: pkg.returnFlight?.flightNumber ?? null,
          flightScheduleSummary: [
            `${pkg.outboundFlight.flightNumber} (${depDate}${pkg.outboundFlight.departureTime ? ` ${pkg.outboundFlight.departureTime}` : ""})`,
            pkg.returnFlight
              ? `${pkg.returnFlight.flightNumber} (${retDate}${pkg.returnFlight.departureTime ? ` ${pkg.returnFlight.departureTime}` : ""})`
              : null,
          ]
            .filter(Boolean)
            .join(" / "),
          routingNote: pkg.sectorSummary || null,
          baggageAllowance:
            pkg.outboundFlight.baggage ?? pkg.returnFlight?.baggage ?? null,
          createdAt: now,
          updatedAt: now,
        })
      }
    }

    syncItemsToUpdate.push({
      id: syncRow.id,
      publishedPackageId: pkgId,
      publishedDepartureId: depId,
      publishedTicketId: null,
    })
    publishedPackages += 1
  }

  for (const { syncRow, ticket } of parsedTickets) {
    const supplier = supplierById.get(syncRow.supplierId)
    if (!supplier) continue

    const existingTicket =
      (syncRow.publishedTicketId
        ? ticketById.get(syncRow.publishedTicketId)
        : undefined) ??
      ticketBySupplierRef.get(`${supplier.id}::${ticket.vendorExternalRef}`)

    if (existingTicket) {
      if (
        syncRow.status !== "published" ||
        syncRow.publishedTicketId !== existingTicket.id
      ) {
        syncItemsToUpdate.push({
          id: syncRow.id,
          publishedPackageId: null,
          publishedDepartureId: null,
          publishedTicketId: existingTicket.id,
        })
      }
      continue
    }

    const mode = supplier.ticketMarkupMode
    const value = supplier.ticketMarkupValue
    const netAdult = Math.max(1, Math.round(ticket.trueNetPkr.adult))
    const netChild = toIntOrNull(ticket.trueNetPkr.child)
    const netInfant = toIntOrNull(ticket.trueNetPkr.infant)
    const retailAdult = Math.max(
      1,
      computeVendorRetailPricePkr(netAdult, mode, value)
    )
    const retailChild = computeVendorRetailPricePkr(netChild, mode, value)
    const retailInfant = computeVendorInfantRetailPricePkr(
      netInfant,
      mode,
      value
    )

    const resolvedAirline = resolveCleanAirlineIdentity(
      ticket.airlineIataCode,
      ticket.airlineName,
      ticket.outboundFlightNumber
    )
    const airlineRow =
      (resolvedAirline.iataCode
        ? airlineByCode.get(resolvedAirline.iataCode)
        : undefined) ?? airlineByName.get(resolvedAirline.name.toLowerCase())

    const departureCityId =
      cityByCode.get(ticket.originCode.trim().toUpperCase())?.id ?? null

    const safeReturnDate =
      ticket.isRoundTrip &&
      ticket.returnDate &&
      ticket.returnDate >= ticket.outboundDate
        ? ticket.returnDate
        : null

    const ticketId = crypto.randomUUID()
    const slug = buildNeutralTicketSlug(supplier.id, ticket, usedTicketSlugs)
    let ticketCode = buildNeutralTicketCode(
      supplier.id,
      ticket.vendorExternalRef
    )
    while (usedTicketCodes.has(ticketCode)) {
      const candidate = `ART-TK-${buildNeutralIdentityHash(
        supplier.id,
        `${ticket.vendorExternalRef}:${ticket.outboundDate}`
      )
        .slice(0, 8)
        .toUpperCase()}`
      ticketCode = usedTicketCodes.has(candidate)
        ? `ART-TK-${crypto.randomBytes(4).toString("hex").toUpperCase()}`
        : candidate
    }
    usedTicketCodes.add(ticketCode)

    const newTktCapacity = computeSyncedTotalSeats({
      nextVendorSeatsAvailable: ticket.seatsAvailable,
    })

    newTicketsToInsert.push({
      id: ticketId,
      slug,
      ticketCode,
      category: ticket.category,
      isRoundTrip: ticket.isRoundTrip,
      departureCityId,
      originCode: ticket.originCode,
      destinationCode: ticket.destinationCode,
      sector: ticket.sector,
      airlineId: airlineRow?.id ?? null,
      airlineNameSnapshot: resolvedAirline.name,
      outboundFlightNumber: ticket.outboundFlightNumber,
      outboundDate: ticket.outboundDate,
      outboundTime: ticket.outboundTime,
      returnFlightNumber: ticket.isRoundTrip ? ticket.returnFlightNumber : null,
      returnDate: safeReturnDate,
      returnTime: ticket.isRoundTrip ? ticket.returnTime : null,
      baggageAllowance: ticket.baggage,
      mealIncluded: ticket.mealIncluded,
      totalSeats: newTktCapacity.totalSeats,
      bookedSeats: 0,
      vendorReportedSeats: newTktCapacity.vendorReportedSeats,
      status: computeSyncedInventoryStatus({
        seatCapacity: newTktCapacity,
        bookedSeats: 0,
        departureDateIso: ticket.outboundDate,
        todayPktIso,
      }),
      adultPricePkr: retailAdult,
      childPricePkr: retailChild,
      infantPricePkr: retailInfant,
      supplierId: supplier.id,
      vendorExternalRef: ticket.vendorExternalRef,
      upstreamSource: ticket.upstreamSource ?? null,
      netAdultPkr: netAdult,
      netChildPkr: netChild,
      netInfantPkr: netInfant,
      markupMode: mode,
      markupValue: value,
      hasCustomMarkup: false,
      lastSyncedAt: now,
      isFeatured: false,
      isActive: true,
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    })

    syncItemsToUpdate.push({
      id: syncRow.id,
      publishedPackageId: null,
      publishedDepartureId: null,
      publishedTicketId: ticketId,
    })
    publishedTickets += 1
  }

  for (const batch of chunkArray(newPackagesToInsert, BULK_INSERT_CHUNK_SIZE)) {
    await tx.insert(schema.groupPackages).values(batch)
  }
  for (const batch of chunkArray(
    newDeparturesToInsert,
    BULK_INSERT_CHUNK_SIZE
  )) {
    await tx.insert(schema.groupDepartures).values(batch)
  }
  for (const batch of chunkArray(newTicketsToInsert, BULK_INSERT_CHUNK_SIZE)) {
    await tx.insert(schema.groupTickets).values(batch)
  }

  if (syncItemsToUpdate.length > 0) {
    const nowIso = now.toISOString()
    for (const batch of chunkArray(syncItemsToUpdate, BULK_UPDATE_CHUNK_SIZE)) {
      const valuesSql = sql.join(
        batch.map(
          (item) => sql`(
            ${item.id}::uuid,
            ${item.publishedPackageId}::uuid,
            ${item.publishedDepartureId}::uuid,
            ${item.publishedTicketId}::uuid
          )`
        ),
        sql`, `
      )
      await tx.execute(sql`
        UPDATE vendor_sync_items AS vsi
        SET
          status = 'published'::vendor_sync_status,
          published_package_id = v.published_package_id,
          published_departure_id = v.published_departure_id,
          published_ticket_id = v.published_ticket_id,
          updated_at = ${nowIso}::timestamptz
        FROM (VALUES ${valuesSql}) AS v(
          id, published_package_id, published_departure_id, published_ticket_id
        )
        WHERE vsi.id = v.id
      `)
    }
  }

  // 3. Normalize any existing group_packages.slug, group_departures.batch_code, or group_tickets.slug/ticket_code
  // that contain supplier prefixes (`sar-`, `upk-`, `tfc-`, `SAR-`, `UPK-`, `TFC-`, `saer-`, `upsky-`)
  if (normalizeExistingPrefixes) {
    const dirtyPackageUpdates: Array<{
      id: string
      slug: string
      title: string
    }> = []

    for (const gp of existingPackages) {
      if (
        VENDOR_PREFIX_SLUG_OR_CODE_RE.test(gp.slug) ||
        VENDOR_SUFFIX_SLUG_RE.test(gp.slug) ||
        VENDOR_NAME_SCRUB_RE.test(gp.slug) ||
        VENDOR_NAME_SCRUB_RE.test(gp.title)
      ) {
        const refKey = gp.vendorExternalRef || gp.id
        const hash6 = buildNeutralIdentityHash(
          gp.supplierId || "art",
          refKey
        ).slice(0, 6)
        let nextSlug = slugifyVendorSegment(
          gp.slug
            .replace(VENDOR_PREFIX_SLUG_OR_CODE_RE, "")
            .replace(VENDOR_SUFFIX_SLUG_RE, "")
            .replace(VENDOR_NAME_SCRUB_RE, ""),
          108
        )
        nextSlug =
          `${nextSlug || `${gp.durationDays}-day-umrah`}-${hash6}`.slice(0, 120)
        while (usedPackageSlugs.has(nextSlug)) {
          nextSlug = `${nextSlug.slice(0, 112)}-${crypto
            .randomBytes(2)
            .toString("hex")}`
        }
        usedPackageSlugs.add(nextSlug)
        const nextTitle = sanitizeVendorFreeText(gp.title) || gp.title
        dirtyPackageUpdates.push({
          id: gp.id,
          slug: nextSlug,
          title: nextTitle,
        })
      }
    }

    if (dirtyPackageUpdates.length > 0 && dirtyPackageUpdates.length <= 5) {
      for (const p of dirtyPackageUpdates) {
        await tx
          .update(schema.groupPackages)
          .set({ slug: p.slug, title: p.title, updatedAt: now })
          .where(eq(schema.groupPackages.id, p.id))
      }
    } else if (dirtyPackageUpdates.length > 5) {
      const nowIso = now.toISOString()
      for (const batch of chunkArray(
        dirtyPackageUpdates,
        BULK_UPDATE_CHUNK_SIZE
      )) {
        const valuesSql = sql.join(
          batch.map(
            (p) => sql`(${p.id}::uuid, ${p.slug}::text, ${p.title}::text)`
          ),
          sql`, `
        )
        await tx.execute(sql`
          UPDATE group_packages AS gp
          SET
            slug = v.slug,
            title = v.title,
            updated_at = ${nowIso}::timestamptz
          FROM (VALUES ${valuesSql}) AS v(id, slug, title)
          WHERE gp.id = v.id
        `)
      }
    }
    normalizedSlugs += dirtyPackageUpdates.length

    const dirtyDepartureUpdates: Array<{ id: string; batchCode: string }> = []
    for (const dep of existingDepartures) {
      if (VENDOR_PREFIX_SLUG_OR_CODE_RE.test(dep.batchCode)) {
        const hash8 = buildNeutralIdentityHash(
          dep.packageId,
          dep.vendorExternalRef || dep.id
        )
          .slice(0, 8)
          .toUpperCase()
        let nextBatchCode = `ART-UF-${hash8}`
        while (usedBatchCodes.has(nextBatchCode)) {
          nextBatchCode = `ART-UF-${crypto
            .randomBytes(4)
            .toString("hex")
            .toUpperCase()}`
        }
        usedBatchCodes.add(nextBatchCode)
        dirtyDepartureUpdates.push({ id: dep.id, batchCode: nextBatchCode })
      }
    }

    if (dirtyDepartureUpdates.length > 0 && dirtyDepartureUpdates.length <= 5) {
      for (const d of dirtyDepartureUpdates) {
        await tx
          .update(schema.groupDepartures)
          .set({ batchCode: d.batchCode, updatedAt: now })
          .where(eq(schema.groupDepartures.id, d.id))
      }
    } else if (dirtyDepartureUpdates.length > 5) {
      const nowIso = now.toISOString()
      for (const batch of chunkArray(
        dirtyDepartureUpdates,
        BULK_UPDATE_CHUNK_SIZE
      )) {
        const valuesSql = sql.join(
          batch.map((d) => sql`(${d.id}::uuid, ${d.batchCode}::varchar)`),
          sql`, `
        )
        await tx.execute(sql`
          UPDATE group_departures AS gd
          SET
            batch_code = v.batch_code,
            updated_at = ${nowIso}::timestamptz
          FROM (VALUES ${valuesSql}) AS v(id, batch_code)
          WHERE gd.id = v.id
        `)
      }
    }
    normalizedSlugs += dirtyDepartureUpdates.length

    const dirtyTicketUpdates: Array<{
      id: string
      slug: string
      ticketCode: string
    }> = []
    for (const t of existingTickets) {
      const slugDirty =
        VENDOR_PREFIX_SLUG_OR_CODE_RE.test(t.slug) ||
        VENDOR_SUFFIX_SLUG_RE.test(t.slug) ||
        VENDOR_NAME_SCRUB_RE.test(t.slug)
      const codeDirty = VENDOR_PREFIX_SLUG_OR_CODE_RE.test(t.ticketCode)
      if (!slugDirty && !codeDirty) continue

      let nextSlug = t.slug
      if (slugDirty) {
        nextSlug = buildNeutralTicketSlug(
          t.supplierId || "art",
          {
            vendorExternalRef: t.vendorExternalRef || t.id,
            originCode: t.originCode,
            destinationCode: t.destinationCode,
            outboundFlightNumber: t.outboundFlightNumber,
            outboundDate: t.outboundDate,
          },
          usedTicketSlugs
        )
      }

      let nextCode = t.ticketCode
      if (codeDirty) {
        nextCode = buildNeutralTicketCode(
          t.supplierId || "art",
          t.vendorExternalRef || t.id
        )
        while (usedTicketCodes.has(nextCode)) {
          nextCode = `ART-TK-${crypto
            .randomBytes(4)
            .toString("hex")
            .toUpperCase()}`
        }
        usedTicketCodes.add(nextCode)
      }

      dirtyTicketUpdates.push({
        id: t.id,
        slug: nextSlug,
        ticketCode: nextCode,
      })
    }

    if (dirtyTicketUpdates.length > 0 && dirtyTicketUpdates.length <= 5) {
      for (const t of dirtyTicketUpdates) {
        await tx
          .update(schema.groupTickets)
          .set({ slug: t.slug, ticketCode: t.ticketCode, updatedAt: now })
          .where(eq(schema.groupTickets.id, t.id))
      }
    } else if (dirtyTicketUpdates.length > 5) {
      const nowIso = now.toISOString()
      for (const batch of chunkArray(
        dirtyTicketUpdates,
        BULK_UPDATE_CHUNK_SIZE
      )) {
        const valuesSql = sql.join(
          batch.map(
            (t) =>
              sql`(${t.id}::uuid, ${t.slug}::text, ${t.ticketCode}::varchar)`
          ),
          sql`, `
        )
        await tx.execute(sql`
          UPDATE group_tickets AS gt
          SET
            slug = v.slug,
            ticket_code = v.ticket_code,
            updated_at = ${nowIso}::timestamptz
          FROM (VALUES ${valuesSql}) AS v(id, slug, ticket_code)
          WHERE gt.id = v.id
        `)
      }
    }
    normalizedSlugs += dirtyTicketUpdates.length
  }

  clearGlobalFlightMatrixCacheDirect()

  return {
    publishedPackages,
    publishedTickets,
    cleanedHotels,
    normalizedSlugs,
    seededCities,
    seededAirlines,
  }
}

export function parseStagedPackagePayload(
  raw: Record<string, unknown>
): AlRamlahVendorSyncPackageV2 | null {
  const hydrated = hydrateStoredVendorPackagePayload(raw)
  if (!hydrated) return null
  const parsed = alRamlahVendorSyncPackageV2Schema.safeParse(hydrated)
  return parsed.success ? parsed.data : null
}

export function parseStagedTicketPayload(
  raw: Record<string, unknown>
): AlRamlahVendorSyncTicketV2 | null {
  const parsed = alRamlahVendorSyncTicketV2Schema.safeParse(raw)
  return parsed.success ? parsed.data : null
}
