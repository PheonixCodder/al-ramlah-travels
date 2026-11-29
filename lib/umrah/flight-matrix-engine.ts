import crypto from "node:crypto"
import { and, asc, eq, gte, ne } from "drizzle-orm"
import { db } from "@/db"
import * as schema from "@/db/schema"
import { parseMultiHotelOptionsJsonb } from "@/db/schema/jsonb-parsers"
import type { PackageTier } from "@/db/schema/packages"
import type { MarkupMode } from "@/db/schema/suppliers"
import {
  computeVendorRetailPricePkr,
  formatVendorHotelDistanceLabel,
  normalizeHotelStarRating,
  sanitizeVendorFreeText,
} from "@/lib/domain/vendor-sync"
import {
  getTodayPktIso,
  sanitizePublicLocationNotes,
} from "@/lib/seo/public-queries"
import { resolveAnyPakistanGatewayCity } from "@/lib/seo/slugs"

export type UmrahDistanceBand =
  | "up_to_300m"
  | "300_to_600m"
  | "600m_to_1km"
  | "1_to_2km"
  | "over_2km"
  | "shuttle"

export type UmrahRoomTypeFilter =
  "any" | "sharing" | "quad" | "triple" | "double" | "quint"

export type UmrahRoomOccupancyKey =
  "sharing" | "quint" | "quad" | "triple" | "double"

export type UmrahDepartureTimeWindow =
  "night" | "morning" | "afternoon" | "evening"

export type UmrahBoardSort =
  "date_asc" | "price_asc" | "distance_asc" | "duration_asc"

export interface UmrahBoardFilterInput {
  departureCities: string[]
  dateWindow: string | null
  departureDateFrom: string | null
  departureDateTo: string | null
  roomType: UmrahRoomTypeFilter
  makkahDistanceBands: UmrahDistanceBand[]
  makkahRoads: string[]
  makkahHotels: string[]
  madinahDistanceBands: UmrahDistanceBand[]
  madinahRoads: string[]
  madinahHotels: string[]
  airlines: string[]
  arrivalAirports: string[]
  departureTimes: UmrahDepartureTimeWindow[]
  durations: number[]
  packageMode: "all" | "with_flight" | "land_only"
  hotelSearch: string
  maxPricePkr: number | null
  sort: UmrahBoardSort
  page: number
  pageSize: number
}

export interface PublicFlightHotelOptionDto {
  optionCode: string
  title: string
  makkahNights: number
  madinahNights: number
  makkahHotelName: string
  makkahStars: number | null
  makkahDistanceMeters: number | null
  makkahDistanceLabel: string
  makkahDistanceBand: UmrahDistanceBand
  makkahRoad: string | null
  makkahIsShuttle: boolean
  madinahHotelName: string | null
  madinahStars: number | null
  madinahDistanceMeters: number | null
  madinahDistanceLabel: string | null
  madinahDistanceBand: UmrahDistanceBand | null
  madinahRoad: string | null
  madinahIsShuttle: boolean
  sharingPricePkr: number
  quintPricePkr: number
  quadPricePkr: number
  triplePricePkr: number
  doublePricePkr: number
  childWithoutBedPricePkr: number
  infantPricePkr: number
  lowestPositivePricePkr: number | null
  lowestPositiveRoomType: UmrahRoomOccupancyKey | null
}

export interface PublicFlightGroupCardDto {
  packageId: string
  departureId: string | null
  slug: string
  batchCode: string | null
  title: string
  tier: PackageTier
  packageMode: "with_flight" | "land_only"
  durationDays: number
  makkahNights: number
  madinahNights: number
  gatewayCode: string
  gatewayCityName: string
  arrivalAirportCode: string | null
  returnAirportCode: string | null
  sectorSummary: string
  airlineName: string | null
  airlineIataCode: string | null
  airlineLogoUrl: string | null
  outboundFlightNumber: string | null
  outboundDate: string | null
  outboundDepartureTime: string | null
  outboundArrivalTime: string | null
  outboundTimeWindow: UmrahDepartureTimeWindow | null
  returnFlightNumber: string | null
  returnDate: string | null
  returnDepartureTime: string | null
  returnArrivalTime: string | null
  baggageAllowance: string | null
  mealIncluded: boolean
  isDirect: boolean
  seatsRemaining: number
  totalSeats: number
  departureStatus: "open" | "filling_fast" | "sold_out" | "land_only"
  includesVisa: boolean
  includesTransport: boolean
  includesZiyarat: boolean
  totalOptionsCount: number
  matchingOptionsCount: number
  lowestMatchingPkr: number | null
  lowestMatchingRoomType: UmrahRoomOccupancyKey | null
  previewOption: PublicFlightHotelOptionDto | null
  closestMakkahMeters: number | null
  infantPricePkr: number
  isFeatured: boolean
}

export interface UmrahBoardFacetItem {
  value: string
  label: string
  count: number
}

export interface UmrahBoardDateStripItem {
  key: string
  label: string
  departureDate: string
  returnDate: string | null
  flightCount: number
  lowestPkr: number | null
}

export interface UmrahBoardResultDto {
  dateStrip: UmrahBoardDateStripItem[]
  facets: {
    departureCities: UmrahBoardFacetItem[]
    makkahDistanceBands: UmrahBoardFacetItem[]
    makkahRoads: UmrahBoardFacetItem[]
    makkahHotels: UmrahBoardFacetItem[]
    madinahDistanceBands: UmrahBoardFacetItem[]
    madinahRoads: UmrahBoardFacetItem[]
    madinahHotels: UmrahBoardFacetItem[]
    airlines: UmrahBoardFacetItem[]
    arrivalAirports: UmrahBoardFacetItem[]
    departureTimes: UmrahBoardFacetItem[]
    durations: UmrahBoardFacetItem[]
  }
  flights: PublicFlightGroupCardDto[]
  totalFlights: number
  totalMatchingCombinations: number
  totalAllFlights: number
  page: number
  pageSize: number
  hasMore: boolean
  updatedAtIso: string
}

export interface AdminFlightHotelOptionDto extends PublicFlightHotelOptionDto {
  netSharingPkr: number | null
  netQuintPkr: number | null
  netQuadPkr: number | null
  netTriplePkr: number | null
  netDoublePkr: number | null
  netChildWithoutBedPkr: number | null
  netInfantPkr: number | null
  profitQuadPkr: number | null
  profitSharingPkr: number | null
}

export interface ServerResolvedBookingOptionPricing {
  packageId: string
  packageSlug: string
  packageTitle: string
  packageMode: "with_flight" | "land_only"
  durationDays: number
  makkahNights: number
  madinahNights: number
  includesVisa: boolean
  includesTransport: boolean
  includesZiyarat: boolean
  supplierId: string | null
  airlineId: string | null
  departureId: string | null
  departureCityId: string | null
  batchCode: string | null
  departureDate: string | null
  returnDate: string | null
  seatsRemaining: number | null
  optionCode: string
  makkahHotelName: string
  madinahHotelName: string | null
  roomType: UmrahRoomOccupancyKey
  unitRetailPkr: number
  unitNetPkr: number | null
  infantRetailPkr: number
  infantNetPkr: number | null
}

interface HotelEntry {
  key: string
  name: string
  city: "makkah" | "madinah"
  stars: number | null
  distanceMeters: number | null
  distanceBand: UmrahDistanceBand
  road: string | null
  isShuttle: boolean
}

interface InternalMatrixOption {
  publicDto: PublicFlightHotelOptionDto
  legacyPkgCode: string | null
  makkahHotelKey: string
  madinahHotelKey: string | null
  netSharingPkr: number | null
  netQuintPkr: number | null
  netQuadPkr: number | null
  netTriplePkr: number | null
  netDoublePkr: number | null
  netChildWithoutBedPkr: number | null
  netInfantPkr: number | null
  searchTextLower: string
}

interface InternalFlightEntry {
  cardBase: Omit<
    PublicFlightGroupCardDto,
    | "matchingOptionsCount"
    | "lowestMatchingPkr"
    | "lowestMatchingRoomType"
    | "previewOption"
    | "closestMakkahMeters"
  >
  supplierId: string | null
  airlineId: string | null
  departureCityId: string | null
  options: InternalMatrixOption[]
  optionByCode: Map<string, InternalMatrixOption>
}

interface FlightMatrixIndex {
  builtAtMs: number
  builtAtIso: string
  hotelsByKey: Map<string, HotelEntry>
  flights: InternalFlightEntry[]
  flightsBySlug: Map<string, InternalFlightEntry[]>
  flightsByPackageId: Map<string, InternalFlightEntry[]>
}

const CACHE_TTL_MS = 60_000

const DISTANCE_BAND_ORDER: readonly UmrahDistanceBand[] = [
  "up_to_300m",
  "300_to_600m",
  "600m_to_1km",
  "1_to_2km",
  "over_2km",
  "shuttle",
]

const DISTANCE_BAND_LABELS: Readonly<Record<UmrahDistanceBand, string>> = {
  up_to_300m: "0 – 300m (Steps to Haram)",
  "300_to_600m": "300 – 600m (Short Walk)",
  "600m_to_1km": "600m – 1 km (Walk)",
  "1_to_2km": "1 – 2 km",
  over_2km: "Over 2 km",
  shuttle: "24/7 Shuttle Service",
}

const TIME_WINDOW_ORDER: readonly UmrahDepartureTimeWindow[] = [
  "night",
  "morning",
  "afternoon",
  "evening",
]

const TIME_WINDOW_LABELS: Readonly<Record<UmrahDepartureTimeWindow, string>> = {
  night: "Night (12 AM – 6 AM)",
  morning: "Morning (6 AM – 12 PM)",
  afternoon: "Afternoon (12 PM – 6 PM)",
  evening: "Evening (6 PM – 12 AM)",
}

const globalForMatrix = globalThis as unknown as {
  __alRamlahFlightMatrixCache?: FlightMatrixIndex
  __alRamlahFlightMatrixBuildPromise?: Promise<FlightMatrixIndex>
}

export function invalidateFlightMatrixCache(): void {
  globalForMatrix.__alRamlahFlightMatrixCache = undefined
  globalForMatrix.__alRamlahFlightMatrixBuildPromise = undefined
}

export function classifyUmrahDistanceBand(
  distanceMeters: number | null | undefined,
  isShuttle: boolean
): UmrahDistanceBand {
  if (isShuttle) {
    return "shuttle"
  }
  if (
    distanceMeters === null ||
    distanceMeters === undefined ||
    !Number.isFinite(distanceMeters)
  ) {
    return "over_2km"
  }
  const m = Math.max(0, Math.round(distanceMeters))
  if (m <= 300) return "up_to_300m"
  if (m <= 600) return "300_to_600m"
  if (m <= 1000) return "600m_to_1km"
  if (m <= 2000) return "1_to_2km"
  return "over_2km"
}

function buildOptionCode(packageId: string, rawKey: string): string {
  const hex = crypto
    .createHash("sha256")
    .update(`${packageId}:${rawKey}`)
    .digest("hex")
    .slice(0, 8)
    .toUpperCase()
  return `OPT-${hex}`
}

