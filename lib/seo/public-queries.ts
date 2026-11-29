import { cache } from "react"
import { and, asc, desc, eq, gte, inArray, isNull, ne, or } from "drizzle-orm"
import { db } from "@/db"
import * as schema from "@/db/schema"
import { parseMultiHotelOptionsJsonb } from "@/db/schema/jsonb-parsers"
import { createPublicCachedLoader } from "@/lib/cache/safe-unstable-cache"
import { getCachedCompanyInfo } from "@/lib/seo/company-info-loader"
import { PUBLIC_CACHE_TAGS } from "@/lib/seo/revalidate-public"
import {
  resolveAnyPakistanGatewayCity,
  resolveUmrahGatewayCity,
} from "@/lib/seo/slugs"

export { getCachedCompanyInfo }

export function getTodayPktIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
}

function toHydratedDate(value: Date | string): Date {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? new Date(0) : value
  }
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? new Date(0) : parsed
}

const SYNCED_VIA_PREFIX_RE = /^\s*synced\s+via\s+[^(]+(?:\(([^)]+)\))?.*$/i
const VENDOR_IDENTITY_WORD_RE =
  /\b(?:saer(?:\.pk)?|upsky(?:\s+group\s+of\s+travels)?|the\s+flight\s+centre|tfc(?:\s+tours)?)\b/gi

/**
 * Strips legacy `"Synced via <Vendor>"` annotations and vendor brand words from public hotel location notes.
 */
export function sanitizePublicLocationNotes(
  raw: string | null | undefined
): string | null {
  if (typeof raw !== "string") return null
  const trimmed = raw.trim()
  if (!trimmed) return null

  const syncedMatch = SYNCED_VIA_PREFIX_RE.exec(trimmed)
  if (syncedMatch) {
    const road = syncedMatch[1]?.replace(VENDOR_IDENTITY_WORD_RE, "").trim()
    return road ? road : null
  }

  if (/synced\s+via/i.test(trimmed)) {
    const parenMatch = /\(([^)]+)\)/.exec(trimmed)
    const road = parenMatch?.[1]?.replace(VENDOR_IDENTITY_WORD_RE, "").trim()
    return road ? road : null
  }

  const cleaned = trimmed
    .replace(VENDOR_IDENTITY_WORD_RE, "")
    .replace(/\s{2,}/g, " ")
    .trim()
  return cleaned || null
}

const PUBLIC_HOTEL_SELECT = {
  id: schema.hotels.id,
  name: schema.hotels.name,
  city: schema.hotels.city,
  starRating: schema.hotels.starRating,
  distanceMeters: schema.hotels.distanceMeters,
  distanceLabel: schema.hotels.distanceLabel,
  accessType: schema.hotels.accessType,
  imageUrl: schema.hotels.imageUrl,
  galleryUrls: schema.hotels.galleryUrls,
  amenities: schema.hotels.amenities,
  allowsSharedRooms: schema.hotels.allowsSharedRooms,
  allowsPrivateRooms: schema.hotels.allowsPrivateRooms,
  availableRoomTypes: schema.hotels.availableRoomTypes,
  offersDining: schema.hotels.offersDining,
  availableMealPlans: schema.hotels.availableMealPlans,
  validFrom: schema.hotels.validFrom,
  validUntil: schema.hotels.validUntil,
  locationNotes: schema.hotels.locationNotes,
  isFeatured: schema.hotels.isFeatured,
  sortOrder: schema.hotels.sortOrder,
  updatedAt: schema.hotels.updatedAt,
}

const PUBLIC_AIRLINE_SELECT = {
  id: schema.airlines.id,
  name: schema.airlines.name,
  iataCode: schema.airlines.iataCode,
  logoUrl: schema.airlines.logoUrl,
  isDirectAvailable: schema.airlines.isDirectAvailable,
  isConnectingAvailable: schema.airlines.isConnectingAvailable,
}

const PUBLIC_DEPARTURE_CITY_SELECT = {
  id: schema.departureCities.id,
  cityName: schema.departureCities.cityName,
  airportCode: schema.departureCities.airportCode,
  airportName: schema.departureCities.airportName,
}

const PUBLIC_GROUP_DEPARTURE_SELECT = {
  id: schema.groupDepartures.id,
  packageId: schema.groupDepartures.packageId,
  batchCode: schema.groupDepartures.batchCode,
  departureCityId: schema.groupDepartures.departureCityId,
  departureDate: schema.groupDepartures.departureDate,
  returnDate: schema.groupDepartures.returnDate,
  totalSeats: schema.groupDepartures.totalSeats,
  bookedSeats: schema.groupDepartures.bookedSeats,
  status: schema.groupDepartures.status,
  quintPriceOverridePkr: schema.groupDepartures.quintPriceOverridePkr,
  quadPriceOverridePkr: schema.groupDepartures.quadPriceOverridePkr,
  triplePriceOverridePkr: schema.groupDepartures.triplePriceOverridePkr,
  doublePriceOverridePkr: schema.groupDepartures.doublePriceOverridePkr,
  sharingPriceOverridePkr: schema.groupDepartures.sharingPriceOverridePkr,
  outboundFlightNumber: schema.groupDepartures.outboundFlightNumber,
  returnFlightNumber: schema.groupDepartures.returnFlightNumber,
  flightScheduleSummary: schema.groupDepartures.flightScheduleSummary,
  routingNote: schema.groupDepartures.routingNote,
  baggageAllowance: schema.groupDepartures.baggageAllowance,
  updatedAt: schema.groupDepartures.updatedAt,
}

const PUBLIC_GROUP_PACKAGE_BASE_SELECT = {
  id: schema.groupPackages.id,
  slug: schema.groupPackages.slug,
  title: schema.groupPackages.title,
  tier: schema.groupPackages.tier,
  packageMode: schema.groupPackages.packageMode,
  durationDays: schema.groupPackages.durationDays,
  makkahNights: schema.groupPackages.makkahNights,
  madinahNights: schema.groupPackages.madinahNights,
  airlineId: schema.groupPackages.airlineId,
  makkahHotelId: schema.groupPackages.makkahHotelId,
  madinahHotelId: schema.groupPackages.madinahHotelId,
  includesVisa: schema.groupPackages.includesVisa,
  includesTransport: schema.groupPackages.includesTransport,
  includesZiyarat: schema.groupPackages.includesZiyarat,
  quadPricePkr: schema.groupPackages.quadPricePkr,
  triplePricePkr: schema.groupPackages.triplePricePkr,
  doublePricePkr: schema.groupPackages.doublePricePkr,
  sharingPricePkr: schema.groupPackages.sharingPricePkr,
  quintPricePkr: schema.groupPackages.quintPricePkr,
  childWithoutBedPricePkr: schema.groupPackages.childWithoutBedPricePkr,
  infantPricePkr: schema.groupPackages.infantPricePkr,
  makkahHotelNameSnapshot: schema.groupPackages.makkahHotelNameSnapshot,
  makkahDistanceMeters: schema.groupPackages.makkahDistanceMeters,
  makkahStars: schema.groupPackages.makkahStars,
  makkahIsShuttle: schema.groupPackages.makkahIsShuttle,
  madinahHotelNameSnapshot: schema.groupPackages.madinahHotelNameSnapshot,
  madinahDistanceMeters: schema.groupPackages.madinahDistanceMeters,
  madinahStars: schema.groupPackages.madinahStars,
  madinahIsShuttle: schema.groupPackages.madinahIsShuttle,
  giftedInclusions: schema.groupPackages.giftedInclusions,
  highlights: schema.groupPackages.highlights,
  isFeatured: schema.groupPackages.isFeatured,
  isActive: schema.groupPackages.isActive,
  sortOrder: schema.groupPackages.sortOrder,
  updatedAt: schema.groupPackages.updatedAt,
}

