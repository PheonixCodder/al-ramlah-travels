import crypto from "node:crypto"
import { and, eq } from "drizzle-orm"
import { expandVendorPayloadHotelOptions } from "@/lib/domain/vendor-sync-compact"

export type GroupRoomOccupancyTierKey =
  | "sharing"
  | "quint"
  | "double"
  | "triple"
  | "quad"

/**
 * Canonical minimum hotel-bed occupant counts (`adults + childrenWithBed`) per Umrah room tier (`AUD-40c`).
 * Kept local to avoid cross-track coupling while Track 1 concurrently updates `vendor-sync.ts`.
 */
export const ROOM_BED_MIN_BY_TYPE: Readonly<
  Record<GroupRoomOccupancyTierKey, number>
> = {
  sharing: 1,
  double: 2,
  triple: 3,
  quad: 4,
  quint: 5,
} as const

export function getMinHotelBedsForRoomType(
  roomType: string | null | undefined
): number {
  const normalized = typeof roomType === "string" ? roomType.trim().toLowerCase() : ""
  if (normalized in ROOM_BED_MIN_BY_TYPE) {
    return ROOM_BED_MIN_BY_TYPE[normalized as GroupRoomOccupancyTierKey]
  }
  return 1
}

export function normalizeGroupRoomTier(
  roomType: string | null | undefined
): GroupRoomOccupancyTierKey | null {
  const normalized = typeof roomType === "string" ? roomType.trim().toLowerCase() : ""
  if (
    normalized === "sharing" ||
    normalized === "quint" ||
    normalized === "double" ||
    normalized === "triple" ||
    normalized === "quad"
  ) {
    return normalized
  }
  return null
}

export function formatRoomTierLabel(
  roomType: string | null | undefined
): string | null {
  const tier = normalizeGroupRoomTier(roomType)
  if (!tier) return null
  switch (tier) {
    case "sharing":
      return "Sharing Bed"
    case "quint":
      return "Quint Bed (5-Bed)"
    case "quad":
      return "Quad Room (4-Bed)"
    case "triple":
      return "Triple Room (3-Bed)"
    case "double":
      return "Double Room (2-Bed)"
  }
}

export function formatItineraryDistanceLabel(
  distanceMeters: number | null | undefined,
  isShuttle: boolean | null | undefined,
  fallbackLabel?: string | null
): string | null {
  if (fallbackLabel && fallbackLabel.trim().length > 0) {
    return fallbackLabel.trim()
  }
  if (isShuttle) {
    return "Dedicated Shuttle Service"
  }
  if (
    typeof distanceMeters === "number" &&
    Number.isFinite(distanceMeters) &&
    distanceMeters >= 0
  ) {
    const rounded = Math.round(distanceMeters)
    if (rounded === 0) return "0m Haram Courtyard"
    if (rounded < 1000) return `${rounded}m walk`
    return `${(rounded / 1000).toFixed(1)} km`
  }
  return null
}

export interface GroupItineraryHotelInput {
  name: string
  starRating?: number | null
  distanceLabel?: string | null
  distanceMeters?: number | null
  accessType?: string | null
}

export interface GroupItineraryMultiHotelOptionInput {
  pkgCode: string
  label: string
  makkahHotelName: string
  makkahDistance?: string | null
  makkahShuttle?: boolean
  madinahHotelName: string
  madinahDistance?: string | null
  madinahShuttle?: boolean
}

export interface GroupItineraryPackageInput {
  id?: string | null
  title?: string | null
  makkahNights?: number | null
  madinahNights?: number | null
  makkahHotel?: GroupItineraryHotelInput | null
  madinahHotel?: GroupItineraryHotelInput | null
  makkahHotelNameSnapshot?: string | null
  madinahHotelNameSnapshot?: string | null
  makkahStars?: number | null
  madinahStars?: number | null
  makkahDistanceMeters?: number | null
  madinahDistanceMeters?: number | null
  makkahIsShuttle?: boolean | null
  madinahIsShuttle?: boolean | null
  multiHotelOptions?: ReadonlyArray<GroupItineraryMultiHotelOptionInput> | null
  airline?: { name?: string | null; iataCode?: string | null } | null
}