function parseMinutesFromTimeString(
  raw: string | null | undefined
): number | null {
  if (!raw) return null
  const trimmed = raw.trim()
  const amPmMatch = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(trimmed)
  if (amPmMatch) {
    let hh = Number.parseInt(amPmMatch[1]!, 10)
    const mm = Number.parseInt(amPmMatch[2]!, 10)
    const period = amPmMatch[3]!.toUpperCase()
    if (period === "PM" && hh < 12) hh += 12
    if (period === "AM" && hh === 12) hh = 0
    if (hh >= 0 && hh < 24 && mm >= 0 && mm < 60) {
      return hh * 60 + mm
    }
  }
  const h24Match = /\b(\d{1,2}):(\d{2})\b/.exec(trimmed)
  if (h24Match) {
    const hh = Number.parseInt(h24Match[1]!, 10)
    const mm = Number.parseInt(h24Match[2]!, 10)
    if (hh >= 0 && hh < 24 && mm >= 0 && mm < 60) {
      return hh * 60 + mm
    }
  }
  return null
}

function classifyTimeWindow(
  rawTime: string | null | undefined
): UmrahDepartureTimeWindow | null {
  const mins = parseMinutesFromTimeString(rawTime)
  if (mins === null) return null
  const hour = Math.floor(mins / 60)
  if (hour < 6) return "night"
  if (hour < 12) return "morning"
  if (hour < 18) return "afternoon"
  return "evening"
}

function parseMetersFromDistanceLabel(
  raw: string | null | undefined
): number | null {
  if (!raw) return null
  const mMatch = /(\d{1,5})\s*m\b/i.exec(raw)
  if (mMatch?.[1]) {
    return Number.parseInt(mMatch[1], 10)
  }
  const kmMatch = /(\d+(?:\.\d+)?)\s*km\b/i.exec(raw)
  if (kmMatch?.[1]) {
    return Math.round(Number.parseFloat(kmMatch[1]) * 1000)
  }
  return null
}

function toPositiveIntOrNull(val: unknown): number | null {
  if (typeof val !== "number" || !Number.isFinite(val) || val <= 0) {
    return null
  }
  return Math.round(val)
}

function toNonNegInt(val: unknown): number {
  if (typeof val !== "number" || !Number.isFinite(val) || val <= 0) {
    return 0
  }
  return Math.round(val)
}

function toTrimmedStringOrNull(val: unknown): string | null {
  if (typeof val !== "string") return null
  const t = val.trim()
  return t || null
}

function computeLowestOptionPrice(prices: {
  sharingPricePkr: number
  quintPricePkr: number
  quadPricePkr: number
  triplePricePkr: number
  doublePricePkr: number
}): {
  lowestPositivePricePkr: number | null
  lowestPositiveRoomType: UmrahRoomOccupancyKey | null
} {
  const entries: Array<[UmrahRoomOccupancyKey, number]> = [
    ["sharing", prices.sharingPricePkr],
    ["quint", prices.quintPricePkr],
    ["quad", prices.quadPricePkr],
    ["triple", prices.triplePricePkr],
    ["double", prices.doublePricePkr],
  ]

  let bestPrice = Number.MAX_SAFE_INTEGER
  let bestRoom: UmrahRoomOccupancyKey | null = null
  for (const [room, val] of entries) {
    if (val > 0 && val < bestPrice) {
      bestPrice = val
      bestRoom = room
    }
  }
  return {
    lowestPositivePricePkr: bestRoom ? bestPrice : null,
    lowestPositiveRoomType: bestRoom,
  }
}

function getOptionPriceForRoom(
  opt: PublicFlightHotelOptionDto,
  roomType: UmrahRoomTypeFilter
): number | null {
  if (roomType === "any") {
    return opt.lowestPositivePricePkr
  }
  const raw =
    roomType === "sharing"
      ? opt.sharingPricePkr
      : roomType === "quint"
        ? opt.quintPricePkr
        : roomType === "quad"
          ? opt.quadPricePkr
          : roomType === "triple"
            ? opt.triplePricePkr
            : opt.doublePricePkr
  return raw > 0 ? raw : null
}

interface RawHotelPayloadShape {
  name?: unknown
  stars?: unknown
  distanceMeters?: unknown
  isShuttle?: unknown
  road?: unknown
}

interface RawTrueNetPayloadShape {
  sharing?: unknown
  quint?: unknown
  quad?: unknown
  triple?: unknown
  double?: unknown
  childWithoutBed?: unknown
  infant?: unknown
}

interface RawHotelOptionPayloadShape {
  optionRef?: unknown
  title?: unknown
  makkahNights?: unknown
  madinahNights?: unknown
  makkahHotel?: unknown
  madinahHotel?: unknown
  trueNetPkr?: unknown
}

interface RawOutboundFlightShape {
  flightNumber?: unknown
  departureDate?: unknown
  departureTime?: unknown
  arrivalTime?: unknown
  baggage?: unknown
  mealIncluded?: unknown
  isDirect?: unknown
}

interface RawReturnFlightShape {
  flightNumber?: unknown
  departureDate?: unknown
  departureTime?: unknown
  arrivalTime?: unknown
  baggage?: unknown
}

interface RawSyncPackagePayloadShape {
  vendorExternalRef?: unknown
  gatewayCode?: unknown
  arrivalAirportCode?: unknown
  returnAirportCode?: unknown
  sectorSummary?: unknown
  airlineName?: unknown
  airlineIataCode?: unknown
  outboundFlight?: unknown
  returnFlight?: unknown
  makkahHotel?: unknown
  madinahHotel?: unknown
  trueNetPkr?: unknown
  hotelOptions?: unknown
}

function registerHotelEntry(
  hotelsByKey: Map<string, HotelEntry>,
  input: {
    name: string
    city: "makkah" | "madinah"
    stars: number | null
    distanceMeters: number | null
    road: string | null
    isShuttle: boolean
  }
): HotelEntry {
  const cleanName = sanitizeVendorFreeText(input.name) || input.name.trim()
  const key = `${input.city}::${cleanName.toLowerCase()}`
  const existing = hotelsByKey.get(key)
  const band = classifyUmrahDistanceBand(input.distanceMeters, input.isShuttle)
  const cleanRoad = input.road
    ? sanitizeVendorFreeText(input.road) || null
    : null

  if (existing) {
    if (existing.stars === null && input.stars !== null) {
      existing.stars = input.stars
    }
    if (existing.distanceMeters === null && input.distanceMeters !== null) {
      existing.distanceMeters = input.distanceMeters
      existing.distanceBand = classifyUmrahDistanceBand(
        input.distanceMeters,
        existing.isShuttle
      )
    }
    if (!existing.road && cleanRoad) {
      existing.road = cleanRoad
    }
    return existing
  }

  const created: HotelEntry = {
    key,
    name: cleanName,
    city: input.city,
    stars: input.stars,
    distanceMeters: input.distanceMeters,
    distanceBand: band,
    road: cleanRoad,
    isShuttle: input.isShuttle,
  }
  hotelsByKey.set(key, created)
  return created
}

function buildOptionFromSyncPayload(
  packageId: string,
  optIndex: number,
  rawOpt: RawHotelOptionPayloadShape,
  fallbackMakkahNights: number,
  fallbackMadinahNights: number,
  markupMode: MarkupMode,
  markupValue: number,
  fallbackInfantPkr: number,
  hotelsByKey: Map<string, HotelEntry>
): InternalMatrixOption | null {
  const rawMakkah =
    rawOpt.makkahHotel && typeof rawOpt.makkahHotel === "object"
      ? (rawOpt.makkahHotel as RawHotelPayloadShape)
      : null
  if (!rawMakkah) return null

  const makkahName = toTrimmedStringOrNull(rawMakkah.name)
  if (!makkahName) return null

  const makkahShuttle = rawMakkah.isShuttle === true
  const makkahMeters =
    typeof rawMakkah.distanceMeters === "number" &&
    Number.isFinite(rawMakkah.distanceMeters)
      ? Math.max(0, Math.round(rawMakkah.distanceMeters))
      : null
  const makkahStars = normalizeHotelStarRating(
    typeof rawMakkah.stars === "number" ? rawMakkah.stars : null
  )
  const makkahRoadRaw = toTrimmedStringOrNull(rawMakkah.road)
  const makkahEntry = registerHotelEntry(hotelsByKey, {
    name: makkahName,
    city: "makkah",
    stars: makkahStars,
    distanceMeters: makkahMeters,
    road: makkahRoadRaw,
    isShuttle: makkahShuttle,
  })

  const rawMadinah =
    rawOpt.madinahHotel && typeof rawOpt.madinahHotel === "object"
      ? (rawOpt.madinahHotel as RawHotelPayloadShape)
      : null
  const madinahName = rawMadinah ? toTrimmedStringOrNull(rawMadinah.name) : null
  let madinahEntry: HotelEntry | null = null
  if (madinahName && rawMadinah) {
    const madinahShuttle = rawMadinah.isShuttle === true
    const madinahMeters =
      typeof rawMadinah.distanceMeters === "number" &&
      Number.isFinite(rawMadinah.distanceMeters)
        ? Math.max(0, Math.round(rawMadinah.distanceMeters))
        : null
    const madinahStars = normalizeHotelStarRating(
      typeof rawMadinah.stars === "number" ? rawMadinah.stars : null
    )
    const madinahRoadRaw = toTrimmedStringOrNull(rawMadinah.road)
    madinahEntry = registerHotelEntry(hotelsByKey, {
      name: madinahName,
      city: "madinah",
      stars: madinahStars,
      distanceMeters: madinahMeters,
      road: madinahRoadRaw,
      isShuttle: madinahShuttle,
    })
  }

  const netObj =
    rawOpt.trueNetPkr && typeof rawOpt.trueNetPkr === "object"
      ? (rawOpt.trueNetPkr as RawTrueNetPayloadShape)
      : {}

  const netSharing = toPositiveIntOrNull(netObj.sharing)
  const netQuint = toPositiveIntOrNull(netObj.quint)
  const netQuad = toPositiveIntOrNull(netObj.quad)
  const netTriple = toPositiveIntOrNull(netObj.triple)
  const netDouble = toPositiveIntOrNull(netObj.double)
  const netChildWithoutBed = toPositiveIntOrNull(netObj.childWithoutBed)
  const netInfant = toPositiveIntOrNull(netObj.infant)

  const sharingPricePkr = computeVendorRetailPricePkr(
    netSharing,
    markupMode,
    markupValue
  )
  const quintPricePkr = computeVendorRetailPricePkr(
    netQuint,
    markupMode,
    markupValue
  )
  const quadPricePkr = computeVendorRetailPricePkr(
    netQuad,
    markupMode,
    markupValue
  )
  const triplePricePkr = computeVendorRetailPricePkr(
    netTriple,
    markupMode,
    markupValue
  )
  const doublePricePkr = computeVendorRetailPricePkr(
    netDouble,
    markupMode,
    markupValue
  )
  const childWithoutBedPricePkr = computeVendorRetailPricePkr(
    netChildWithoutBed,
    markupMode,
    markupValue
  )
  const infantPricePkr = netInfant ?? fallbackInfantPkr

  const rawRef = toTrimmedStringOrNull(rawOpt.optionRef) ?? `opt-${optIndex}`
  const optionCode = buildOptionCode(packageId, rawRef)
  const makkahNights =
    typeof rawOpt.makkahNights === "number" && rawOpt.makkahNights >= 0
      ? Math.round(rawOpt.makkahNights)
      : fallbackMakkahNights
  const madinahNights =
    typeof rawOpt.madinahNights === "number" && rawOpt.madinahNights >= 0
      ? Math.round(rawOpt.madinahNights)
      : fallbackMadinahNights

  const cleanTitle = madinahEntry
    ? `${makkahEntry.name} & ${madinahEntry.name}`
    : makkahEntry.name

  const { lowestPositivePricePkr, lowestPositiveRoomType } =
    computeLowestOptionPrice({
      sharingPricePkr,
      quintPricePkr,
      quadPricePkr,
      triplePricePkr,
      doublePricePkr,
    })

  const publicDto: PublicFlightHotelOptionDto = {
    optionCode,
    title: cleanTitle,
    makkahNights,
    madinahNights,
    makkahHotelName: makkahEntry.name,
    makkahStars: makkahEntry.stars,
    makkahDistanceMeters: makkahEntry.distanceMeters,
    makkahDistanceLabel: formatVendorHotelDistanceLabel(
      makkahEntry.distanceMeters,
      makkahEntry.isShuttle,
      makkahEntry.road
    ),
    makkahDistanceBand: makkahEntry.distanceBand,
    makkahRoad: makkahEntry.road,
    makkahIsShuttle: makkahEntry.isShuttle,
    madinahHotelName: madinahEntry?.name ?? null,
    madinahStars: madinahEntry?.stars ?? null,
    madinahDistanceMeters: madinahEntry?.distanceMeters ?? null,
    madinahDistanceLabel: madinahEntry
      ? formatVendorHotelDistanceLabel(
          madinahEntry.distanceMeters,
          madinahEntry.isShuttle,
          madinahEntry.road
        )
      : null,
    madinahDistanceBand: madinahEntry?.distanceBand ?? null,
    madinahRoad: madinahEntry?.road ?? null,
    madinahIsShuttle: madinahEntry?.isShuttle ?? false,
    sharingPricePkr,
    quintPricePkr,
    quadPricePkr,
    triplePricePkr,
    doublePricePkr,
    childWithoutBedPricePkr,
    infantPricePkr,
    lowestPositivePricePkr,
    lowestPositiveRoomType,
  }

  return {
    publicDto,
    legacyPkgCode: null,
    makkahHotelKey: makkahEntry.key,
    madinahHotelKey: madinahEntry?.key ?? null,
    netSharingPkr: netSharing,
    netQuintPkr: netQuint,
    netQuadPkr: netQuad,
    netTriplePkr: netTriple,
    netDoublePkr: netDouble,
    netChildWithoutBedPkr: netChildWithoutBed,
    netInfantPkr: netInfant,
    searchTextLower: [
      makkahEntry.name,
      makkahEntry.road ?? "",
      madinahEntry?.name ?? "",
      madinahEntry?.road ?? "",
    ]
      .join(" ")
      .toLowerCase(),
  }
}