const PUBLIC_GROUP_PACKAGE_FULL_SELECT = {
  ...PUBLIC_GROUP_PACKAGE_BASE_SELECT,
  multiHotelOptions: schema.groupPackages.multiHotelOptions,
}

export interface PublicHotelDto {
  id: string
  name: string
  city: "makkah" | "madinah"
  starRating: number
  distanceMeters: number
  distanceLabel: string
  accessType: "walking" | "shuttle"
  imageUrl: string | null
  galleryUrls: string[]
  amenities: string[]
  allowsSharedRooms: boolean
  allowsPrivateRooms: boolean
  availableRoomTypes: Array<"double" | "triple" | "quad">
  offersDining: boolean
  availableMealPlans: Array<
    "room_only" | "breakfast" | "half_board" | "full_board"
  >
  mealsAvailable: boolean
  validFrom: string | null
  validUntil: string | null
  locationNotes: string | null
  isFeatured: boolean
  sortOrder: number
  updatedAt: Date
}

interface PublicHotelRow {
  id: string
  name: string
  city: "makkah" | "madinah"
  starRating: number
  distanceMeters: number
  distanceLabel: string
  accessType: "walking" | "shuttle"
  imageUrl: string | null
  galleryUrls: string[]
  amenities: string[]
  allowsSharedRooms: boolean
  allowsPrivateRooms: boolean
  availableRoomTypes: Array<"double" | "triple" | "quad">
  offersDining: boolean
  availableMealPlans: Array<
    "room_only" | "breakfast" | "half_board" | "full_board"
  >
  validFrom: string | null
  validUntil: string | null
  locationNotes: string | null
  isFeatured: boolean
  sortOrder: number
  updatedAt: Date | string
}

function toPublicHotelDto(row: PublicHotelRow): PublicHotelDto {
  return {
    id: row.id,
    name: row.name,
    city: row.city,
    starRating: row.starRating,
    distanceMeters: row.distanceMeters,
    distanceLabel: row.distanceLabel,
    accessType: row.accessType,
    imageUrl: row.imageUrl,
    galleryUrls: Array.isArray(row.galleryUrls) ? row.galleryUrls : [],
    amenities: Array.isArray(row.amenities) ? row.amenities : [],
    allowsSharedRooms: row.allowsSharedRooms,
    allowsPrivateRooms: row.allowsPrivateRooms,
    availableRoomTypes: Array.isArray(row.availableRoomTypes)
      ? row.availableRoomTypes
      : ["double", "triple", "quad"],
    offersDining: row.offersDining,
    availableMealPlans: Array.isArray(row.availableMealPlans)
      ? row.availableMealPlans
      : ["room_only", "breakfast", "half_board", "full_board"],
    mealsAvailable: row.offersDining,
    validFrom: row.validFrom,
    validUntil: row.validUntil,
    locationNotes: sanitizePublicLocationNotes(row.locationNotes),
    isFeatured: row.isFeatured,
    sortOrder: row.sortOrder,
    updatedAt: toHydratedDate(row.updatedAt),
  }
}

export interface PublicAirlineDto {
  id: string
  name: string
  iataCode: string
  logoUrl: string | null
  isDirectAvailable: boolean
  isConnectingAvailable: boolean
}

export interface PublicDepartureCityDto {
  id: string
  cityName: string
  name: string
  airportCode: string
  airportName: string
}

interface PublicDepartureCityRow {
  id: string
  cityName: string
  airportCode: string
  airportName: string
}

export interface PublicGroupDepartureDto {
  id: string
  packageId: string
  batchCode: string
  departureCityId: string
  departureCity: PublicDepartureCityDto | null
  departureDate: string
  returnDate: string
  totalSeats: number
  bookedSeats: number
  seatsRemaining: number
  status: "open" | "filling_fast" | "sold_out" | "closed"
  quintPriceOverridePkr: number | null
  quadPriceOverridePkr: number | null
  triplePriceOverridePkr: number | null
  doublePriceOverridePkr: number | null
  sharingPriceOverridePkr: number | null
  outboundFlightNumber: string | null
  returnFlightNumber: string | null
  flightScheduleSummary: string | null
  routingNote: string | null
  baggageAllowance: string | null
  updatedAt: Date
}

interface PublicGroupDepartureRow {
  id: string
  packageId: string
  batchCode: string
  departureCityId: string
  departureDate: string
  returnDate: string
  totalSeats: number
  bookedSeats: number
  status: "open" | "filling_fast" | "sold_out" | "closed"
  quintPriceOverridePkr: number | null
  quadPriceOverridePkr: number | null
  triplePriceOverridePkr: number | null
  doublePriceOverridePkr: number | null
  sharingPriceOverridePkr: number | null
  outboundFlightNumber: string | null
  returnFlightNumber: string | null
  flightScheduleSummary: string | null
  routingNote: string | null
  baggageAllowance: string | null
  updatedAt: Date | string
}

export interface PublicMultiHotelOptionDto {
  pkgCode: string
  label: string
  makkahHotelName: string
  makkahDistance: string
  makkahShuttle?: boolean
  madinahHotelName: string
  madinahDistance: string
  madinahShuttle?: boolean
  sharingPricePkr: number
  quintPricePkr: number
  quadPricePkr: number
  triplePricePkr: number
  doublePricePkr: number
}

export interface PublicGroupPackageDto {
  id: string
  slug: string
  title: string
  tier: "vip_5star" | "gold" | "silver" | "bronze" | "economy"
  packageMode: "with_flight" | "land_only"
  durationDays: number
  makkahNights: number
  madinahNights: number
  includesVisa: boolean
  includesTransport: boolean
  includesZiyarat: boolean
  quadPricePkr: number
  triplePricePkr: number
  doublePricePkr: number
  sharingPricePkr: number
  quintPricePkr: number
  childWithoutBedPricePkr: number
  infantPricePkr: number
  makkahHotelNameSnapshot: string | null
  makkahDistanceMeters: number | null
  makkahStars: number | null
  makkahIsShuttle: boolean
  madinahHotelNameSnapshot: string | null
  madinahDistanceMeters: number | null
  madinahStars: number | null
  madinahIsShuttle: boolean
  giftedInclusions: string[]
  multiHotelOptions: PublicMultiHotelOptionDto[]
  highlights: string[]
  isFeatured: boolean
  isActive: boolean
  sortOrder: number
  updatedAt: Date
  airline: PublicAirlineDto | null
  makkahHotel: PublicHotelDto | null
  madinahHotel: PublicHotelDto | null
  departures: PublicGroupDepartureDto[]
}