export interface GroupItineraryDepartureInput {
  batchCode?: string | null
  departureDate?: string | null
  returnDate?: string | null
  outboundFlightNumber?: string | null
  returnFlightNumber?: string | null
  flightScheduleSummary?: string | null
  routingNote?: string | null
  baggageAllowance?: string | null
  departureCity?: { cityName?: string | null; airportCode?: string | null } | null
}

export interface GroupItineraryTicketInput {
  ticketCode?: string | null
  sector?: string | null
  airlineNameSnapshot?: string | null
  airlineName?: string | null
  outboundFlightNumber?: string | null
  outboundDate?: string | null
  outboundTime?: string | null
  returnFlightNumber?: string | null
  returnDate?: string | null
  returnTime?: string | null
  pnrCode?: string | null
  baggageAllowance?: string | null
  mealIncluded?: boolean | null
  isRoundTrip?: boolean | null
}

export interface ResolveGroupBookingItineraryInput {
  groupPackage?: GroupItineraryPackageInput | null
  selectedHotelOptionCode?: string | null
  selectedRoomType?: string | null
  groupDeparture?: GroupItineraryDepartureInput | null
  groupTicket?: GroupItineraryTicketInput | null
  customerPriceNotes?: string | null
  departureCity?: { cityName?: string | null; airportCode?: string | null } | null
  preferredAirline?: { name?: string | null; iataCode?: string | null } | null
  vendorSyncPayloads?: ReadonlyArray<unknown>
}

export interface ResolvedGroupHotelStay {
  city: "makkah" | "madinah"
  hotelName: string
  starRating: number | null
  distanceLabel: string | null
  nights: number
  isShuttle: boolean
}

export interface ResolvedGroupFlightItinerary {
  kind: "group_package" | "group_ticket"
  airlineLabel: string | null
  departureCityLabel: string | null
  batchCode: string | null
  ticketCode: string | null
  pnrCode: string | null
  sector: string | null
  departureDate: string | null
  returnDate: string | null
  outboundFlightNumber: string | null
  outboundTime: string | null
  returnFlightNumber: string | null
  returnTime: string | null
  flightScheduleSummary: string | null
  routingNote: string | null
  baggageAllowance: string | null
  mealIncluded: boolean | null
  isRoundTrip: boolean | null
}

export interface ResolvedGroupBookingItinerary {
  selectedOptionCode: string | null
  selectedOptionLabel: string | null
  selectedRoomType: GroupRoomOccupancyTierKey | null
  selectedRoomTierLabel: string | null
  makkahHotel: ResolvedGroupHotelStay | null
  madinahHotel: ResolvedGroupHotelStay | null
  hotelsSummaryText: string | null
  stays: ResolvedGroupHotelStay[]
  flight: ResolvedGroupFlightItinerary | null
}

function cleanTextOrNull(val: string | null | undefined): string | null {
  if (typeof val !== "string") return null
  const trimmed = val.trim()
  return trimmed.length > 0 ? trimmed : null
}

function buildMatrixOptionCode(packageId: string, rawKey: string): string {
  const hex = crypto
    .createHash("sha256")
    .update(`${packageId}:${rawKey}`)
    .digest("hex")
    .slice(0, 8)
    .toUpperCase()
  return `OPT-${hex}`
}

function isRawOptionPlaceholder(text: string | null): boolean {
  if (!text) return true
  const trimmed = text.trim()
  return (
    trimmed.length === 0 ||
    /^Option\s+OPT-[A-Z0-9]+$/i.test(trimmed) ||
    /^OPT-[A-Z0-9]+$/i.test(trimmed)
  )
}

interface ParsedNotesHotels {
  optionCode: string | null
  optionLabel: string | null
  makkahHotelName: string | null
  madinahHotelName: string | null
}