async function buildFlightMatrixIndex(): Promise<FlightMatrixIndex> {
  const todayPktIso = getTodayPktIso()

  const [
    pkgRows,
    depRows,
    airlineRows,
    cityRows,
    hotelRows,
    supplierRows,
    syncRows,
  ] = await Promise.all([
    db
      .select()
      .from(schema.groupPackages)
      .where(eq(schema.groupPackages.isActive, true))
      .orderBy(asc(schema.groupPackages.sortOrder)),
    db
      .select()
      .from(schema.groupDepartures)
      .where(
        and(
          ne(schema.groupDepartures.status, "closed"),
          gte(schema.groupDepartures.departureDate, todayPktIso)
        )
      )
      .orderBy(asc(schema.groupDepartures.departureDate)),
    db.select().from(schema.airlines),
    db.select().from(schema.departureCities),
    db.select().from(schema.hotels),
    db.select().from(schema.suppliers),
    db
      .select({
        publishedPackageId: schema.vendorSyncItems.publishedPackageId,
        payloadJson: schema.vendorSyncItems.payloadJson,
      })
      .from(schema.vendorSyncItems)
      .where(
        and(
          eq(schema.vendorSyncItems.itemKind, "umrah_package"),
          eq(schema.vendorSyncItems.status, "published")
        )
      ),
  ])

  const hotelsByKey = new Map<string, HotelEntry>()
  const hotelById = new Map<string, HotelEntry>()
  for (const h of hotelRows) {
    const cleanRoad = sanitizePublicLocationNotes(h.locationNotes)
    const entry = registerHotelEntry(hotelsByKey, {
      name: h.name,
      city: h.city,
      stars: normalizeHotelStarRating(h.starRating),
      distanceMeters: h.distanceMeters,
      road: cleanRoad,
      isShuttle: h.accessType === "shuttle",
    })
    hotelById.set(h.id, entry)
  }

  const airlineById = new Map(airlineRows.map((a) => [a.id, a]))
  const cityById = new Map(cityRows.map((c) => [c.id, c]))
  const supplierById = new Map(supplierRows.map((s) => [s.id, s]))

  const syncPayloadByPkgId = new Map<string, RawSyncPackagePayloadShape>()
  for (const row of syncRows) {
    if (
      row.publishedPackageId &&
      row.payloadJson &&
      typeof row.payloadJson === "object"
    ) {
      syncPayloadByPkgId.set(
        row.publishedPackageId,
        row.payloadJson as RawSyncPackagePayloadShape
      )
    }
  }

  const depsByPackageId = new Map<
    string,
    Array<typeof schema.groupDepartures.$inferSelect>
  >()
  for (const dep of depRows) {
    const list = depsByPackageId.get(dep.packageId) ?? []
    list.push(dep)
    depsByPackageId.set(dep.packageId, list)
  }

  const flights: InternalFlightEntry[] = []
  const flightsBySlug = new Map<string, InternalFlightEntry[]>()
  const flightsByPackageId = new Map<string, InternalFlightEntry[]>()

  for (const pkg of pkgRows) {
    const airline = pkg.airlineId
      ? (airlineById.get(pkg.airlineId) ?? null)
      : null
    const supplier = pkg.supplierId
      ? (supplierById.get(pkg.supplierId) ?? null)
      : null
    const markupMode: MarkupMode =
      pkg.markupMode ?? supplier?.umrahMarkupMode ?? "fixed_pkr"
    const markupValue = pkg.markupValue ?? supplier?.umrahMarkupValue ?? 0

    const syncPayload = syncPayloadByPkgId.get(pkg.id)
    const multiOpts = parseMultiHotelOptionsJsonb(pkg.multiHotelOptions)
    const hasManualMultiOptions = multiOpts.length > 0

    const rawSyncOptions =
      !hasManualMultiOptions &&
      syncPayload &&
      Array.isArray(syncPayload.hotelOptions) &&
      syncPayload.hotelOptions.length > 0
        ? (syncPayload.hotelOptions as RawHotelOptionPayloadShape[])
        : null

    const buildLeadAndManualOptions = (
      depOverride?: typeof schema.groupDepartures.$inferSelect | null
    ): InternalMatrixOption[] => {
      const result: InternalMatrixOption[] = []
      const makkahFromRel = pkg.makkahHotelId
        ? (hotelById.get(pkg.makkahHotelId) ?? null)
        : null
      const madinahFromRel = pkg.madinahHotelId
        ? (hotelById.get(pkg.madinahHotelId) ?? null)
        : null

      const syncMakkah =
        syncPayload?.makkahHotel && typeof syncPayload.makkahHotel === "object"
          ? (syncPayload.makkahHotel as RawHotelPayloadShape)
          : null
      const syncMadinah =
        syncPayload?.madinahHotel &&
        typeof syncPayload.madinahHotel === "object"
          ? (syncPayload.madinahHotel as RawHotelPayloadShape)
          : null

      const makkahName =
        makkahFromRel?.name ??
        toTrimmedStringOrNull(pkg.makkahHotelNameSnapshot) ??
        toTrimmedStringOrNull(syncMakkah?.name) ??
        "Makkah Hotel"
      const makkahShuttle =
        makkahFromRel?.isShuttle ??
        Boolean(pkg.makkahIsShuttle || syncMakkah?.isShuttle === true)
      const makkahMeters =
        makkahFromRel?.distanceMeters ??
        pkg.makkahDistanceMeters ??
        (typeof syncMakkah?.distanceMeters === "number"
          ? Math.round(syncMakkah.distanceMeters)
          : null)
      const makkahStars =
        makkahFromRel?.stars ??
        normalizeHotelStarRating(pkg.makkahStars) ??
        normalizeHotelStarRating(
          typeof syncMakkah?.stars === "number" ? syncMakkah.stars : null
        )
      const makkahRoad =
        makkahFromRel?.road ?? toTrimmedStringOrNull(syncMakkah?.road)

      const makkahEntry = registerHotelEntry(hotelsByKey, {
        name: makkahName,
        city: "makkah",
        stars: makkahStars,
        distanceMeters: makkahMeters,
        road: makkahRoad,
        isShuttle: makkahShuttle,
      })

      const madinahName =
        madinahFromRel?.name ??
        toTrimmedStringOrNull(pkg.madinahHotelNameSnapshot) ??
        toTrimmedStringOrNull(syncMadinah?.name)
      const madinahEntry = madinahName
        ? registerHotelEntry(hotelsByKey, {
            name: madinahName,
            city: "madinah",
            stars:
              madinahFromRel?.stars ??
              normalizeHotelStarRating(pkg.madinahStars) ??
              normalizeHotelStarRating(
                typeof syncMadinah?.stars === "number"
                  ? syncMadinah.stars
                  : null
              ),
            distanceMeters:
              madinahFromRel?.distanceMeters ??
              pkg.madinahDistanceMeters ??
              (typeof syncMadinah?.distanceMeters === "number"
                ? Math.round(syncMadinah.distanceMeters)
                : null),
            road:
              madinahFromRel?.road ?? toTrimmedStringOrNull(syncMadinah?.road),
            isShuttle:
              madinahFromRel?.isShuttle ??
              Boolean(pkg.madinahIsShuttle || syncMadinah?.isShuttle === true),
          })
        : null

      const sharingPricePkr = toNonNegInt(
        depOverride?.sharingPriceOverridePkr ?? pkg.sharingPricePkr
      )
      const quintPricePkr = toNonNegInt(
        depOverride?.quintPriceOverridePkr ?? pkg.quintPricePkr
      )
      const quadPricePkr = toNonNegInt(
        depOverride?.quadPriceOverridePkr ?? pkg.quadPricePkr
      )
      const triplePricePkr = toNonNegInt(
        depOverride?.triplePriceOverridePkr ?? pkg.triplePricePkr
      )
      const doublePricePkr = toNonNegInt(
        depOverride?.doublePriceOverridePkr ?? pkg.doublePricePkr
      )
      const childWithoutBedPricePkr = toNonNegInt(pkg.childWithoutBedPricePkr)
      const infantPricePkr = toNonNegInt(pkg.infantPricePkr)

      const { lowestPositivePricePkr, lowestPositiveRoomType } =
        computeLowestOptionPrice({
          sharingPricePkr,
          quintPricePkr,
          quadPricePkr,
          triplePricePkr,
          doublePricePkr,
        })

      const leadCode = buildOptionCode(pkg.id, pkg.vendorExternalRef || "lead")
      result.push({
        publicDto: {
          optionCode: leadCode,
          title: madinahEntry
            ? `${makkahEntry.name} & ${madinahEntry.name}`
            : makkahEntry.name,
          makkahNights: pkg.makkahNights,
          madinahNights: pkg.madinahNights,
          makkahHotelName: makkahEntry.name,
          makkahStars: makkahEntry.stars,
          makkahDistanceMeters: makkahEntry.distanceMeters,
          makkahDistanceLabel: formatVendorHotelDistanceLabel(
            makkahEntry.distanceMeters,
            makkahEntry.isShuttle,
            makkahEntry.road
          ),
          makkahDistanceBand: makkahEntry.distanceBand,
          makkahRoad: makkahEntry.road,
          makkahIsShuttle: makkahEntry.isShuttle,
          madinahHotelName: madinahEntry?.name ?? null,
          madinahStars: madinahEntry?.stars ?? null,
          madinahDistanceMeters: madinahEntry?.distanceMeters ?? null,
          madinahDistanceLabel: madinahEntry
            ? formatVendorHotelDistanceLabel(
                madinahEntry.distanceMeters,
                madinahEntry.isShuttle,
                madinahEntry.road
              )
            : null,
          madinahDistanceBand: madinahEntry?.distanceBand ?? null,
          madinahRoad: madinahEntry?.road ?? null,
          madinahIsShuttle: madinahEntry?.isShuttle ?? false,
          sharingPricePkr,
          quintPricePkr,
          quadPricePkr,
          triplePricePkr,
          doublePricePkr,
          childWithoutBedPricePkr,
          infantPricePkr,
          lowestPositivePricePkr,
          lowestPositiveRoomType,
        },
        legacyPkgCode: null,
        makkahHotelKey: makkahEntry.key,
        madinahHotelKey: madinahEntry?.key ?? null,
        netSharingPkr: pkg.netSharingPkr ?? null,
        netQuintPkr: pkg.netQuintPkr ?? null,
        netQuadPkr: pkg.netQuadPkr ?? null,
        netTriplePkr: pkg.netTriplePkr ?? null,
        netDoublePkr: pkg.netDoublePkr ?? null,
        netChildWithoutBedPkr: pkg.netChildWithoutBedPkr ?? null,
        netInfantPkr: pkg.netInfantPkr ?? null,
        searchTextLower: [
          makkahEntry.name,
          makkahEntry.road ?? "",
          madinahEntry?.name ?? "",
          madinahEntry?.road ?? "",
        ]
          .join(" ")
          .toLowerCase(),
      })

      for (let i = 0; i < multiOpts.length; i += 1) {
        const opt = multiOpts[i]!
        const mShuttle = Boolean(
          opt.makkahShuttle || /shuttle/i.test(opt.makkahDistance)
        )
        const mMeters = parseMetersFromDistanceLabel(opt.makkahDistance)
        const mKnown = hotelsByKey.get(
          `makkah::${opt.makkahHotelName.trim().toLowerCase()}`
        )
        const mEntry = registerHotelEntry(hotelsByKey, {
          name: opt.makkahHotelName,
          city: "makkah",
          stars: mKnown?.stars ?? null,
          distanceMeters: mKnown?.distanceMeters ?? mMeters,
          road: mKnown?.road ?? null,
          isShuttle: mKnown?.isShuttle ?? mShuttle,
        })

        const dShuttle = Boolean(
          opt.madinahShuttle || /shuttle/i.test(opt.madinahDistance)
        )
        const dMeters = parseMetersFromDistanceLabel(opt.madinahDistance)
        const dKnown = opt.madinahHotelName
          ? hotelsByKey.get(
              `madinah::${opt.madinahHotelName.trim().toLowerCase()}`
            )
          : undefined
        const dEntry = opt.madinahHotelName
          ? registerHotelEntry(hotelsByKey, {
              name: opt.madinahHotelName,
              city: "madinah",
              stars: dKnown?.stars ?? null,
              distanceMeters: dKnown?.distanceMeters ?? dMeters,
              road: dKnown?.road ?? null,
              isShuttle: dKnown?.isShuttle ?? dShuttle,
            })
          : null

        const optSharing = toNonNegInt(opt.sharingPricePkr)
        const optQuint = toNonNegInt(opt.quintPricePkr)
        const optQuad = toNonNegInt(opt.quadPricePkr)
        const optTriple = toNonNegInt(opt.triplePricePkr)
        const optDouble = toNonNegInt(opt.doublePricePkr)
        const optLowest = computeLowestOptionPrice({
          sharingPricePkr: optSharing,
          quintPricePkr: optQuint,
          quadPricePkr: optQuad,
          triplePricePkr: optTriple,
          doublePricePkr: optDouble,
        })

        const optCode = buildOptionCode(
          pkg.id,
          opt.vendorExternalRef || opt.pkgCode || `multi-${i}`
        )
        result.push({
          publicDto: {
            optionCode: optCode,
            title: dEntry ? `${mEntry.name} & ${dEntry.name}` : mEntry.name,
            makkahNights: pkg.makkahNights,
            madinahNights: pkg.madinahNights,
            makkahHotelName: mEntry.name,
            makkahStars: mEntry.stars,
            makkahDistanceMeters: mEntry.distanceMeters,
            makkahDistanceLabel:
              opt.makkahDistance ||
              formatVendorHotelDistanceLabel(
                mEntry.distanceMeters,
                mEntry.isShuttle,
                mEntry.road
              ),
            makkahDistanceBand: mEntry.distanceBand,
            makkahRoad: mEntry.road,
            makkahIsShuttle: mEntry.isShuttle,
            madinahHotelName: dEntry?.name ?? null,
            madinahStars: dEntry?.stars ?? null,
            madinahDistanceMeters: dEntry?.distanceMeters ?? null,
            madinahDistanceLabel:
              opt.madinahDistance ||
              (dEntry
                ? formatVendorHotelDistanceLabel(
                    dEntry.distanceMeters,
                    dEntry.isShuttle,
                    dEntry.road
                  )
                : null),
            madinahDistanceBand: dEntry?.distanceBand ?? null,
            madinahRoad: dEntry?.road ?? null,
            madinahIsShuttle: dEntry?.isShuttle ?? false,
            sharingPricePkr: optSharing,
            quintPricePkr: optQuint,
            quadPricePkr: optQuad,
            triplePricePkr: optTriple,
            doublePricePkr: optDouble,
            childWithoutBedPricePkr,
            infantPricePkr,
            lowestPositivePricePkr: optLowest.lowestPositivePricePkr,
            lowestPositiveRoomType: optLowest.lowestPositiveRoomType,
          },
          legacyPkgCode: opt.pkgCode,
          makkahHotelKey: mEntry.key,
          madinahHotelKey: dEntry?.key ?? null,
          netSharingPkr: opt.netSharingPkr ?? null,
          netQuintPkr: opt.netQuintPkr ?? null,
          netQuadPkr: opt.netQuadPkr ?? null,
          netTriplePkr: opt.netTriplePkr ?? null,
          netDoublePkr: opt.netDoublePkr ?? null,
          netChildWithoutBedPkr: pkg.netChildWithoutBedPkr ?? null,
          netInfantPkr: pkg.netInfantPkr ?? null,
          searchTextLower: [
            mEntry.name,
            mEntry.road ?? "",
            dEntry?.name ?? "",
            dEntry?.road ?? "",
          ]
            .join(" ")
            .toLowerCase(),
        })
      }

      return result
    }

    // Build shared matrix options once per package when sourced from vendor_sync_items.hotelOptions
    let sharedSyncMatrixOptions: InternalMatrixOption[] | null = null
    if (rawSyncOptions) {
      const built: InternalMatrixOption[] = []
      const seenCodes = new Set<string>()
      for (let i = 0; i < rawSyncOptions.length; i += 1) {
        const parsedOpt = buildOptionFromSyncPayload(
          pkg.id,
          i,
          rawSyncOptions[i]!,
          pkg.makkahNights,
          pkg.madinahNights,
          markupMode,
          markupValue,
          toNonNegInt(pkg.infantPricePkr),
          hotelsByKey
        )
        if (!parsedOpt || seenCodes.has(parsedOpt.publicDto.optionCode)) {
          continue
        }
        seenCodes.add(parsedOpt.publicDto.optionCode)
        built.push(parsedOpt)
      }
      if (built.length > 0) {
        sharedSyncMatrixOptions = built
      }
    }

    const pkgDepartures = depsByPackageId.get(pkg.id) ?? []

    const pushFlightEntry = (
      dep: typeof schema.groupDepartures.$inferSelect | null,
      entryOptions: InternalMatrixOption[]
    ): void => {
      if (entryOptions.length === 0) return

      const depCity = dep ? (cityById.get(dep.departureCityId) ?? null) : null
      const syncOutbound =
        syncPayload?.outboundFlight &&
        typeof syncPayload.outboundFlight === "object"
          ? (syncPayload.outboundFlight as RawOutboundFlightShape)
          : null
      const syncReturn =
        syncPayload?.returnFlight &&
        typeof syncPayload.returnFlight === "object"
          ? (syncPayload.returnFlight as RawReturnFlightShape)
          : null

      const gatewayCode =
        pkg.packageMode === "land_only" && !depCity
          ? "KSA"
          : (
              depCity?.airportCode ??
              toTrimmedStringOrNull(syncPayload?.gatewayCode) ??
              "LHE"
            ).toUpperCase()

      const gatewayCityInfo = resolveAnyPakistanGatewayCity(gatewayCode)
      const gatewayCityName =
        pkg.packageMode === "land_only" && !depCity
          ? "Land-Only (Flexible Arrival)"
          : (gatewayCityInfo?.cityName ?? depCity?.cityName ?? gatewayCode)

      const arrivalAirportCode =
        toTrimmedStringOrNull(syncPayload?.arrivalAirportCode)?.toUpperCase() ??
        (pkg.packageMode === "land_only" ? null : "JED")
      const returnAirportCode =
        toTrimmedStringOrNull(syncPayload?.returnAirportCode)?.toUpperCase() ??
        arrivalAirportCode

      const rawSectorSummary =
        toTrimmedStringOrNull(dep?.routingNote) ??
        toTrimmedStringOrNull(syncPayload?.sectorSummary) ??
        (pkg.packageMode === "land_only"
          ? "Land-Only Hotel & Ground Arrangement"
          : `${gatewayCode}-${arrivalAirportCode ?? "JED"}`)
      const sectorSummary =
        sanitizeVendorFreeText(rawSectorSummary) || rawSectorSummary

      const outboundDepartureTime =
        toTrimmedStringOrNull(syncOutbound?.departureTime) ??
        /\b(\d{1,2}:\d{2})\b/.exec(dep?.flightScheduleSummary ?? "")?.[1] ??
        null
      const outboundArrivalTime = toTrimmedStringOrNull(
        syncOutbound?.arrivalTime
      )
      const returnDepartureTime = toTrimmedStringOrNull(
        syncReturn?.departureTime
      )
      const returnArrivalTime = toTrimmedStringOrNull(syncReturn?.arrivalTime)

      const optionByCode = new Map<string, InternalMatrixOption>()
      for (const opt of entryOptions) {
        optionByCode.set(opt.publicDto.optionCode, opt)
        if (opt.legacyPkgCode) {
          optionByCode.set(opt.legacyPkgCode, opt)
        }
      }

      const seatsRemaining = dep
        ? Math.max(0, dep.totalSeats - dep.bookedSeats)
        : 50
      const totalSeats = dep ? dep.totalSeats : 50
      const departureStatus: PublicFlightGroupCardDto["departureStatus"] = dep
        ? dep.status === "closed"
          ? "sold_out"
          : dep.status
        : "land_only"

      const rawBatchCode = dep?.batchCode ?? null
      const safeBatchCode =
        rawBatchCode && /^(?:sar|upk|tfc|saer|upsky)-/i.test(rawBatchCode)
          ? `ART-UF-${crypto
              .createHash("sha256")
              .update(dep?.id ?? pkg.id)
              .digest("hex")
              .slice(0, 8)
              .toUpperCase()}`
          : rawBatchCode

      const fallbackAirlineNameRaw =
        pkg.packageMode === "land_only"
          ? null
          : toTrimmedStringOrNull(syncPayload?.airlineName)
      const safeFallbackAirlineName = fallbackAirlineNameRaw
        ? sanitizeVendorFreeText(fallbackAirlineNameRaw) ||
          fallbackAirlineNameRaw
        : null

      const entry: InternalFlightEntry = {
        cardBase: {
          packageId: pkg.id,
          departureId: dep?.id ?? null,
          slug: pkg.slug,
          batchCode: safeBatchCode,
          title: sanitizeVendorFreeText(pkg.title) || pkg.title,
          tier: pkg.tier,
          packageMode: pkg.packageMode,
          durationDays: pkg.durationDays,
          makkahNights: pkg.makkahNights,
          madinahNights: pkg.madinahNights,
          gatewayCode,
          gatewayCityName,
          arrivalAirportCode,
          returnAirportCode,
          sectorSummary,
          airlineName: airline?.name ?? safeFallbackAirlineName,
          airlineIataCode:
            airline?.iataCode ??
            (pkg.packageMode === "land_only"
              ? null
              : toTrimmedStringOrNull(syncPayload?.airlineIataCode)),
          airlineLogoUrl: airline?.logoUrl ?? null,
          outboundFlightNumber:
            dep?.outboundFlightNumber ??
            toTrimmedStringOrNull(syncOutbound?.flightNumber),
          outboundDate: dep?.departureDate ?? null,
          outboundDepartureTime,
          outboundArrivalTime,
          outboundTimeWindow: classifyTimeWindow(outboundDepartureTime),
          returnFlightNumber:
            dep?.returnFlightNumber ??
            toTrimmedStringOrNull(syncReturn?.flightNumber),
          returnDate: dep?.returnDate ?? null,
          returnDepartureTime,
          returnArrivalTime,
          baggageAllowance:
            dep?.baggageAllowance ??
            toTrimmedStringOrNull(syncOutbound?.baggage) ??
            toTrimmedStringOrNull(syncReturn?.baggage),
          mealIncluded: syncOutbound?.mealIncluded === true,
          isDirect:
            syncOutbound?.isDirect !== undefined
              ? syncOutbound.isDirect === true
              : (airline?.isDirectAvailable ?? true),
          seatsRemaining,
          totalSeats,
          departureStatus,
          includesVisa: pkg.includesVisa,
          includesTransport: pkg.includesTransport,
          includesZiyarat: pkg.includesZiyarat,
          totalOptionsCount: entryOptions.length,
          infantPricePkr: toNonNegInt(pkg.infantPricePkr),
          isFeatured: pkg.isFeatured,
        },
        supplierId: pkg.supplierId ?? null,
        airlineId: pkg.airlineId ?? null,
        departureCityId: dep?.departureCityId ?? null,
        options: entryOptions,
        optionByCode,
      }

      flights.push(entry)
      const slugList = flightsBySlug.get(pkg.slug.toLowerCase()) ?? []
      slugList.push(entry)
      flightsBySlug.set(pkg.slug.toLowerCase(), slugList)

      const idList = flightsByPackageId.get(pkg.id) ?? []
      idList.push(entry)
      flightsByPackageId.set(pkg.id, idList)
    }

    if (pkgDepartures.length > 0) {
      for (const dep of pkgDepartures) {
        const entryOptions =
          sharedSyncMatrixOptions ?? buildLeadAndManualOptions(dep)
        pushFlightEntry(dep, entryOptions)
      }
    } else if (pkg.packageMode === "land_only") {
      const entryOptions =
        sharedSyncMatrixOptions ?? buildLeadAndManualOptions(null)
      pushFlightEntry(null, entryOptions)
    }
  }

  return {
    builtAtMs: Date.now(),
    builtAtIso: new Date().toISOString(),
    hotelsByKey,
    flights,
    flightsBySlug,
    flightsByPackageId,
  }
}