interface PublicGroupPackageRow {
  id: string
  slug: string
  title: string
  tier: "vip_5star" | "gold" | "silver" | "bronze" | "economy"
  packageMode: "with_flight" | "land_only"
  durationDays: number
  makkahNights: number
  madinahNights: number
  airlineId: string | null
  makkahHotelId: string | null
  madinahHotelId: string | null
  includesVisa: boolean
  includesTransport: boolean
  includesZiyarat: boolean
  quadPricePkr: number
  triplePricePkr: number
  doublePricePkr: number
  sharingPricePkr: number
  quintPricePkr: number
  childWithoutBedPricePkr: number
  infantPricePkr: number
  makkahHotelNameSnapshot: string | null
  makkahDistanceMeters: number | null
  makkahStars: number | null
  makkahIsShuttle: boolean
  madinahHotelNameSnapshot: string | null
  madinahDistanceMeters: number | null
  madinahStars: number | null
  madinahIsShuttle: boolean
  giftedInclusions: string[]
  multiHotelOptions?: unknown
  highlights: string[]
  isFeatured: boolean
  isActive: boolean
  sortOrder: number
  updatedAt: Date | string
}

interface RawGroupPackagesBundle {
  pkgRows: PublicGroupPackageRow[]
  depRows: PublicGroupDepartureRow[]
  airlineRows: PublicAirlineDto[]
  cityRows: PublicDepartureCityRow[]
  hotelRows: PublicHotelRow[]
}

function sanitizePublicMultiHotelOptions(
  rawOptions: unknown
): PublicMultiHotelOptionDto[] {
  return parseMultiHotelOptionsJsonb(rawOptions).map((opt) => ({
    pkgCode: opt.pkgCode,
    label: opt.label,
    makkahHotelName: opt.makkahHotelName,
    makkahDistance: opt.makkahDistance,
    ...(opt.makkahShuttle !== undefined
      ? { makkahShuttle: opt.makkahShuttle }
      : {}),
    madinahHotelName: opt.madinahHotelName,
    madinahDistance: opt.madinahDistance,
    ...(opt.madinahShuttle !== undefined
      ? { madinahShuttle: opt.madinahShuttle }
      : {}),
    sharingPricePkr: opt.sharingPricePkr,
    quintPricePkr: opt.quintPricePkr ?? 0,
    quadPricePkr: opt.quadPricePkr,
    triplePricePkr: opt.triplePricePkr,
    doublePricePkr: opt.doublePricePkr,
  }))
}

function toPublicGroupPackageDto(
  row: PublicGroupPackageRow & {
    airline: PublicAirlineDto | null
    makkahHotel: PublicHotelRow | null
    madinahHotel: PublicHotelRow | null
    departures: Array<
      PublicGroupDepartureRow & {
        departureCity: PublicDepartureCityRow | null
      }
    >
  },
  includeMultiHotelOptions = true
): PublicGroupPackageDto {
  const makkahHotel = row.makkahHotel ? toPublicHotelDto(row.makkahHotel) : null
  const madinahHotel = row.madinahHotel
    ? toPublicHotelDto(row.madinahHotel)
    : null

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    tier: row.tier,
    packageMode: row.packageMode,
    durationDays: row.durationDays,
    makkahNights: row.makkahNights,
    madinahNights: row.madinahNights,
    includesVisa: row.includesVisa,
    includesTransport: row.includesTransport,
    includesZiyarat: row.includesZiyarat,
    quadPricePkr: row.quadPricePkr,
    triplePricePkr: row.triplePricePkr,
    doublePricePkr: row.doublePricePkr,
    sharingPricePkr: row.sharingPricePkr,
    quintPricePkr: row.quintPricePkr,
    childWithoutBedPricePkr: row.childWithoutBedPricePkr,
    infantPricePkr: row.infantPricePkr,
    makkahHotelNameSnapshot: row.makkahHotelNameSnapshot,
    makkahDistanceMeters: row.makkahDistanceMeters,
    makkahStars: row.makkahStars,
    makkahIsShuttle: row.makkahIsShuttle,
    madinahHotelNameSnapshot: row.madinahHotelNameSnapshot,
    madinahDistanceMeters: row.madinahDistanceMeters,
    madinahStars: row.madinahStars,
    madinahIsShuttle: row.madinahIsShuttle,
    giftedInclusions: Array.isArray(row.giftedInclusions)
      ? row.giftedInclusions
      : [],
    multiHotelOptions: includeMultiHotelOptions
      ? sanitizePublicMultiHotelOptions(row.multiHotelOptions)
      : [],
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    isFeatured: row.isFeatured,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    updatedAt: toHydratedDate(row.updatedAt),
    airline: row.airline
      ? {
          id: row.airline.id,
          name: row.airline.name,
          iataCode: row.airline.iataCode,
          logoUrl: row.airline.logoUrl,
          isDirectAvailable: row.airline.isDirectAvailable,
          isConnectingAvailable: row.airline.isConnectingAvailable,
        }
      : null,
    makkahHotel,
    madinahHotel,
    departures: row.departures.map((dep) => ({
      id: dep.id,
      packageId: dep.packageId,
      batchCode: dep.batchCode,
      departureCityId: dep.departureCityId,
      departureCity: dep.departureCity
        ? {
            id: dep.departureCity.id,
            cityName: dep.departureCity.cityName,
            name: dep.departureCity.cityName,
            airportCode: dep.departureCity.airportCode,
            airportName: dep.departureCity.airportName,
          }
        : null,
      departureDate: dep.departureDate,
      returnDate: dep.returnDate,
      totalSeats: dep.totalSeats,
      bookedSeats: dep.bookedSeats,
      seatsRemaining: Math.max(0, dep.totalSeats - dep.bookedSeats),
      status: dep.status,
      quintPriceOverridePkr: dep.quintPriceOverridePkr,
      quadPriceOverridePkr: dep.quadPriceOverridePkr,
      triplePriceOverridePkr: dep.triplePriceOverridePkr,
      doublePriceOverridePkr: dep.doublePriceOverridePkr,
      sharingPriceOverridePkr: dep.sharingPriceOverridePkr,
      outboundFlightNumber: dep.outboundFlightNumber,
      returnFlightNumber: dep.returnFlightNumber,
      flightScheduleSummary: dep.flightScheduleSummary,
      routingNote: dep.routingNote,
      baggageAllowance: dep.baggageAllowance,
      updatedAt: toHydratedDate(dep.updatedAt),
    })),
  }
}