/**
 * Extracts Makkah/Madinah hotel pairs snapshotted inside `applications.customerPriceNotes`:
 * - `[Option OPT-XXXX: Swissotel Makkah & Anwar Al Madinah]` (`public-booking.ts`)
 * - `[Royal Tier (Swissotel Makkah / Anwar Al Madinah)]` (legacy `applications.ts`)
 */
export function parseHotelsFromCustomerPriceNotes(
  notes: string | null | undefined
): ParsedNotesHotels | null {
  const cleanNotes = cleanTextOrNull(notes)
  if (!cleanNotes) return null

  const modernMatch = /\[Option\s+([^\]:\s]+)\s*:\s*([^\]]+)\]/i.exec(
    cleanNotes
  )
  if (modernMatch) {
    const code = cleanTextOrNull(modernMatch[1])
    const body = cleanTextOrNull(modernMatch[2])
    if (body) {
      const splitAmp = body.split(/\s+&\s+/)
      const splitSlash = splitAmp.length >= 2 ? splitAmp : body.split(/\s+\/\s+/)
      const makkahHotelName = cleanTextOrNull(splitSlash[0])
      const madinahHotelName = cleanTextOrNull(splitSlash[1])
      if (makkahHotelName && !isRawOptionPlaceholder(makkahHotelName)) {
        return {
          optionCode: code,
          optionLabel: body,
          makkahHotelName,
          madinahHotelName:
            madinahHotelName && !isRawOptionPlaceholder(madinahHotelName)
              ? madinahHotelName
              : null,
        }
      }
    }
  }

  const legacyMatch = /\[([^\]()]+?)\s*\(([^()]+?)\)\]/.exec(cleanNotes)
  if (legacyMatch) {
    const label = cleanTextOrNull(legacyMatch[1])
    const inner = cleanTextOrNull(legacyMatch[2])
    if (inner) {
      const parts = inner.split(/\s*(?:\/|&)\s*/)
      const makkahHotelName = cleanTextOrNull(parts[0])
      const madinahHotelName = cleanTextOrNull(parts[1])
      if (makkahHotelName && !isRawOptionPlaceholder(makkahHotelName)) {
        return {
          optionCode: null,
          optionLabel: label,
          makkahHotelName,
          madinahHotelName:
            madinahHotelName && !isRawOptionPlaceholder(madinahHotelName)
              ? madinahHotelName
              : null,
        }
      }
    }
  }

  return null
}