async function getFlightMatrixIndex(): Promise<FlightMatrixIndex> {
  const cached = globalForMatrix.__alRamlahFlightMatrixCache
  if (cached && Date.now() - cached.builtAtMs < CACHE_TTL_MS) {
    return cached
  }

  if (globalForMatrix.__alRamlahFlightMatrixBuildPromise) {
    return globalForMatrix.__alRamlahFlightMatrixBuildPromise
  }

  const buildPromise = buildFlightMatrixIndex()
    .then((index) => {
      globalForMatrix.__alRamlahFlightMatrixCache = index
      globalForMatrix.__alRamlahFlightMatrixBuildPromise = undefined
      return index
    })
    .catch(() => {
      globalForMatrix.__alRamlahFlightMatrixBuildPromise = undefined
      if (cached) {
        return cached
      }
      return {
        builtAtMs: 0,
        builtAtIso: "1970-01-01T00:00:00.000Z",
        hotelsByKey: new Map<string, HotelEntry>(),
        flights: [],
        flightsBySlug: new Map<string, InternalFlightEntry[]>(),
        flightsByPackageId: new Map<string, InternalFlightEntry[]>(),
      }
    })

  globalForMatrix.__alRamlahFlightMatrixBuildPromise = buildPromise
  return buildPromise
}