async function fetchGroupPackagesRaw(
  includeMultiHotelOptions: boolean
): Promise<RawGroupPackagesBundle> {
  const todayPktIso = getTodayPktIso()
  const pkgQuery = includeMultiHotelOptions
    ? db
        .select(PUBLIC_GROUP_PACKAGE_FULL_SELECT)
        .from(schema.groupPackages)
        .where(eq(schema.groupPackages.isActive, true))
        .orderBy(
          desc(schema.groupPackages.isFeatured),
          asc(schema.groupPackages.sortOrder)
        )
    : db
        .select(PUBLIC_GROUP_PACKAGE_BASE_SELECT)
        .from(schema.groupPackages)
        .where(eq(schema.groupPackages.isActive, true))
        .orderBy(
          desc(schema.groupPackages.isFeatured),
          asc(schema.groupPackages.sortOrder)
        )

  const [pkgRows, depRows, airlineRows, cityRows] = await Promise.all([
    pkgQuery,
    db
      .select(PUBLIC_GROUP_DEPARTURE_SELECT)
      .from(schema.groupDepartures)
      .where(
        and(
          ne(schema.groupDepartures.status, "closed"),
          gte(schema.groupDepartures.departureDate, todayPktIso)
        )
      )
      .orderBy(asc(schema.groupDepartures.departureDate)),
    db.select(PUBLIC_AIRLINE_SELECT).from(schema.airlines),
    db.select(PUBLIC_DEPARTURE_CITY_SELECT).from(schema.departureCities),
  ])

  if (pkgRows.length === 0) {
    return {
      pkgRows: [],
      depRows: [],
      airlineRows: [],
      cityRows: [],
      hotelRows: [],
    }
  }

  const hotelIds = Array.from(
    new Set(
      pkgRows
        .flatMap((pkg) => [pkg.makkahHotelId, pkg.madinahHotelId])
        .filter((id): id is string => Boolean(id))
    )
  )

  const hotelRows =
    hotelIds.length > 0
      ? await db
          .select(PUBLIC_HOTEL_SELECT)
          .from(schema.hotels)
          .where(inArray(schema.hotels.id, hotelIds))
      : []

  return { pkgRows, depRows, airlineRows, cityRows, hotelRows }
}

function assemblePublicGroupPackages(
  raw: RawGroupPackagesBundle,
  includeMultiHotelOptions: boolean
): PublicGroupPackageDto[] {
  if (raw.pkgRows.length === 0) {
    return []
  }

  const airlineMap = new Map(raw.airlineRows.map((a) => [a.id, a]))
  const cityMap = new Map(raw.cityRows.map((c) => [c.id, c]))
  const hotelMap = new Map(raw.hotelRows.map((h) => [h.id, h]))

  const depsByPackage = new Map<
    string,
    Array<
      PublicGroupDepartureRow & {
        departureCity: PublicDepartureCityRow | null
      }
    >
  >()

  for (const dep of raw.depRows) {
    const list = depsByPackage.get(dep.packageId) ?? []
    list.push({
      ...dep,
      departureCity: cityMap.get(dep.departureCityId) ?? null,
    })
    depsByPackage.set(dep.packageId, list)
  }

  return raw.pkgRows.map((row) =>
    toPublicGroupPackageDto(
      {
        ...row,
        airline: row.airlineId
          ? (airlineMap.get(row.airlineId) ?? null)
          : null,
        makkahHotel: row.makkahHotelId
          ? (hotelMap.get(row.makkahHotelId) ?? null)
          : null,
        madinahHotel: row.madinahHotelId
          ? (hotelMap.get(row.madinahHotelId) ?? null)
          : null,
        departures: depsByPackage.get(row.id) ?? [],
      },
      includeMultiHotelOptions
    )
  )
}

/**
 * 1. Request-deduped loader for all active Umrah group packages (`with_flight` & `land_only`, wholesale net & SAR stripped).
 * Uses slim SQL projections + Map stitching so 350+ active packages hydrate cleanly without lateral joins.
 */
export const getPublicGroupPackages = cache(
  async (): Promise<PublicGroupPackageDto[]> => {
    try {
      const raw = await fetchGroupPackagesRaw(true)
      return assemblePublicGroupPackages(raw, true)
    } catch {
      return []
    }
  }
)

const loadPublicGroupPackagesSummaryCached = createPublicCachedLoader(
  async (): Promise<RawGroupPackagesBundle> => fetchGroupPackagesRaw(false),
  ["public-group-packages-summary-v1"],
  {
    revalidate: 1800,
    tags: [PUBLIC_CACHE_TAGS.packages],
  }
)

/**
 * Cross-request cached summary loader for all active Umrah packages (`multiHotelOptions: []`),
 * keeping Next.js Data Cache entries well below 2 MB even with 400+ packages.
 */
export const getPublicGroupPackagesSummary = cache(
  async (): Promise<PublicGroupPackageDto[]> => {
    try {
      const raw = await loadPublicGroupPackagesSummaryCached()
      return assemblePublicGroupPackages(raw, false)
    } catch {
      try {
        const raw = await fetchGroupPackagesRaw(false)
        return assemblePublicGroupPackages(raw, false)
      } catch {
        return []
      }
    }
  }
)

const loadPublicGroupPackageSlugsCached = createPublicCachedLoader(
  async (safeLimit: number): Promise<Array<{ slug: string }>> => {
    const rows = await db
      .select({ slug: schema.groupPackages.slug })
      .from(schema.groupPackages)
      .where(eq(schema.groupPackages.isActive, true))
      .orderBy(
        desc(schema.groupPackages.isFeatured),
        asc(schema.groupPackages.sortOrder)
      )
      .limit(safeLimit)
    return rows.filter((r) => r.slug.trim().length > 0)
  },
  ["public-group-package-slugs-v1"],
  {
    revalidate: 3600,
    tags: [PUBLIC_CACHE_TAGS.packages],
  }
)

/**
 * Lightweight cached loader returning active group package slugs for static params / pre-rendering.
 */
export const getPublicGroupPackageSlugs = cache(
  async (limit = 16): Promise<Array<{ slug: string }>> => {
    const safeLimit = Math.max(1, Math.min(500, Math.floor(limit)))
    try {
      return await loadPublicGroupPackageSlugsCached(safeLimit)
    } catch {
      return []
    }
  }
)

async function fetchPublicGroupPackageBySlugRaw(cleanSlug: string): Promise<
  | (PublicGroupPackageRow & {
      airline: PublicAirlineDto | null
      makkahHotel: PublicHotelRow | null
      madinahHotel: PublicHotelRow | null
      departures: Array<
        PublicGroupDepartureRow & {
          departureCity: PublicDepartureCityRow | null
        }
      >
    })
  | null