function buildResolvedHotelsFromPackage(
  groupPackage: GroupItineraryPackageInput,
  selectedHotelOptionCode: string | null,
  customerPriceNotes: string | null | undefined,
  vendorSyncPayloads: ReadonlyArray<unknown> | undefined
): {
  makkahHotel: ResolvedGroupHotelStay | null
  madinahHotel: ResolvedGroupHotelStay | null
  selectedOptionLabel: string | null
  matchedOption: boolean
} {
  const packageId = cleanTextOrNull(groupPackage.id)
  const targetCode = cleanTextOrNull(selectedHotelOptionCode)
  const targetCodeLower = targetCode?.toLowerCase() ?? null
  const defaultMakkahNights = Math.max(
    0,
    Math.round(groupPackage.makkahNights ?? 0)
  )
  const defaultMadinahNights = Math.max(
    0,
    Math.round(groupPackage.madinahNights ?? 0)
  )

  // Tier 1: Look up selectedHotelOptionCode inside groupPackage.multiHotelOptions
  const multiOpts = groupPackage.multiHotelOptions ?? []
  if (targetCodeLower && multiOpts.length > 0) {
    const matchedIdx = multiOpts.findIndex((opt, idx) => {
      const pkgCodeMatch = opt.pkgCode.trim().toLowerCase() === targetCodeLower
      const labelMatch = opt.label.trim().toLowerCase() === targetCodeLower
      const hashedPkgCodeMatch =
        Boolean(packageId) &&
        buildMatrixOptionCode(packageId!, opt.pkgCode.trim()).toLowerCase() ===
          targetCodeLower
      const hashedMultiIdxMatch =
        Boolean(packageId) &&
        buildMatrixOptionCode(packageId!, `multi-${idx}`).toLowerCase() ===
          targetCodeLower
      return (
        pkgCodeMatch ||
        labelMatch ||
        hashedPkgCodeMatch ||
        hashedMultiIdxMatch
      )
    })

    if (matchedIdx >= 0) {
      const opt = multiOpts[matchedIdx]!
      const makkahName = cleanTextOrNull(opt.makkahHotelName)
      const madinahName = cleanTextOrNull(opt.madinahHotelName)
      const makkahHotel: ResolvedGroupHotelStay | null = makkahName
        ? {
            city: "makkah",
            hotelName: makkahName,
            starRating:
              groupPackage.makkahHotel?.name.trim().toLowerCase() ===
              makkahName.toLowerCase()
                ? (groupPackage.makkahHotel.starRating ??
                  groupPackage.makkahStars ??
                  null)
                : null,
            distanceLabel: formatItineraryDistanceLabel(
              null,
              opt.makkahShuttle,
              opt.makkahDistance
            ),
            nights: defaultMakkahNights,
            isShuttle: Boolean(opt.makkahShuttle),
          }
        : null
      const madinahHotel: ResolvedGroupHotelStay | null = madinahName
        ? {
            city: "madinah",
            hotelName: madinahName,
            starRating:
              groupPackage.madinahHotel?.name.trim().toLowerCase() ===
              madinahName.toLowerCase()
                ? (groupPackage.madinahHotel.starRating ??
                  groupPackage.madinahStars ??
                  null)
                : null,
            distanceLabel: formatItineraryDistanceLabel(
              null,
              opt.madinahShuttle,
              opt.madinahDistance
            ),
            nights: defaultMadinahNights,
            isShuttle: Boolean(opt.madinahShuttle),
          }
        : null

      return {
        makkahHotel,
        madinahHotel,
        selectedOptionLabel: cleanTextOrNull(opt.label),
        matchedOption: true,
      }
    }
  }

  // Tier 2: Look up selectedHotelOptionCode inside vendor_sync_items payloads (sanitized: zero net costs/vendor refs)
  if (targetCodeLower && vendorSyncPayloads && vendorSyncPayloads.length > 0) {
    for (const payload of vendorSyncPayloads) {
      const expanded = expandVendorPayloadHotelOptions(payload)
      for (let optIdx = 0; optIdx < expanded.length; optIdx++) {
        const opt = expanded[optIdx]!
        const refRaw = cleanTextOrNull(opt.optionRef) ?? `opt-${optIdx}`
        const hashedRef = packageId
          ? buildMatrixOptionCode(packageId, refRaw).toLowerCase()
          : null
        const matches =
          refRaw.toLowerCase() === targetCodeLower ||
          (hashedRef !== null && hashedRef === targetCodeLower) ||
          cleanTextOrNull(opt.title)?.toLowerCase() === targetCodeLower

        if (matches) {
          const makkahName = cleanTextOrNull(opt.makkahHotel.name)
          const madinahName = opt.madinahHotel
            ? cleanTextOrNull(opt.madinahHotel.name)
            : null
          const makkahNights =
            opt.makkahNights > 0 ? opt.makkahNights : defaultMakkahNights
          const madinahNights =
            opt.madinahNights > 0 ? opt.madinahNights : defaultMadinahNights

          return {
            makkahHotel: makkahName
              ? {
                  city: "makkah",
                  hotelName: makkahName,
                  starRating:
                    typeof opt.makkahHotel.stars === "number"
                      ? opt.makkahHotel.stars
                      : null,
                  distanceLabel: formatItineraryDistanceLabel(
                    opt.makkahHotel.distanceMeters,
                    opt.makkahHotel.isShuttle,
                    null
                  ),
                  nights: makkahNights,
                  isShuttle: Boolean(opt.makkahHotel.isShuttle),
                }
              : null,
            madinahHotel: madinahName
              ? {
                  city: "madinah",
                  hotelName: madinahName,
                  starRating:
                    typeof opt.madinahHotel?.stars === "number"
                      ? opt.madinahHotel.stars
                      : null,
                  distanceLabel: formatItineraryDistanceLabel(
                    opt.madinahHotel?.distanceMeters ?? null,
                    opt.madinahHotel?.isShuttle ?? false,
                    null
                  ),
                  nights: madinahNights,
                  isShuttle: Boolean(opt.madinahHotel?.isShuttle),
                }
              : null,
            selectedOptionLabel: cleanTextOrNull(opt.title),
            matchedOption: true,
          }
        }
      }
    }
  }

  // Tier 3: Parse customerPriceNotes hotel snapshot (`[Option OPT-XXXX: Makkah & Madinah]` or `[Label (Makkah / Madinah)]`)
  const parsedNotes = parseHotelsFromCustomerPriceNotes(customerPriceNotes)
  if (parsedNotes?.makkahHotelName) {
    return {
      makkahHotel: {
        city: "makkah",
        hotelName: parsedNotes.makkahHotelName,
        starRating: null,
        distanceLabel: null,
        nights: defaultMakkahNights,
        isShuttle: false,
      },
      madinahHotel: parsedNotes.madinahHotelName
        ? {
            city: "madinah",
            hotelName: parsedNotes.madinahHotelName,
            starRating: null,
            distanceLabel: null,
            nights: defaultMadinahNights,
            isShuttle: false,
          }
        : null,
      selectedOptionLabel: parsedNotes.optionLabel,
      matchedOption: true,
    }
  }

  // Tier 4: Fallback to package master hotels / immutable name snapshots
  const fallbackMakkahName =
    cleanTextOrNull(groupPackage.makkahHotel?.name) ??
    cleanTextOrNull(groupPackage.makkahHotelNameSnapshot)
  const fallbackMadinahName =
    cleanTextOrNull(groupPackage.madinahHotel?.name) ??
    cleanTextOrNull(groupPackage.madinahHotelNameSnapshot)

  const fallbackMakkah: ResolvedGroupHotelStay | null = fallbackMakkahName
    ? {
        city: "makkah",
        hotelName: fallbackMakkahName,
        starRating:
          groupPackage.makkahHotel?.starRating ??
          groupPackage.makkahStars ??
          null,
        distanceLabel: formatItineraryDistanceLabel(
          groupPackage.makkahHotel?.distanceMeters ??
            groupPackage.makkahDistanceMeters,
          groupPackage.makkahHotel?.accessType === "shuttle" ||
            groupPackage.makkahIsShuttle,
          groupPackage.makkahHotel?.distanceLabel
        ),
        nights: defaultMakkahNights,
        isShuttle: Boolean(
          groupPackage.makkahHotel?.accessType === "shuttle" ||
            groupPackage.makkahIsShuttle
        ),
      }
    : null

  const fallbackMadinah: ResolvedGroupHotelStay | null = fallbackMadinahName
    ? {
        city: "madinah",
        hotelName: fallbackMadinahName,
        starRating:
          groupPackage.madinahHotel?.starRating ??
          groupPackage.madinahStars ??
          null,
        distanceLabel: formatItineraryDistanceLabel(
          groupPackage.madinahHotel?.distanceMeters ??
            groupPackage.madinahDistanceMeters,
          groupPackage.madinahHotel?.accessType === "shuttle" ||
            groupPackage.madinahIsShuttle,
          groupPackage.madinahHotel?.distanceLabel
        ),
        nights: defaultMadinahNights,
        isShuttle: Boolean(
          groupPackage.madinahHotel?.accessType === "shuttle" ||
            groupPackage.madinahIsShuttle
        ),
      }
    : null

  return {
    makkahHotel: fallbackMakkah,
    madinahHotel: fallbackMadinah,
    selectedOptionLabel: null,
    matchedOption: false,
  }
}