function readParamArray(
  raw: Record<string, string | string[] | undefined>,
  keys: readonly string[]
): string[] {
  const values: string[] = []
  for (const key of keys) {
    const val = raw[key]
    if (!val) continue
    const arr = Array.isArray(val) ? val : [val]
    for (const item of arr) {
      for (const part of item.split(",")) {
        const trimmed = part.trim()
        if (trimmed) values.push(trimmed)
      }
    }
  }
  return Array.from(new Set(values))
}

function readSingleParam(
  raw: Record<string, string | string[] | undefined>,
  keys: readonly string[]
): string | null {
  for (const key of keys) {
    const val = raw[key]
    if (!val) continue
    const str = Array.isArray(val) ? val[0] : val
    if (str && str.trim()) {
      return str.trim()
    }
  }
  return null
}

const VALID_BANDS = new Set<UmrahDistanceBand>(DISTANCE_BAND_ORDER)
const VALID_TIMES = new Set<UmrahDepartureTimeWindow>(TIME_WINDOW_ORDER)
const VALID_ROOMS = new Set<UmrahRoomTypeFilter>([
  "any",
  "sharing",
  "quad",
  "triple",
  "double",
  "quint",
])
const VALID_SORTS = new Set<UmrahBoardSort>([
  "date_asc",
  "price_asc",
  "distance_asc",
  "duration_asc",
])

export function parseUmrahBoardSearchParams(
  rawParams: Record<string, string | string[] | undefined>
): UmrahBoardFilterInput {
  const roomRaw = (
    readSingleParam(rawParams, ["roomType", "room"]) ?? "any"
  ).toLowerCase() as UmrahRoomTypeFilter
  const sortRaw = (
    readSingleParam(rawParams, ["sort"]) ?? "date_asc"
  ).toLowerCase() as UmrahBoardSort
  const modeRaw = (
    readSingleParam(rawParams, ["packageMode", "mode"]) ?? "all"
  ).toLowerCase()

  const makkahBands = readParamArray(rawParams, [
    "makkahDistanceBands",
    "makkahBand",
  ]).filter((b): b is UmrahDistanceBand =>
    VALID_BANDS.has(b as UmrahDistanceBand)
  )
  const madinahBands = readParamArray(rawParams, [
    "madinahDistanceBands",
    "madinahBand",
  ]).filter((b): b is UmrahDistanceBand =>
    VALID_BANDS.has(b as UmrahDistanceBand)
  )
  const depTimes = readParamArray(rawParams, ["departureTimes", "time"]).filter(
    (t): t is UmrahDepartureTimeWindow =>
      VALID_TIMES.has(t as UmrahDepartureTimeWindow)
  )
  const durations = readParamArray(rawParams, ["durations", "duration"])
    .map((d) => Number.parseInt(d, 10))
    .filter((n) => Number.isFinite(n) && n > 0 && n <= 90)

  const maxPriceRaw = readSingleParam(rawParams, ["maxPricePkr", "maxPrice"])
  const maxPriceNum = maxPriceRaw ? Number.parseInt(maxPriceRaw, 10) : NaN
  const pageNum = Number.parseInt(
    readSingleParam(rawParams, ["page"]) ?? "1",
    10
  )
  const pageSizeNum = Number.parseInt(
    readSingleParam(rawParams, ["pageSize"]) ?? "20",
    10
  )

  return {
    departureCities: readParamArray(rawParams, [
      "departureCities",
      "city",
      "cities",
    ]).map((c) => {
      const gw = resolveAnyPakistanGatewayCity(c)
      return gw ? gw.airportCode : c.toUpperCase()
    }),
    dateWindow: readSingleParam(rawParams, ["dateWindow", "date"]),
    departureDateFrom: readSingleParam(rawParams, [
      "departureDateFrom",
      "from",
    ]),
    departureDateTo: readSingleParam(rawParams, ["departureDateTo", "to"]),
    roomType: VALID_ROOMS.has(roomRaw) ? roomRaw : "any",
    makkahDistanceBands: makkahBands,
    makkahRoads: readParamArray(rawParams, ["makkahRoads", "makkahRoad"]),
    makkahHotels: readParamArray(rawParams, ["makkahHotels", "makkahHotel"]),
    madinahDistanceBands: madinahBands,
    madinahRoads: readParamArray(rawParams, ["madinahRoads", "madinahRoad"]),
    madinahHotels: readParamArray(rawParams, ["madinahHotels", "madinahHotel"]),
    airlines: readParamArray(rawParams, ["airlines", "airline"]).map((a) =>
      a.toUpperCase()
    ),
    arrivalAirports: readParamArray(rawParams, [
      "arrivalAirports",
      "arrival",
    ]).map((a) => a.toUpperCase()),
    departureTimes: depTimes,
    durations,
    packageMode:
      modeRaw === "with_flight" || modeRaw === "land_only" ? modeRaw : "all",
    hotelSearch: readSingleParam(rawParams, ["hotelSearch", "q"]) ?? "",
    maxPricePkr:
      Number.isFinite(maxPriceNum) && maxPriceNum > 0 ? maxPriceNum : null,
    sort: VALID_SORTS.has(sortRaw) ? sortRaw : "date_asc",
    page: Number.isFinite(pageNum) && pageNum >= 1 ? pageNum : 1,
    pageSize:
      Number.isFinite(pageSizeNum) && pageSizeNum >= 1
        ? Math.min(200, pageSizeNum)
        : 20,
  }
}