> {
  const todayPktIso = getTodayPktIso()
  const [pkgRow] = await db
    .select(PUBLIC_GROUP_PACKAGE_FULL_SELECT)
    .from(schema.groupPackages)
    .where(
      and(
        eq(schema.groupPackages.slug, cleanSlug),
        eq(schema.groupPackages.isActive, true)
      )
    )
    .limit(1)

  if (!pkgRow) {
    return null
  }

  const hotelIds = [pkgRow.makkahHotelId, pkgRow.madinahHotelId].filter(
    (id): id is string => Boolean(id)
  )

  const [depRows, airlineRows, hotelRows] = await Promise.all([
    db
      .select(PUBLIC_GROUP_DEPARTURE_SELECT)
      .from(schema.groupDepartures)
      .where(
        and(
          eq(schema.groupDepartures.packageId, pkgRow.id),
          ne(schema.groupDepartures.status, "closed"),
          gte(schema.groupDepartures.departureDate, todayPktIso)
        )
      )
      .orderBy(asc(schema.groupDepartures.departureDate)),
    pkgRow.airlineId
      ? db
          .select(PUBLIC_AIRLINE_SELECT)
          .from(schema.airlines)
          .where(eq(schema.airlines.id, pkgRow.airlineId))
          .limit(1)
      : Promise.resolve([]),
    hotelIds.length > 0
      ? db
          .select(PUBLIC_HOTEL_SELECT)
          .from(schema.hotels)
          .where(inArray(schema.hotels.id, hotelIds))
      : Promise.resolve([]),
  ])

  const cityIds = Array.from(new Set(depRows.map((d) => d.departureCityId)))
  const cityRows =
    cityIds.length > 0
      ? await db
          .select(PUBLIC_DEPARTURE_CITY_SELECT)
          .from(schema.departureCities)
          .where(inArray(schema.departureCities.id, cityIds))
      : []

  const cityMap = new Map(cityRows.map((c) => [c.id, c]))
  const hotelMap = new Map(hotelRows.map((h) => [h.id, h]))

  return {
    ...pkgRow,
    airline: airlineRows[0] ?? null,
    makkahHotel: pkgRow.makkahHotelId
      ? (hotelMap.get(pkgRow.makkahHotelId) ?? null)
      : null,
    madinahHotel: pkgRow.madinahHotelId
      ? (hotelMap.get(pkgRow.madinahHotelId) ?? null)
      : null,
    departures: depRows.map((dep) => ({
      ...dep,
      departureCity: cityMap.get(dep.departureCityId) ?? null,
    })),
  }
}

const loadPublicGroupPackageBySlugCached = createPublicCachedLoader(
  fetchPublicGroupPackageBySlugRaw,
  ["public-group-package-by-slug-v1"],
  {
    revalidate: 1800,
    tags: [PUBLIC_CACHE_TAGS.packages],
  }
)

/**
 * 2. Cached loader for a single active Umrah group package by URL `slug` (wholesale net & SAR stripped).
 * Includes upcoming non-cancelled departures ordered chronologically.
 */
export const getPublicGroupPackageBySlug = cache(
  async (slug: string): Promise<PublicGroupPackageDto | null> => {
    const cleanSlug = (slug || "").trim().toLowerCase()
    if (!cleanSlug) return null
    try {
      const row = await loadPublicGroupPackageBySlugCached(cleanSlug)
      return row ? toPublicGroupPackageDto(row, true) : null
    } catch {
      return null
    }
  }
)

/**
 * 3. Cached loader for active Umrah group packages filtered to a gateway city (`lahore`/`LHE`, `karachi`/`KHI`, `islamabad`/`ISB`).
 */
export const getPublicGroupPackagesByCity = cache(
  async (citySlugOrCode: string): Promise<PublicGroupPackageDto[]> => {
    const gateway =
      resolveAnyPakistanGatewayCity(citySlugOrCode) ??
      resolveUmrahGatewayCity(citySlugOrCode)
    const targetCode = (
      gateway?.airportCode ?? citySlugOrCode.trim().toUpperCase()
    ).trim()
    if (!targetCode) return []

    const allPackages = await getPublicGroupPackages()
    return allPackages
      .map((pkg) => ({
        ...pkg,
        departures: pkg.departures.filter(
          (dep) => dep.departureCity?.airportCode.toUpperCase() === targetCode
        ),
      }))
      .filter((pkg) => pkg.departures.length > 0)
  }
)

export interface PublicHajjPackageDto {
  id: string
  slug: string
  title: string
  seasonYear: number
  maktabTier: string
  durationDays: number
  makkahHotelName: string
  makkahDistanceLabel: string
  madinahHotelName: string
  madinahDistanceLabel: string
  aziziyahStayNotes: string | null
  indicativeSharingPkr: number
  indicativeQuadPkr: number | null
  indicativeTriplePkr: number | null
  indicativeDoublePkr: number | null
  isIndicative: boolean
  regulatoryDisclaimer: string
  highlights: string[]
  isFeatured: boolean
  sortOrder: number
  updatedAt: Date
}

const loadPublicHajjPackagesCached = createPublicCachedLoader(
  async (): Promise<PublicHajjPackageDto[]> => {
    const rows = await db
      .select({
        id: schema.hajjPackages.id,
        slug: schema.hajjPackages.slug,
        title: schema.hajjPackages.title,
        seasonYear: schema.hajjPackages.seasonYear,
        maktabTier: schema.hajjPackages.maktabTier,
        durationDays: schema.hajjPackages.durationDays,
        makkahHotelName: schema.hajjPackages.makkahHotelName,
        makkahDistanceLabel: schema.hajjPackages.makkahDistanceLabel,
        madinahHotelName: schema.hajjPackages.madinahHotelName,
        madinahDistanceLabel: schema.hajjPackages.madinahDistanceLabel,
        aziziyahStayNotes: schema.hajjPackages.aziziyahStayNotes,
        indicativeSharingPkr: schema.hajjPackages.indicativeSharingPkr,
        indicativeQuadPkr: schema.hajjPackages.indicativeQuadPkr,
        indicativeTriplePkr: schema.hajjPackages.indicativeTriplePkr,
        indicativeDoublePkr: schema.hajjPackages.indicativeDoublePkr,
        isIndicative: schema.hajjPackages.isIndicative,
        regulatoryDisclaimer: schema.hajjPackages.regulatoryDisclaimer,
        highlights: schema.hajjPackages.highlights,
        isFeatured: schema.hajjPackages.isFeatured,
        sortOrder: schema.hajjPackages.sortOrder,
        updatedAt: schema.hajjPackages.updatedAt,
      })
      .from(schema.hajjPackages)
      .where(eq(schema.hajjPackages.isActive, true))
      .orderBy(asc(schema.hajjPackages.sortOrder))
    return rows.map((row) => ({
      ...row,
      highlights: Array.isArray(row.highlights) ? row.highlights : [],
    }))
  },
  ["public-hajj-packages-v1"],
  {
    revalidate: 3600,
    tags: [PUBLIC_CACHE_TAGS.cms],
  }
)

/**
 * 4. Cached loader for active indicative Hajj 2027 pre-registration packages (`OD-09e`).
 */
export const getPublicHajjPackages = cache(
  async (): Promise<PublicHajjPackageDto[]> => {
    try {
      const rows = await loadPublicHajjPackagesCached()
      return rows.map((row) => ({
        ...row,
        highlights: Array.isArray(row.highlights) ? row.highlights : [],
        updatedAt: toHydratedDate(row.updatedAt),
      }))
    } catch {
      return []
    }
  }
)

export interface PublicVisaRateDto {
  id: string
  tier: "short_term" | "long_term"
  label: string
  maxDays: number
  pricePkr: number
  notes: string | null
  updatedAt: Date
}

const loadPublicVisaRatesCached = createPublicCachedLoader(
  async (): Promise<PublicVisaRateDto[]> => {
    return await db
      .select({
        id: schema.visaRates.id,
        tier: schema.visaRates.tier,
        label: schema.visaRates.label,
        maxDays: schema.visaRates.maxDays,
        pricePkr: schema.visaRates.pricePkr,
        notes: schema.visaRates.notes,
        updatedAt: schema.visaRates.updatedAt,
      })
      .from(schema.visaRates)
      .orderBy(asc(schema.visaRates.maxDays))
  },
  ["public-visa-rates-v1"],
  {
    revalidate: 3600,
    tags: [PUBLIC_CACHE_TAGS.cms],
  }
)