function buildResolvedFlightItinerary(
  input: ResolveGroupBookingItineraryInput
): ResolvedGroupFlightItinerary | null {
  const { groupTicket, groupDeparture, groupPackage, departureCity, preferredAirline } =
    input

  if (groupTicket) {
    const airlineName =
      cleanTextOrNull(groupTicket.airlineNameSnapshot) ??
      cleanTextOrNull(groupTicket.airlineName) ??
      cleanTextOrNull(preferredAirline?.name)
    const depCityLabel = departureCity?.cityName
      ? `${departureCity.cityName}${departureCity.airportCode ? ` (${departureCity.airportCode})` : ""}`
      : null

    return {
      kind: "group_ticket",
      airlineLabel: airlineName,
      departureCityLabel: depCityLabel,
      batchCode: cleanTextOrNull(groupTicket.ticketCode),
      ticketCode: cleanTextOrNull(groupTicket.ticketCode),
      pnrCode: cleanTextOrNull(groupTicket.pnrCode),
      sector: cleanTextOrNull(groupTicket.sector),
      departureDate: cleanTextOrNull(groupTicket.outboundDate),
      returnDate: cleanTextOrNull(groupTicket.returnDate),
      outboundFlightNumber: cleanTextOrNull(groupTicket.outboundFlightNumber),
      outboundTime: cleanTextOrNull(groupTicket.outboundTime),
      returnFlightNumber: cleanTextOrNull(groupTicket.returnFlightNumber),
      returnTime: cleanTextOrNull(groupTicket.returnTime),
      flightScheduleSummary: null,
      routingNote: null,
      baggageAllowance: cleanTextOrNull(groupTicket.baggageAllowance),
      mealIncluded:
        typeof groupTicket.mealIncluded === "boolean"
          ? groupTicket.mealIncluded
          : null,
      isRoundTrip:
        typeof groupTicket.isRoundTrip === "boolean"
          ? groupTicket.isRoundTrip
          : null,
    }
  }

  if (groupDeparture || groupPackage) {
    const depCitySource = groupDeparture?.departureCity ?? departureCity ?? null
    const departureCityLabel = depCitySource?.cityName
      ? `${depCitySource.cityName}${depCitySource.airportCode ? ` (${depCitySource.airportCode})` : ""}`
      : null

    const airlineName =
      cleanTextOrNull(preferredAirline?.name) ??
      cleanTextOrNull(groupPackage?.airline?.name)
    const airlineIata =
      cleanTextOrNull(preferredAirline?.iataCode) ??
      cleanTextOrNull(groupPackage?.airline?.iataCode)
    const airlineLabel = airlineName
      ? airlineIata
        ? `${airlineName} (${airlineIata})`
        : airlineName
      : null

    return {
      kind: "group_package",
      airlineLabel,
      departureCityLabel,
      batchCode: cleanTextOrNull(groupDeparture?.batchCode),
      ticketCode: null,
      pnrCode: null,
      sector: null,
      departureDate: cleanTextOrNull(groupDeparture?.departureDate),
      returnDate: cleanTextOrNull(groupDeparture?.returnDate),
      outboundFlightNumber: cleanTextOrNull(groupDeparture?.outboundFlightNumber),
      outboundTime: null,
      returnFlightNumber: cleanTextOrNull(groupDeparture?.returnFlightNumber),
      returnTime: null,
      flightScheduleSummary: cleanTextOrNull(
        groupDeparture?.flightScheduleSummary
      ),
      routingNote: cleanTextOrNull(groupDeparture?.routingNote),
      baggageAllowance: cleanTextOrNull(groupDeparture?.baggageAllowance),
      mealIncluded: null,
      isRoundTrip: null,
    }
  }

  return null
}