function normalizeFilterInput(
  raw?: Partial<UmrahBoardFilterInput>
): UmrahBoardFilterInput {
  return {
    departureCities: (raw?.departureCities ?? [])
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean),
    dateWindow: raw?.dateWindow?.trim() || null,
    departureDateFrom: raw?.departureDateFrom?.trim() || null,
    departureDateTo: raw?.departureDateTo?.trim() || null,
    roomType: raw?.roomType ?? "any",
    makkahDistanceBands: raw?.makkahDistanceBands ?? [],
    makkahRoads: raw?.makkahRoads ?? [],
    makkahHotels: raw?.makkahHotels ?? [],
    madinahDistanceBands: raw?.madinahDistanceBands ?? [],
    madinahRoads: raw?.madinahRoads ?? [],
    madinahHotels: raw?.madinahHotels ?? [],
    airlines: (raw?.airlines ?? [])
      .map((a) => a.trim().toUpperCase())
      .filter(Boolean),
    arrivalAirports: (raw?.arrivalAirports ?? [])
      .map((a) => a.trim().toUpperCase())
      .filter(Boolean),
    departureTimes: raw?.departureTimes ?? [],
    durations: raw?.durations ?? [],
    packageMode: raw?.packageMode ?? "all",
    hotelSearch: (raw?.hotelSearch ?? "").trim(),
    maxPricePkr:
      typeof raw?.maxPricePkr === "number" && raw.maxPricePkr > 0
        ? Math.round(raw.maxPricePkr)
        : null,
    sort: raw?.sort ?? "date_asc",
    page:
      typeof raw?.page === "number" && raw.page >= 1 ? Math.floor(raw.page) : 1,
    pageSize:
      typeof raw?.pageSize === "number" && raw.pageSize >= 1
        ? Math.min(500, Math.floor(raw.pageSize))
        : 20,
  }
}

interface HotelCriteria {
  roomType: UmrahRoomTypeFilter
  makkahDistanceBands: Set<UmrahDistanceBand>
  makkahRoads: Set<string>
  makkahHotels: Set<string>
  madinahDistanceBands: Set<UmrahDistanceBand>
  madinahRoads: Set<string>
  madinahHotels: Set<string>
  hotelSearchLower: string
  maxPricePkr: number | null
}

function buildHotelCriteria(
  f: UmrahBoardFilterInput,
  skip?: keyof HotelCriteria
): HotelCriteria {
  return {
    roomType: f.roomType,
    makkahDistanceBands:
      skip === "makkahDistanceBands"
        ? new Set()
        : new Set(f.makkahDistanceBands),
    makkahRoads:
      skip === "makkahRoads"
        ? new Set()
        : new Set(f.makkahRoads.map((r) => r.trim().toLowerCase())),
    makkahHotels:
      skip === "makkahHotels"
        ? new Set()
        : new Set(f.makkahHotels.map((h) => h.trim().toLowerCase())),
    madinahDistanceBands:
      skip === "madinahDistanceBands"
        ? new Set()
        : new Set(f.madinahDistanceBands),
    madinahRoads:
      skip === "madinahRoads"
        ? new Set()
        : new Set(f.madinahRoads.map((r) => r.trim().toLowerCase())),
    madinahHotels:
      skip === "madinahHotels"
        ? new Set()
        : new Set(f.madinahHotels.map((h) => h.trim().toLowerCase())),
    hotelSearchLower: f.hotelSearch.toLowerCase(),
    maxPricePkr: f.maxPricePkr,
  }
}

function doesOptionMatchHotelCriteria(
  opt: InternalMatrixOption,
  c: HotelCriteria
): boolean {
  const dto = opt.publicDto

  if (c.roomType !== "any") {
    const p = getOptionPriceForRoom(dto, c.roomType)
    if (p === null || p <= 0) return false
    if (c.maxPricePkr !== null && p > c.maxPricePkr) return false
  } else if (c.maxPricePkr !== null) {
    if (
      dto.lowestPositivePricePkr === null ||
      dto.lowestPositivePricePkr > c.maxPricePkr
    ) {
      return false
    }
  }

  if (
    c.makkahDistanceBands.size > 0 &&
    !c.makkahDistanceBands.has(dto.makkahDistanceBand)
  ) {
    return false
  }

  if (c.makkahRoads.size > 0) {
    const road = (dto.makkahRoad ?? "").trim().toLowerCase()
    if (!road || !c.makkahRoads.has(road)) return false
  }

  if (
    c.makkahHotels.size > 0 &&
    !c.makkahHotels.has(dto.makkahHotelName.trim().toLowerCase())
  ) {
    return false
  }

  if (c.madinahDistanceBands.size > 0) {
    if (
      !dto.madinahDistanceBand ||
      !c.madinahDistanceBands.has(dto.madinahDistanceBand)
    ) {
      return false
    }
  }

  if (c.madinahRoads.size > 0) {
    const road = (dto.madinahRoad ?? "").trim().toLowerCase()
    if (!road || !c.madinahRoads.has(road)) return false
  }

  if (c.madinahHotels.size > 0) {
    const mName = (dto.madinahHotelName ?? "").trim().toLowerCase()
    if (!mName || !c.madinahHotels.has(mName)) return false
  }

  if (c.hotelSearchLower && !opt.searchTextLower.includes(c.hotelSearchLower)) {
    return false
  }

  return true
}

function getDateWindowKey(
  outboundDate: string | null,
  returnDate: string | null
): string | null {
  if (!outboundDate) return null
  return returnDate ? `${outboundDate}::${returnDate}` : outboundDate
}

function formatDateStripLabel(
  outboundDate: string,
  returnDate: string | null
): string {
  const fmt = (iso: string): string => {
    const [y, m, d] = iso.split("-").map((n) => Number.parseInt(n, 10))
    const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1))
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(dt)
  }
  return returnDate
    ? `${fmt(outboundDate)} → ${fmt(returnDate)}`
    : fmt(outboundDate)
}

function doesFlightMatchFlightFilters(
  entry: InternalFlightEntry,
  f: UmrahBoardFilterInput,
  skip?:
    | "departureCities"
    | "dateWindow"
    | "airlines"
    | "arrivalAirports"
    | "departureTimes"
    | "durations"
): boolean {
  const b = entry.cardBase

  if (f.packageMode !== "all" && b.packageMode !== f.packageMode) {
    return false
  }

  if (skip !== "departureCities" && f.departureCities.length > 0) {
    if (!f.departureCities.includes(b.gatewayCode)) {
      return false
    }
  }

  if (skip !== "dateWindow" && f.dateWindow) {
    const key = getDateWindowKey(b.outboundDate, b.returnDate)
    if (key !== f.dateWindow && b.outboundDate !== f.dateWindow) {
      return false
    }
  }

  if (
    f.departureDateFrom &&
    (!b.outboundDate || b.outboundDate < f.departureDateFrom)
  ) {
    return false
  }
  if (
    f.departureDateTo &&
    (!b.outboundDate || b.outboundDate > f.departureDateTo)
  ) {
    return false
  }

  if (skip !== "airlines" && f.airlines.length > 0) {
    const airlineKey = (b.airlineIataCode ?? b.airlineName ?? "").toUpperCase()
    if (!airlineKey || !f.airlines.includes(airlineKey)) {
      return false
    }
  }

  if (skip !== "arrivalAirports" && f.arrivalAirports.length > 0) {
    if (
      !b.arrivalAirportCode ||
      !f.arrivalAirports.includes(b.arrivalAirportCode)
    ) {
      return false
    }
  }

  if (skip !== "departureTimes" && f.departureTimes.length > 0) {
    if (
      !b.outboundTimeWindow ||
      !f.departureTimes.includes(b.outboundTimeWindow)
    ) {
      return false
    }
  }

  if (skip !== "durations" && f.durations.length > 0) {
    if (!f.durations.includes(b.durationDays)) {
      return false
    }
  }

  return true
}

function buildFlightCardFromMatches(
  entry: InternalFlightEntry,
  matchingOptions: readonly InternalMatrixOption[],
  roomType: UmrahRoomTypeFilter
): PublicFlightGroupCardDto {
  let lowestMatchingPkr: number | null = null
  let lowestMatchingRoomType: UmrahRoomOccupancyKey | null = null
  let previewOption: PublicFlightHotelOptionDto | null = null
  let bestSortKey = Number.MAX_SAFE_INTEGER
  let closestMakkahMeters: number | null = null

  for (const opt of matchingOptions) {
    const dto = opt.publicDto
    if (dto.makkahDistanceMeters !== null) {
      if (
        closestMakkahMeters === null ||
        dto.makkahDistanceMeters < closestMakkahMeters
      ) {
        closestMakkahMeters = dto.makkahDistanceMeters
      }
    }

    const optPrice = getOptionPriceForRoom(dto, roomType)
    const effectiveRoom: UmrahRoomOccupancyKey | null =
      roomType === "any" ? dto.lowestPositiveRoomType : roomType
    const score = optPrice ?? Number.MAX_SAFE_INTEGER

    if (
      previewOption === null ||
      score < bestSortKey ||
      (score === bestSortKey &&
        (dto.makkahDistanceMeters ?? 999_999) <
          (previewOption.makkahDistanceMeters ?? 999_999))
    ) {
      bestSortKey = score
      previewOption = dto
      if (optPrice !== null && optPrice > 0) {
        lowestMatchingPkr = optPrice
        lowestMatchingRoomType = effectiveRoom
      }
    }
  }

  return {
    ...entry.cardBase,
    matchingOptionsCount: matchingOptions.length,
    lowestMatchingPkr,
    lowestMatchingRoomType,
    previewOption,
    closestMakkahMeters,
  }
}