/**
 * 5. Cached loader for Umrah visa tiers (wholesale `*Sar` & `updatedByUserId` columns stripped).
 */
export const getPublicVisaRates = cache(
  async (): Promise<PublicVisaRateDto[]> => {
    try {
      const rows = await loadPublicVisaRatesCached()
      return rows.map((row) => ({
        ...row,
        updatedAt: toHydratedDate(row.updatedAt),
      }))
    } catch {
      return []
    }
  }
)

const loadAllPublicHotelsCached = createPublicCachedLoader(
  async (): Promise<PublicHotelDto[]> => {
    const todayPktIso = getTodayPktIso()
    const rows = await db
      .select(PUBLIC_HOTEL_SELECT)
      .from(schema.hotels)
      .where(
        and(
          eq(schema.hotels.isActive, true),
          or(
            isNull(schema.hotels.validUntil),
            gte(schema.hotels.validUntil, todayPktIso)
          )
        )
      )
      .orderBy(
        desc(schema.hotels.isFeatured),
        desc(schema.hotels.starRating),
        asc(schema.hotels.distanceMeters),
        asc(schema.hotels.sortOrder)
      )
    return rows
      .filter((row) => !row.validUntil || row.validUntil >= todayPktIso)
      .map(toPublicHotelDto)
  },
  ["public-hotels-catalog-v1"],
  {
    revalidate: 3600,
    tags: [PUBLIC_CACHE_TAGS.hotels],
  }
)

/**
 * 6. Cached loader for Makkah & Madinah hotels (ALL wholesale `*PriceSar*` columns stripped & expired contracts excluded).
 */
export const getPublicHotelsCatalog = cache(
  async (city?: "makkah" | "madinah"): Promise<PublicHotelDto[]> => {
    try {
      const todayPktIso = getTodayPktIso()
      const rows = await loadAllPublicHotelsCached()
      const filtered = rows.filter(
        (h) =>
          (!city || h.city === city) &&
          (!h.validUntil || h.validUntil >= todayPktIso)
      )
      return filtered.map((h) => ({
        ...h,
        updatedAt: toHydratedDate(h.updatedAt),
      }))
    } catch {
      return []
    }
  }
)

const loadHomeTopHotelsCached = createPublicCachedLoader(
  async (safeLimit: number): Promise<PublicHotelDto[]> => {
    const todayPktIso = getTodayPktIso()
    const rows = await db
      .select(PUBLIC_HOTEL_SELECT)
      .from(schema.hotels)
      .where(
        and(
          eq(schema.hotels.isActive, true),
          or(
            isNull(schema.hotels.validUntil),
            gte(schema.hotels.validUntil, todayPktIso)
          )
        )
      )
      .orderBy(
        desc(schema.hotels.isFeatured),
        asc(schema.hotels.distanceMeters),
        asc(schema.hotels.sortOrder)
      )
      .limit(safeLimit)
    return rows.map(toPublicHotelDto)
  },
  ["public-home-top-hotels-v1"],
  {
    revalidate: 3600,
    tags: [PUBLIC_CACHE_TAGS.hotels],
  }
)

/**
 * Lightweight cached loader fetching only top `limit` active featured/closest Haramain hotels for `/`.
 */
export const getPublicHomeTopHotels = cache(
  async (limit = 4): Promise<PublicHotelDto[]> => {
    const safeLimit = Math.max(1, Math.min(24, Math.floor(limit)))
    try {
      const rows = await loadHomeTopHotelsCached(safeLimit)
      return rows.map((h) => ({
        ...h,
        updatedAt: toHydratedDate(h.updatedAt),
      }))
    } catch {
      return []
    }
  }
)

export interface PublicVehicleDto {
  id: string
  name: string
  category: "sedan" | "suv" | "van" | "minibus" | "bus" | "train"
  bookingMode: "private_only" | "shared_only" | "shared_and_private"
  seatCapacity: number
  luggageCapacity: number
  allowsCustomPickupTime: boolean
  imageUrl: string | null
  description: string | null
  sortOrder: number
  updatedAt: Date
}

const loadPublicVehiclesCatalogCached = createPublicCachedLoader(
  async (): Promise<PublicVehicleDto[]> => {
    return await db
      .select({
        id: schema.vehicles.id,
        name: schema.vehicles.name,
        category: schema.vehicles.category,
        bookingMode: schema.vehicles.bookingMode,
        seatCapacity: schema.vehicles.seatCapacity,
        luggageCapacity: schema.vehicles.luggageCapacity,
        allowsCustomPickupTime: schema.vehicles.allowsCustomPickupTime,
        imageUrl: schema.vehicles.imageUrl,
        description: schema.vehicles.description,
        sortOrder: schema.vehicles.sortOrder,
        updatedAt: schema.vehicles.updatedAt,
      })
      .from(schema.vehicles)
      .where(eq(schema.vehicles.isActive, true))
      .orderBy(asc(schema.vehicles.sortOrder))
  },
  ["public-vehicles-catalog-v1"],
  {
    revalidate: 3600,
    tags: [PUBLIC_CACHE_TAGS.cms],
  }
)

/**
 * 7. Cached loader for KSA ground transport & Haramain Train fleet (`defaultRateSar` & `ziyaratRateSar` stripped).
 */
export const getPublicVehiclesCatalog = cache(
  async (): Promise<PublicVehicleDto[]> => {
    try {
      const rows = await loadPublicVehiclesCatalogCached()
      return rows.map((row) => ({
        ...row,
        updatedAt: toHydratedDate(row.updatedAt),
      }))
    } catch {
      return []
    }
  }
)

export interface PublicZiyaratDto {
  id: string
  city: "makkah" | "madinah"
  name: string
  arabicName: string
  description: string
  imageUrl: string | null
  sortOrder: number
  updatedAt: Date
}

const loadAllPublicZiyaratCached = createPublicCachedLoader(
  async (): Promise<PublicZiyaratDto[]> => {
    return await db
      .select({
        id: schema.ziyaratPlaces.id,
        city: schema.ziyaratPlaces.city,
        name: schema.ziyaratPlaces.name,
        arabicName: schema.ziyaratPlaces.arabicName,
        description: schema.ziyaratPlaces.description,
        imageUrl: schema.ziyaratPlaces.imageUrl,
        sortOrder: schema.ziyaratPlaces.sortOrder,
        updatedAt: schema.ziyaratPlaces.updatedAt,
      })
      .from(schema.ziyaratPlaces)
      .where(eq(schema.ziyaratPlaces.isActive, true))
      .orderBy(asc(schema.ziyaratPlaces.sortOrder))
  },
  ["public-ziyarat-catalog-v1"],
  {
    revalidate: 3600,
    tags: [PUBLIC_CACHE_TAGS.cms],
  }
)

/**
 * 8. Cached loader for sacred Makkah & Madinah Ziyarat landmarks.
 */