/**
 * Pure synchronous resolver turning `group_booking` and `group_ticket` relations +
 * snapshotted metadata into customer-safe Makkah/Madinah stays and flight summaries (`CONST-SEO-03`).
 */
export function resolveGroupBookingItinerary(
  input: ResolveGroupBookingItineraryInput
): ResolvedGroupBookingItinerary {
  const selectedRoomType = normalizeGroupRoomTier(input.selectedRoomType)
  const selectedRoomTierLabel = formatRoomTierLabel(selectedRoomType)
  const selectedOptionCode = cleanTextOrNull(input.selectedHotelOptionCode)

  const hotelsResult = input.groupPackage
    ? buildResolvedHotelsFromPackage(
        input.groupPackage,
        selectedOptionCode,
        input.customerPriceNotes,
        input.vendorSyncPayloads
      )
    : {
        makkahHotel: null,
        madinahHotel: null,
        selectedOptionLabel: null,
        matchedOption: false,
      }

  const stays: ResolvedGroupHotelStay[] = []
  if (hotelsResult.makkahHotel) {
    stays.push(hotelsResult.makkahHotel)
  }
  if (hotelsResult.madinahHotel) {
    stays.push(hotelsResult.madinahHotel)
  }

  const hotelsSummaryText =
    stays.length > 0
      ? stays
          .map(
            (s) =>
              `${s.city === "makkah" ? "Makkah" : "Madinah"}: ${s.hotelName}${
                s.nights > 0 ? ` (${s.nights}N)` : ""
              }`
          )
          .join(" · ")
      : null

  return {
    selectedOptionCode,
    selectedOptionLabel: hotelsResult.selectedOptionLabel,
    selectedRoomType,
    selectedRoomTierLabel,
    makkahHotel: hotelsResult.makkahHotel,
    madinahHotel: hotelsResult.madinahHotel,
    hotelsSummaryText,
    stays,
    flight: buildResolvedFlightItinerary(input),
  }
}

