import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import {
  queryPublicFlightHotelOptions,
  type UmrahDistanceBand,
  type UmrahRoomTypeFilter,
} from "@/lib/umrah/flight-matrix-engine"

const VALID_BANDS = new Set<UmrahDistanceBand>([
  "up_to_300m",
  "300_to_600m",
  "600m_to_1km",
  "1_to_2km",
  "over_2km",
  "shuttle",
  "unknown",
])

const queryParamsSchema = z.object({
  departureId: z.string().uuid().optional(),
  roomType: z
    .enum(["any", "sharing", "quad", "triple", "double", "quint"])
    .default("any"),
  hotelSearch: z.string().trim().max(160).optional(),
  maxPricePkr: z.coerce.number().int().min(1).max(50_000_000).optional(),
  sort: z
    .enum(["price_asc", "makkah_distance_asc", "stars_desc"])
    .default("price_asc"),
  offset: z.coerce.number().int().min(0).max(5000).default(0),
  limit: z.coerce.number().int().min(1).max(600).default(50),
})

function collectArrayParams(
  searchParams: URLSearchParams,
  keys: readonly string[]
): string[] {
  const out: string[] = []
  for (const key of keys) {
    for (const val of searchParams.getAll(key)) {
      for (const part of val.split(",")) {
        const trimmed = part.trim()
        if (trimmed) out.push(trimmed)
      }
    }
  }
  return Array.from(new Set(out))
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params
  const cleanSlug = (slug ?? "").trim()
  if (!cleanSlug || cleanSlug.length > 160) {
    return NextResponse.json(
      { success: false, error: "Invalid flight package identifier." },
      { status: 400 }
    )
  }

  const sp = new URL(request.url).searchParams
  const parsedBase = queryParamsSchema.safeParse({
    departureId: sp.get("departureId") ?? undefined,
    roomType: sp.get("roomType") ?? sp.get("room") ?? undefined,
    hotelSearch: sp.get("hotelSearch") ?? sp.get("q") ?? undefined,
    maxPricePkr: sp.get("maxPricePkr") ?? sp.get("maxPrice") ?? undefined,
    sort: sp.get("sort") ?? undefined,
    offset: sp.get("offset") ?? undefined,
    limit: sp.get("limit") ?? undefined,
  })

  if (!parsedBase.success) {
    return NextResponse.json(
      {
        success: false,
        error:
          parsedBase.error.issues[0]?.message ?? "Invalid query parameters.",
      },
      { status: 400 }
    )
  }

  const makkahDistanceBands = collectArrayParams(sp, [
    "makkahDistanceBands",
    "makkahBand",
  ]).filter((b): b is UmrahDistanceBand =>
    VALID_BANDS.has(b as UmrahDistanceBand)
  )
  const madinahDistanceBands = collectArrayParams(sp, [
    "madinahDistanceBands",
    "madinahBand",
  ]).filter((b): b is UmrahDistanceBand =>
    VALID_BANDS.has(b as UmrahDistanceBand)
  )

  const result = await queryPublicFlightHotelOptions(cleanSlug, {
    departureId: parsedBase.data.departureId,
    roomType: parsedBase.data.roomType as UmrahRoomTypeFilter,
    hotelSearch: parsedBase.data.hotelSearch,
    maxPricePkr: parsedBase.data.maxPricePkr,
    makkahDistanceBands,
    makkahRoads: collectArrayParams(sp, ["makkahRoads", "makkahRoad"]),
    makkahHotels: collectArrayParams(sp, ["makkahHotels", "makkahHotel"]),
    madinahDistanceBands,
    madinahRoads: collectArrayParams(sp, ["madinahRoads", "madinahRoad"]),
    madinahHotels: collectArrayParams(sp, ["madinahHotels", "madinahHotel"]),
    sort: parsedBase.data.sort,
    offset: parsedBase.data.offset,
    limit: parsedBase.data.limit,
  })

  if (!result) {
    return NextResponse.json(
      { success: false, error: "Flight package not found." },
      { status: 404 }
    )
  }

  return NextResponse.json(
    {
      success: true,
      flight: result.flight,
      totalMatching: result.totalMatching,
      options: result.options,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    }
  )
}