export const getPublicZiyaratCatalog = cache(
  async (city?: "makkah" | "madinah"): Promise<PublicZiyaratDto[]> => {
    try {
      const rows = await loadAllPublicZiyaratCached()
      const filtered = city ? rows.filter((z) => z.city === city) : rows
      return filtered.map((row) => ({
        ...row,
        updatedAt: toHydratedDate(row.updatedAt),
      }))
    } catch {
      return []
    }
  }
)

export type PublicFaqCategory =
  | "general"
  | "visa"
  | "hotels"
  | "transport"
  | "packages"
  | "hajj"

export interface PublicFaqDto {
  id: string
  category: PublicFaqCategory
  question: string
  answer: string
  sortOrder: number
  updatedAt: Date
}

const loadAllPublicFaqsCached = createPublicCachedLoader(
  async (): Promise<PublicFaqDto[]> => {
    return await db
      .select({
        id: schema.faqs.id,
        category: schema.faqs.category,
        question: schema.faqs.question,
        answer: schema.faqs.answer,
        sortOrder: schema.faqs.sortOrder,
        updatedAt: schema.faqs.updatedAt,
      })
      .from(schema.faqs)
      .where(eq(schema.faqs.isActive, true))
      .orderBy(asc(schema.faqs.sortOrder))
  },
  ["public-faqs-v1"],
  {
    revalidate: 3600,
    tags: [PUBLIC_CACHE_TAGS.cms],
  }
)

/**
 * 9. Cached loader for active FAQs (optionally filtered by category).
 */
export const getPublicFaqs = cache(
  async (category?: PublicFaqCategory): Promise<PublicFaqDto[]> => {
    try {
      const rows = await loadAllPublicFaqsCached()
      const filtered = category
        ? rows.filter((f) => f.category === category)
        : rows
      return filtered.map((row) => ({
        ...row,
        updatedAt: toHydratedDate(row.updatedAt),
      }))
    } catch {
      return []
    }
  }
)

export interface PublicHeroSlideDto {
  id: string
  badge: string | null
  title: string
  subtitle: string
  imageUrl: string
  videoUrl: string | null
  primaryCtaLabel: string
  primaryCtaUrl: string
  secondaryCtaLabel: string | null
  secondaryCtaUrl: string | null
  sortOrder: number
  updatedAt: Date
}

const loadPublicHeroSlidesCached = createPublicCachedLoader(
  async (): Promise<PublicHeroSlideDto[]> => {
    return await db
      .select({
        id: schema.heroSlides.id,
        badge: schema.heroSlides.badge,
        title: schema.heroSlides.title,
        subtitle: schema.heroSlides.subtitle,
        imageUrl: schema.heroSlides.imageUrl,
        videoUrl: schema.heroSlides.videoUrl,
        primaryCtaLabel: schema.heroSlides.primaryCtaLabel,
        primaryCtaUrl: schema.heroSlides.primaryCtaUrl,
        secondaryCtaLabel: schema.heroSlides.secondaryCtaLabel,
        secondaryCtaUrl: schema.heroSlides.secondaryCtaUrl,
        sortOrder: schema.heroSlides.sortOrder,
        updatedAt: schema.heroSlides.updatedAt,
      })
      .from(schema.heroSlides)
      .where(eq(schema.heroSlides.isActive, true))
      .orderBy(asc(schema.heroSlides.sortOrder))
  },
  ["public-hero-slides-v1"],
  {
    revalidate: 3600,
    tags: [PUBLIC_CACHE_TAGS.cms],
  }
)

/**
 * 10. Cached loader for active homepage hero slides.
 */
export const getPublicHeroSlides = cache(
  async (): Promise<PublicHeroSlideDto[]> => {
    try {
      const rows = await loadPublicHeroSlidesCached()
      return rows.map((row) => ({
        ...row,
        updatedAt: toHydratedDate(row.updatedAt),
      }))
    } catch {
      return []
    }
  }
)

export const getPublicHeroSlidesCached = getPublicHeroSlides

const loadPublicActiveAirlinesCached = createPublicCachedLoader(
  async (): Promise<PublicAirlineDto[]> => {
    return await db
      .select(PUBLIC_AIRLINE_SELECT)
      .from(schema.airlines)
      .where(eq(schema.airlines.isActive, true))
      .orderBy(asc(schema.airlines.sortOrder))
  },
  ["public-active-airlines-v1"],
  {
    revalidate: 3600,
    tags: [PUBLIC_CACHE_TAGS.cms],
  }
)

/**
 * Lightweight cached loader for active partner airlines displayed on `/`.
 */
export const getPublicActiveAirlinesCached = cache(
  async (): Promise<PublicAirlineDto[]> => {
    try {
      return await loadPublicActiveAirlinesCached()
    } catch {
      return []
    }
  }
)

export interface PublicTestimonialDto {
  id: string
  pilgrimName: string
  city: string
  packageOrJourneyType: string
  rating: number
  quote: string
  avatarUrl: string | null
  isFeatured: boolean
  sortOrder: number
  updatedAt: Date
}

const loadPublicTestimonialsCached = createPublicCachedLoader(
  async (): Promise<PublicTestimonialDto[]> => {
    return await db
      .select({
        id: schema.testimonials.id,
        pilgrimName: schema.testimonials.pilgrimName,
        city: schema.testimonials.city,
        packageOrJourneyType: schema.testimonials.packageOrJourneyType,
        rating: schema.testimonials.rating,
        quote: schema.testimonials.quote,
        avatarUrl: schema.testimonials.avatarUrl,
        isFeatured: schema.testimonials.isFeatured,
        sortOrder: schema.testimonials.sortOrder,
        updatedAt: schema.testimonials.updatedAt,
      })
      .from(schema.testimonials)
      .where(eq(schema.testimonials.isActive, true))
      .orderBy(
        desc(schema.testimonials.isFeatured),
        asc(schema.testimonials.sortOrder)
      )
  },
  ["public-testimonials-v1"],
  {
    revalidate: 3600,
    tags: [PUBLIC_CACHE_TAGS.cms],
  }
)

/**
 * 11. Cached loader for active public testimonials.
 */
export const getPublicTestimonials = cache(
  async (): Promise<PublicTestimonialDto[]> => {
    try {
      const rows = await loadPublicTestimonialsCached()
      return rows.map((row) => ({
        ...row,
        updatedAt: toHydratedDate(row.updatedAt),
      }))
    } catch {
      return []
    }
  }
)

export type PublicGroupTicketCategory =
  | "umrah"
  | "ksa_one_way"
  | "uae_one_way"
  | "gulf_other"
  | "uk_other"

export interface PublicGroupTicketDto {
  id: string
  slug: string
  ticketCode: string
  category: PublicGroupTicketCategory
  isRoundTrip: boolean
  originCode: string
  destinationCode: string
  sector: string
  airlineNameSnapshot: string
  airline: PublicAirlineDto | null
  departureCity: PublicDepartureCityDto | null
  outboundFlightNumber: string
  outboundDate: string
  outboundTime: string | null
  returnFlightNumber: string | null
  returnDate: string | null
  returnTime: string | null
  baggageAllowance: string | null
  mealIncluded: boolean
  totalSeats: number
  bookedSeats: number
  seatsRemaining: number
  status: "open" | "filling_fast" | "sold_out" | "closed"
  adultPricePkr: number
  childPricePkr: number
  infantPricePkr: number
  isFeatured: boolean
  updatedAt: Date
}