/**
 * Async companion that queries published `vendor_sync_items` ONLY when `groupPackage.id`
 * and `selectedHotelOptionCode` exist and no match was found in `multiHotelOptions`.
 */
export async function resolveGroupBookingItineraryWithSync(
  input: ResolveGroupBookingItineraryInput
): Promise<ResolvedGroupBookingItinerary> {
  const initial = resolveGroupBookingItinerary(input)
  const packageId = cleanTextOrNull(input.groupPackage?.id)
  const optionCode = cleanTextOrNull(input.selectedHotelOptionCode)

  // Check if Tier 1 matched in multiHotelOptions or sync payloads were already passed
  const hasPreloadedSync =
    Array.isArray(input.vendorSyncPayloads) &&
    input.vendorSyncPayloads.length > 0
  const hasTier1Match =
    Boolean(packageId && optionCode) &&
    Boolean(
      input.groupPackage?.multiHotelOptions?.some((opt, idx) => {
        const lower = optionCode!.toLowerCase()
        return (
          opt.pkgCode.trim().toLowerCase() === lower ||
          opt.label.trim().toLowerCase() === lower ||
          buildMatrixOptionCode(packageId!, opt.pkgCode.trim()).toLowerCase() ===
            lower ||
          buildMatrixOptionCode(packageId!, `multi-${idx}`).toLowerCase() ===
            lower
        )
      })
    )

  if (!packageId || !optionCode || hasPreloadedSync || hasTier1Match) {
    return initial
  }

  try {
    const [{ db }, schema] = await Promise.all([
      import("@/db"),
      import("@/db/schema"),
    ])
    const syncRows = await db
      .select({ payloadJson: schema.vendorSyncItems.payloadJson })
      .from(schema.vendorSyncItems)
      .where(
        and(
          eq(schema.vendorSyncItems.publishedPackageId, packageId),
          eq(schema.vendorSyncItems.itemKind, "umrah_package"),
          eq(schema.vendorSyncItems.status, "published")
        )
      )

    if (syncRows.length === 0) {
      return initial
    }

    return resolveGroupBookingItinerary({
      ...input,
      vendorSyncPayloads: syncRows.map((row) => row.payloadJson),
    })
  } catch {
    return initial
  }
}