export async function queryPublicUmrahFlightBoard(
  rawFilters?: Partial<UmrahBoardFilterInput>
): Promise<UmrahBoardResultDto> {
  const index = await getFlightMatrixIndex()
  const f = normalizeFilterInput(rawFilters)
  const fullHotelCriteria = buildHotelCriteria(f)

  // 1. Evaluate flights + matching options under active filters
  const matchedCards: PublicFlightGroupCardDto[] = []
  let totalMatchingCombinations = 0

  for (const entry of index.flights) {
    if (!doesFlightMatchFlightFilters(entry, f)) continue
    const matchingOptions = entry.options.filter((opt) =>
      doesOptionMatchHotelCriteria(opt, fullHotelCriteria)
    )
    if (matchingOptions.length === 0) continue

    totalMatchingCombinations += matchingOptions.length
    matchedCards.push(
      buildFlightCardFromMatches(entry, matchingOptions, f.roomType)
    )
  }

  // 2. Sort matched flight cards
  matchedCards.sort((a, b) => {
    if (f.sort === "price_asc") {
      const pa = a.lowestMatchingPkr ?? Number.MAX_SAFE_INTEGER
      const pb = b.lowestMatchingPkr ?? Number.MAX_SAFE_INTEGER
      if (pa !== pb) return pa - pb
    } else if (f.sort === "distance_asc") {
      const da = a.closestMakkahMeters ?? Number.MAX_SAFE_INTEGER
      const db = b.closestMakkahMeters ?? Number.MAX_SAFE_INTEGER
      if (da !== db) return da - db
    } else if (f.sort === "duration_asc") {
      if (a.durationDays !== b.durationDays) {
        return a.durationDays - b.durationDays
      }
    } else {
      // date_asc
      const da = a.outboundDate ?? "9999-12-31"
      const db = b.outboundDate ?? "9999-12-31"
      if (da !== db) return da.localeCompare(db)
    }

    const pa = a.lowestMatchingPkr ?? Number.MAX_SAFE_INTEGER
    const pb = b.lowestMatchingPkr ?? Number.MAX_SAFE_INTEGER
    if (pa !== pb) return pa - pb
    return (a.outboundDate ?? "9999-12-31").localeCompare(
      b.outboundDate ?? "9999-12-31"
    )
  })

  // 3. Date strip (matches all filters EXCEPT dateWindow)
  const dateWindowMap = new Map<
    string,
    {
      departureDate: string
      returnDate: string | null
      flightCount: number
      lowestPkr: number | null
    }
  >()

  for (const entry of index.flights) {
    if (!entry.cardBase.outboundDate) continue
    if (!doesFlightMatchFlightFilters(entry, f, "dateWindow")) continue
    const matchingOptions = entry.options.filter((opt) =>
      doesOptionMatchHotelCriteria(opt, fullHotelCriteria)
    )
    if (matchingOptions.length === 0) continue

    const key = getDateWindowKey(
      entry.cardBase.outboundDate,
      entry.cardBase.returnDate
    )!
    let lowestOnFlight: number | null = null
    for (const opt of matchingOptions) {
      const p = getOptionPriceForRoom(opt.publicDto, f.roomType)
      if (p !== null && (lowestOnFlight === null || p < lowestOnFlight)) {
        lowestOnFlight = p
      }
    }

    const existing = dateWindowMap.get(key)
    if (existing) {
      existing.flightCount += 1
      if (
        lowestOnFlight !== null &&
        (existing.lowestPkr === null || lowestOnFlight < existing.lowestPkr)
      ) {
        existing.lowestPkr = lowestOnFlight
      }
    } else {
      dateWindowMap.set(key, {
        departureDate: entry.cardBase.outboundDate,
        returnDate: entry.cardBase.returnDate,
        flightCount: 1,
        lowestPkr: lowestOnFlight,
      })
    }
  }

  const dateStrip: UmrahBoardDateStripItem[] = Array.from(
    dateWindowMap.entries()
  )
    .sort((a, b) => a[1].departureDate.localeCompare(b[1].departureDate))
    .map(([key, info]) => ({
      key,
      label: formatDateStripLabel(info.departureDate, info.returnDate),
      departureDate: info.departureDate,
      returnDate: info.returnDate,
      flightCount: info.flightCount,
      lowestPkr: info.lowestPkr,
    }))

  // 4. Compute cross-filtered facets
  const depCityCounts = new Map<string, { label: string; count: number }>()
  const airlineCounts = new Map<string, { label: string; count: number }>()
  const arrivalCounts = new Map<string, { label: string; count: number }>()
  const timeCounts = new Map<UmrahDepartureTimeWindow, number>()
  const durationCounts = new Map<number, number>()

  for (const entry of index.flights) {
    const hasHotelMatch = entry.options.some((opt) =>
      doesOptionMatchHotelCriteria(opt, fullHotelCriteria)
    )
    if (!hasHotelMatch) continue

    const b = entry.cardBase
    if (doesFlightMatchFlightFilters(entry, f, "departureCities")) {
      const cur = depCityCounts.get(b.gatewayCode)
      if (cur) cur.count += 1
      else {
        depCityCounts.set(b.gatewayCode, {
          label:
            b.gatewayCode === "KSA"
              ? "Land-Only"
              : `${b.gatewayCityName} (${b.gatewayCode})`,
          count: 1,
        })
      }
    }

    if (doesFlightMatchFlightFilters(entry, f, "airlines") && b.airlineName) {
      const val = (b.airlineIataCode ?? b.airlineName).toUpperCase()
      const label = b.airlineIataCode
        ? `${b.airlineName} (${b.airlineIataCode})`
        : b.airlineName
      const cur = airlineCounts.get(val)
      if (cur) cur.count += 1
      else airlineCounts.set(val, { label, count: 1 })
    }

    if (
      doesFlightMatchFlightFilters(entry, f, "arrivalAirports") &&
      b.arrivalAirportCode
    ) {
      const cur = arrivalCounts.get(b.arrivalAirportCode)
      if (cur) cur.count += 1
      else {
        arrivalCounts.set(b.arrivalAirportCode, {
          label:
            b.arrivalAirportCode === "JED"
              ? "Jeddah (JED)"
              : b.arrivalAirportCode === "MED"
                ? "Madinah (MED)"
                : b.arrivalAirportCode,
          count: 1,
        })
      }
    }

    if (
      doesFlightMatchFlightFilters(entry, f, "departureTimes") &&
      b.outboundTimeWindow
    ) {
      timeCounts.set(
        b.outboundTimeWindow,
        (timeCounts.get(b.outboundTimeWindow) ?? 0) + 1
      )
    }

    if (doesFlightMatchFlightFilters(entry, f, "durations")) {
      durationCounts.set(
        b.durationDays,
        (durationCounts.get(b.durationDays) ?? 0) + 1
      )
    }
  }

  // Hotel facets (computed across flights matching all flight filters + other hotel dimensions)
  const flightsMatchingAllFlightFilters = index.flights.filter((entry) =>
    doesFlightMatchFlightFilters(entry, f)
  )

  const makkahBandCrit = buildHotelCriteria(f, "makkahDistanceBands")
  const makkahRoadCrit = buildHotelCriteria(f, "makkahRoads")
  const makkahHotelCrit = buildHotelCriteria(f, "makkahHotels")
  const madinahBandCrit = buildHotelCriteria(f, "madinahDistanceBands")
  const madinahRoadCrit = buildHotelCriteria(f, "madinahRoads")
  const madinahHotelCrit = buildHotelCriteria(f, "madinahHotels")

  const makkahBandCounts = new Map<UmrahDistanceBand, number>()
  const makkahRoadCounts = new Map<string, { label: string; count: number }>()
  const makkahHotelCounts = new Map<string, { label: string; count: number }>()
  const madinahBandCounts = new Map<UmrahDistanceBand, number>()
  const madinahRoadCounts = new Map<string, { label: string; count: number }>()
  const madinahHotelCounts = new Map<string, { label: string; count: number }>()

  for (const entry of flightsMatchingAllFlightFilters) {
    const seenMakkahBands = new Set<UmrahDistanceBand>()
    const seenMakkahRoads = new Set<string>()
    const seenMakkahHotels = new Set<string>()
    const seenMadinahBands = new Set<UmrahDistanceBand>()
    const seenMadinahRoads = new Set<string>()
    const seenMadinahHotels = new Set<string>()

    for (const opt of entry.options) {
      const dto = opt.publicDto
      if (doesOptionMatchHotelCriteria(opt, makkahBandCrit)) {
        seenMakkahBands.add(dto.makkahDistanceBand)
      }
      if (dto.makkahRoad && doesOptionMatchHotelCriteria(opt, makkahRoadCrit)) {
        const key = dto.makkahRoad.trim()
        if (!seenMakkahRoads.has(key.toLowerCase())) {
          seenMakkahRoads.add(key.toLowerCase())
          const cur = makkahRoadCounts.get(key.toLowerCase())
          if (cur) cur.count += 1
          else makkahRoadCounts.set(key.toLowerCase(), { label: key, count: 1 })
        }
      }
      if (doesOptionMatchHotelCriteria(opt, makkahHotelCrit)) {
        const hKey = dto.makkahHotelName.trim().toLowerCase()
        if (!seenMakkahHotels.has(hKey)) {
          seenMakkahHotels.add(hKey)
          const cur = makkahHotelCounts.get(hKey)
          if (cur) cur.count += 1
          else
            makkahHotelCounts.set(hKey, {
              label: dto.makkahHotelName.trim(),
              count: 1,
            })
        }
      }
      if (
        dto.madinahDistanceBand &&
        doesOptionMatchHotelCriteria(opt, madinahBandCrit)
      ) {
        seenMadinahBands.add(dto.madinahDistanceBand)
      }
      if (
        dto.madinahRoad &&
        doesOptionMatchHotelCriteria(opt, madinahRoadCrit)
      ) {
        const key = dto.madinahRoad.trim()
        if (!seenMadinahRoads.has(key.toLowerCase())) {
          seenMadinahRoads.add(key.toLowerCase())
          const cur = madinahRoadCounts.get(key.toLowerCase())
          if (cur) cur.count += 1
          else
            madinahRoadCounts.set(key.toLowerCase(), { label: key, count: 1 })
        }
      }
      if (
        dto.madinahHotelName &&
        doesOptionMatchHotelCriteria(opt, madinahHotelCrit)
      ) {
        const hKey = dto.madinahHotelName.trim().toLowerCase()
        if (!seenMadinahHotels.has(hKey)) {
          seenMadinahHotels.add(hKey)
          const cur = madinahHotelCounts.get(hKey)
          if (cur) cur.count += 1
          else
            madinahHotelCounts.set(hKey, {
              label: dto.madinahHotelName.trim(),
              count: 1,
            })
        }
      }
    }

    for (const band of seenMakkahBands) {
      makkahBandCounts.set(band, (makkahBandCounts.get(band) ?? 0) + 1)
    }
    for (const band of seenMadinahBands) {
      madinahBandCounts.set(band, (madinahBandCounts.get(band) ?? 0) + 1)
    }
  }

  const toFacetList = (
    map: Map<string, { label: string; count: number }>
  ): UmrahBoardFacetItem[] =>
    Array.from(map.entries())
      .map(([value, info]) => ({
        value,
        label: info.label,
        count: info.count,
      }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))

  const start = (f.page - 1) * f.pageSize
  const pagedFlights = matchedCards.slice(start, start + f.pageSize)

  return {
    dateStrip,
    facets: {
      departureCities: toFacetList(depCityCounts),
      makkahDistanceBands: DISTANCE_BAND_ORDER.filter((b) =>
        makkahBandCounts.has(b)
      ).map((b) => ({
        value: b,
        label: DISTANCE_BAND_LABELS[b],
        count: makkahBandCounts.get(b)!,
      })),
      makkahRoads: Array.from(makkahRoadCounts.values())
        .map((info) => ({
          value: info.label,
          label: info.label,
          count: info.count,
        }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
      makkahHotels: Array.from(makkahHotelCounts.values())
        .map((info) => ({
          value: info.label,
          label: info.label,
          count: info.count,
        }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
      madinahDistanceBands: DISTANCE_BAND_ORDER.filter((b) =>
        madinahBandCounts.has(b)
      ).map((b) => ({
        value: b,
        label: DISTANCE_BAND_LABELS[b],
        count: madinahBandCounts.get(b)!,
      })),
      madinahRoads: Array.from(madinahRoadCounts.values())
        .map((info) => ({
          value: info.label,
          label: info.label,
          count: info.count,
        }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
      madinahHotels: Array.from(madinahHotelCounts.values())
        .map((info) => ({
          value: info.label,
          label: info.label,
          count: info.count,
        }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
      airlines: toFacetList(airlineCounts),
      arrivalAirports: toFacetList(arrivalCounts),
      departureTimes: TIME_WINDOW_ORDER.filter((t) => timeCounts.has(t)).map(
        (t) => ({
          value: t,
          label: TIME_WINDOW_LABELS[t],
          count: timeCounts.get(t)!,
        })
      ),
      durations: Array.from(durationCounts.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([days, count]) => ({
          value: String(days),
          label: `${days} Days`,
          count,
        })),
    },
    flights: pagedFlights,
    totalFlights: matchedCards.length,
    totalMatchingCombinations,
    totalAllFlights: index.flights.length,
    page: f.page,
    pageSize: f.pageSize,
    hasMore: start + pagedFlights.length < matchedCards.length,
    updatedAtIso: index.builtAtIso,
  }
}

export interface QueryFlightHotelOptionsParams {
  roomType?: UmrahRoomTypeFilter
  hotelSearch?: string
  makkahDistanceBands?: UmrahDistanceBand[]
  makkahRoads?: string[]
  makkahHotels?: string[]
  madinahDistanceBands?: UmrahDistanceBand[]
  madinahRoads?: string[]
  madinahHotels?: string[]
  sort?: "price_asc" | "makkah_distance_asc" | "stars_desc"
  offset?: number
  limit?: number
}

export async function queryPublicFlightHotelOptions(
  slugOrId: string,
  params?: QueryFlightHotelOptionsParams
): Promise<{
  flight: PublicFlightGroupCardDto
  totalMatching: number
  options: PublicFlightHotelOptionDto[]
} | null> {
  const key = (slugOrId ?? "").trim().toLowerCase()
  if (!key) return null

  const index = await getFlightMatrixIndex()
  const pkgEntries =
    index.flightsBySlug.get(key) ??
    index.flightsByPackageId.get(slugOrId.trim()) ??
    null
  const entry = pkgEntries
    ? (pkgEntries.find(
        (e) =>
          e.cardBase.departureStatus === "open" ||
          e.cardBase.departureStatus === "filling_fast" ||
          e.cardBase.departureStatus === "land_only"
      ) ??
      pkgEntries[0] ??
      null)
    : null

  if (!entry) {
    return null
  }

  const roomType: UmrahRoomTypeFilter = params?.roomType ?? "any"
  const criteria: HotelCriteria = {
    roomType,
    makkahDistanceBands: new Set(params?.makkahDistanceBands ?? []),
    makkahRoads: new Set(
      (params?.makkahRoads ?? []).map((r) => r.trim().toLowerCase())
    ),
    makkahHotels: new Set(
      (params?.makkahHotels ?? []).map((h) => h.trim().toLowerCase())
    ),
    madinahDistanceBands: new Set(params?.madinahDistanceBands ?? []),
    madinahRoads: new Set(
      (params?.madinahRoads ?? []).map((r) => r.trim().toLowerCase())
    ),
    madinahHotels: new Set(
      (params?.madinahHotels ?? []).map((h) => h.trim().toLowerCase())
    ),
    hotelSearchLower: (params?.hotelSearch ?? "").trim().toLowerCase(),
    maxPricePkr: null,
  }

  const matching = entry.options.filter((opt) =>
    doesOptionMatchHotelCriteria(opt, criteria)
  )

  const sortMode = params?.sort ?? "price_asc"
  const sorted = [...matching].sort((a, b) => {
    const da = a.publicDto
    const db = b.publicDto
    if (sortMode === "makkah_distance_asc") {
      if (da.makkahIsShuttle !== db.makkahIsShuttle) {
        return da.makkahIsShuttle ? 1 : -1
      }
      const ma = da.makkahDistanceMeters ?? 999_999
      const mb = db.makkahDistanceMeters ?? 999_999
      if (ma !== mb) return ma - mb
    } else if (sortMode === "stars_desc") {
      const sa = da.makkahStars ?? 0
      const sb = db.makkahStars ?? 0
      if (sb !== sa) return sb - sa
    }

    const pa = getOptionPriceForRoom(da, roomType) ?? Number.MAX_SAFE_INTEGER
    const pb = getOptionPriceForRoom(db, roomType) ?? Number.MAX_SAFE_INTEGER
    if (pa !== pb) return pa - pb
    return (
      (da.makkahDistanceMeters ?? 999_999) -
      (db.makkahDistanceMeters ?? 999_999)
    )
  })

  const offset =
    typeof params?.offset === "number" && params.offset >= 0
      ? Math.floor(params.offset)
      : 0
  const limit =
    typeof params?.limit === "number" && params.limit >= 1
      ? Math.min(600, Math.floor(params.limit))
      : 50

  const card = buildFlightCardFromMatches(
    entry,
    sorted.length > 0 ? sorted : entry.options,
    roomType
  )
  // Ensure matchingOptionsCount reflects actual matching count when 0 match filter
  card.matchingOptionsCount = sorted.length

  return {
    flight: card,
    totalMatching: sorted.length,
    options: sorted.slice(offset, offset + limit).map((o) => o.publicDto),
  }
}

export async function resolveServerBookingOptionPricing(input: {
  packageId: string
  departureId?: string | null
  optionCode?: string | null
  roomType: UmrahRoomOccupancyKey
}): Promise<ServerResolvedBookingOptionPricing | null> {
  const index = await getFlightMatrixIndex()
  const pkgEntries = index.flightsByPackageId.get(input.packageId)
  if (!pkgEntries || pkgEntries.length === 0) {
    return null
  }

  let matchedEntry: InternalFlightEntry | undefined
  if (input.departureId) {
    matchedEntry = pkgEntries.find(
      (e) => e.cardBase.departureId === input.departureId
    )
    if (!matchedEntry) {
      return null
    }
  } else {
    matchedEntry =
      pkgEntries.find(
        (e) =>
          e.cardBase.departureStatus === "open" ||
          e.cardBase.departureStatus === "filling_fast" ||
          e.cardBase.departureStatus === "land_only"
      ) ?? pkgEntries[0]
  }

  if (!matchedEntry) return null

  let matchedOption: InternalMatrixOption | undefined
  if (input.optionCode?.trim()) {
    matchedOption = matchedEntry.optionByCode.get(input.optionCode.trim())
    if (!matchedOption) {
      return null
    }
  } else {
    // Pick cheapest option that has a positive price for the requested roomType
    const candidates = matchedEntry.options.filter(
      (o) => (getOptionPriceForRoom(o.publicDto, input.roomType) ?? 0) > 0
    )
    if (candidates.length > 0) {
      candidates.sort(
        (a, b) =>
          (getOptionPriceForRoom(a.publicDto, input.roomType) ??
            Number.MAX_SAFE_INTEGER) -
          (getOptionPriceForRoom(b.publicDto, input.roomType) ??
            Number.MAX_SAFE_INTEGER)
      )
      matchedOption = candidates[0]
    } else {
      matchedOption = matchedEntry.options[0]
    }
  }

  if (!matchedOption) return null

  const dto = matchedOption.publicDto
  const unitRetailPkr = getOptionPriceForRoom(dto, input.roomType) ?? 0
  const unitNetPkr =
    input.roomType === "sharing"
      ? matchedOption.netSharingPkr
      : input.roomType === "quint"
        ? matchedOption.netQuintPkr
        : input.roomType === "quad"
          ? matchedOption.netQuadPkr
          : input.roomType === "triple"
            ? matchedOption.netTriplePkr
            : matchedOption.netDoublePkr

  return {
    packageId: matchedEntry.cardBase.packageId,
    packageSlug: matchedEntry.cardBase.slug,
    packageTitle: matchedEntry.cardBase.title,
    packageMode: matchedEntry.cardBase.packageMode,
    durationDays: matchedEntry.cardBase.durationDays,
    makkahNights: matchedEntry.cardBase.makkahNights,
    madinahNights: matchedEntry.cardBase.madinahNights,
    includesVisa: matchedEntry.cardBase.includesVisa,
    includesTransport: matchedEntry.cardBase.includesTransport,
    includesZiyarat: matchedEntry.cardBase.includesZiyarat,
    supplierId: matchedEntry.supplierId,
    airlineId: matchedEntry.airlineId,
    departureId: matchedEntry.cardBase.departureId,
    departureCityId: matchedEntry.departureCityId,
    batchCode: matchedEntry.cardBase.batchCode,
    departureDate: matchedEntry.cardBase.outboundDate,
    returnDate: matchedEntry.cardBase.returnDate,
    seatsRemaining:
      matchedEntry.cardBase.departureId !== null
        ? matchedEntry.cardBase.seatsRemaining
        : null,
    optionCode: dto.optionCode,
    makkahHotelName: dto.makkahHotelName,
    madinahHotelName: dto.madinahHotelName,
    roomType: input.roomType,
    unitRetailPkr,
    unitNetPkr,
    infantRetailPkr: dto.infantPricePkr,
    infantNetPkr: matchedOption.netInfantPkr,
  }
}

export async function queryAdminFlightHotelOptions(
  packageId: string,
  includeWholesale: boolean
): Promise<{
  flight: PublicFlightGroupCardDto
  options: AdminFlightHotelOptionDto[]
} | null> {
  const index = await getFlightMatrixIndex()
  const entry = index.flightsByPackageId.get(packageId.trim())?.[0] ?? null
  if (!entry) {
    return null
  }

  const card = buildFlightCardFromMatches(entry, entry.options, "any")
  const options: AdminFlightHotelOptionDto[] = [...entry.options]
    .sort((a, b) => {
      const pa = a.publicDto.lowestPositivePricePkr ?? Number.MAX_SAFE_INTEGER
      const pb = b.publicDto.lowestPositivePricePkr ?? Number.MAX_SAFE_INTEGER
      return pa - pb
    })
    .map((opt) => {
      const d = opt.publicDto
      const profitQuadPkr =
        includeWholesale &&
        d.quadPricePkr > 0 &&
        opt.netQuadPkr !== null &&
        opt.netQuadPkr > 0
          ? d.quadPricePkr - opt.netQuadPkr
          : null
      const profitSharingPkr =
        includeWholesale &&
        d.sharingPricePkr > 0 &&
        opt.netSharingPkr !== null &&
        opt.netSharingPkr > 0
          ? d.sharingPricePkr - opt.netSharingPkr
          : null

      return {
        ...d,
        netSharingPkr: includeWholesale ? opt.netSharingPkr : null,
        netQuintPkr: includeWholesale ? opt.netQuintPkr : null,
        netQuadPkr: includeWholesale ? opt.netQuadPkr : null,
        netTriplePkr: includeWholesale ? opt.netTriplePkr : null,
        netDoublePkr: includeWholesale ? opt.netDoublePkr : null,
        netChildWithoutBedPkr: includeWholesale
          ? opt.netChildWithoutBedPkr
          : null,
        netInfantPkr: includeWholesale ? opt.netInfantPkr : null,
        profitQuadPkr,
        profitSharingPkr,
      }
    })

  return { flight: card, options }
}