interface PublicGroupTicketRow {
  id: string
  slug: string
  ticketCode: string
  category: PublicGroupTicketCategory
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
  bookedSeats: number
  status: "open" | "filling_fast" | "sold_out" | "closed"
  adultPricePkr: number
  childPricePkr: number
  infantPricePkr: number
  isFeatured: boolean
  updatedAt: Date | string
}

interface RawGroupTicketsBundle {
  rows: PublicGroupTicketRow[]
  airlineRows: PublicAirlineDto[]
  cityRows: PublicDepartureCityRow[]
}

const PUBLIC_GROUP_TICKET_SELECT = {
  id: schema.groupTickets.id,
  slug: schema.groupTickets.slug,
  ticketCode: schema.groupTickets.ticketCode,
  category: schema.groupTickets.category,
  isRoundTrip: schema.groupTickets.isRoundTrip,
  departureCityId: schema.groupTickets.departureCityId,
  originCode: schema.groupTickets.originCode,
  destinationCode: schema.groupTickets.destinationCode,
  sector: schema.groupTickets.sector,
  airlineId: schema.groupTickets.airlineId,
  airlineNameSnapshot: schema.groupTickets.airlineNameSnapshot,
  outboundFlightNumber: schema.groupTickets.outboundFlightNumber,
  outboundDate: schema.groupTickets.outboundDate,
  outboundTime: schema.groupTickets.outboundTime,
  returnFlightNumber: schema.groupTickets.returnFlightNumber,
  returnDate: schema.groupTickets.returnDate,
  returnTime: schema.groupTickets.returnTime,
  baggageAllowance: schema.groupTickets.baggageAllowance,
  mealIncluded: schema.groupTickets.mealIncluded,
  totalSeats: schema.groupTickets.totalSeats,
  bookedSeats: schema.groupTickets.bookedSeats,
  status: schema.groupTickets.status,
  adultPricePkr: schema.groupTickets.adultPricePkr,
  childPricePkr: schema.groupTickets.childPricePkr,
  infantPricePkr: schema.groupTickets.infantPricePkr,
  isFeatured: schema.groupTickets.isFeatured,
  updatedAt: schema.groupTickets.updatedAt,
}

async function fetchPublicGroupTicketsRaw(): Promise<RawGroupTicketsBundle> {
  const todayPktIso = getTodayPktIso()
  const rows = await db
    .select(PUBLIC_GROUP_TICKET_SELECT)
    .from(schema.groupTickets)
    .where(
      and(
        eq(schema.groupTickets.isActive, true),
        gte(schema.groupTickets.outboundDate, todayPktIso),
        ne(schema.groupTickets.status, "closed")
      )
    )
    .orderBy(
      desc(schema.groupTickets.isFeatured),
      asc(schema.groupTickets.outboundDate),
      asc(schema.groupTickets.sortOrder)
    )

  if (rows.length === 0) {
    return { rows: [], airlineRows: [], cityRows: [] }
  }

  const airlineIds = Array.from(
    new Set(rows.map((r) => r.airlineId).filter((id): id is string => Boolean(id)))
  )
  const cityIds = Array.from(
    new Set(
      rows
        .map((r) => r.departureCityId)
        .filter((id): id is string => Boolean(id))
    )
  )

  const [airlineRows, cityRows] = await Promise.all([
    airlineIds.length > 0
      ? db
          .select(PUBLIC_AIRLINE_SELECT)
          .from(schema.airlines)
          .where(inArray(schema.airlines.id, airlineIds))
      : Promise.resolve([]),
    cityIds.length > 0
      ? db
          .select(PUBLIC_DEPARTURE_CITY_SELECT)
          .from(schema.departureCities)
          .where(inArray(schema.departureCities.id, cityIds))
      : Promise.resolve([]),
  ])

  return { rows, airlineRows, cityRows }
}

function hydratePublicGroupTickets(
  raw: RawGroupTicketsBundle
): PublicGroupTicketDto[] {
  if (raw.rows.length === 0) {
    return []
  }

  const airlineMap = new Map(raw.airlineRows.map((a) => [a.id, a]))
  const cityMap = new Map(raw.cityRows.map((c) => [c.id, c]))

  return raw.rows.map((row) => {
    const airline = row.airlineId
      ? (airlineMap.get(row.airlineId) ?? null)
      : null
    const city = row.departureCityId
      ? (cityMap.get(row.departureCityId) ?? null)
      : null

    return {
      id: row.id,
      slug: row.slug,
      ticketCode: row.ticketCode,
      category: row.category,
      isRoundTrip: row.isRoundTrip,
      originCode: row.originCode,
      destinationCode: row.destinationCode,
      sector: row.sector,
      airlineNameSnapshot: row.airlineNameSnapshot,
      airline: airline
        ? {
            id: airline.id,
            name: airline.name,
            iataCode: airline.iataCode,
            logoUrl: airline.logoUrl,
            isDirectAvailable: airline.isDirectAvailable,
            isConnectingAvailable: airline.isConnectingAvailable,
          }
        : null,
      departureCity: city
        ? {
            id: city.id,
            cityName: city.cityName,
            name: city.cityName,
            airportCode: city.airportCode,
            airportName: city.airportName,
          }
        : null,
      outboundFlightNumber: row.outboundFlightNumber,
      outboundDate: row.outboundDate,
      outboundTime: row.outboundTime,
      returnFlightNumber: row.returnFlightNumber,
      returnDate: row.returnDate,
      returnTime: row.returnTime,
      baggageAllowance: row.baggageAllowance,
      mealIncluded: row.mealIncluded,
      totalSeats: row.totalSeats,
      bookedSeats: row.bookedSeats,
      seatsRemaining: Math.max(0, row.totalSeats - row.bookedSeats),
      status: row.status,
      adultPricePkr: row.adultPricePkr,
      childPricePkr: row.childPricePkr,
      infantPricePkr: row.infantPricePkr,
      isFeatured: row.isFeatured,
      updatedAt: toHydratedDate(row.updatedAt),
    }
  })
}

const loadPublicGroupTicketsCached = createPublicCachedLoader(
  fetchPublicGroupTicketsRaw,
  ["public-group-tickets-v1"],
  {
    revalidate: 1800,
    tags: [PUBLIC_CACHE_TAGS.tickets],
  }
)

/**
 * 12. Cached loader for active standalone group air tickets (`CONST-SEO-02`: wholesale net & vendor refs stripped).
 */
export const getPublicGroupTickets = cache(
  async (): Promise<PublicGroupTicketDto[]> => {
    try {
      const raw = await loadPublicGroupTicketsCached()
      return hydratePublicGroupTickets(raw)
    } catch {
      try {
        const raw = await fetchPublicGroupTicketsRaw()
        return hydratePublicGroupTickets(raw)
      } catch {
        return []
      }
    }
  }
)
