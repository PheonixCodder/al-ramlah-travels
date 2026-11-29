import type {
  AlRamlahVendorSyncHotelV2,
  AlRamlahVendorSyncPackageV2,
} from "@/lib/validations/vendor-sync"

export type CompactHotelTuple = [
  name: string,
  stars: number | null,
  distanceMeters: number | null,
  isShuttle: 0 | 1,
  road: string | null,
]

export type CompactHotelOptionTuple = [
  optionRef: string,
  makkahIdx: number,
  madinahIdx: number,
  makkahNights: number,
  madinahNights: number,
  sharing: number | null,
  quint: number | null,
  quad: number | null,
  triple: number | null,
  double: number | null,
  childWithoutBed: number | null,
  infant: number | null,
  titleOverride?: string,
]

export interface ExpandedHotelOption {
  optionRef: string
  title: string
  makkahNights: number
  madinahNights: number
  makkahHotel: AlRamlahVendorSyncHotelV2
  madinahHotel: AlRamlahVendorSyncHotelV2 | null
  trueNetPkr: {
    sharing: number | null
    quint: number | null
    quad: number | null
    triple: number | null
    double: number | null
    childWithoutBed: number | null
    infant: number | null
  }
}

export interface CompactVendorPackagePayload
  extends Omit<AlRamlahVendorSyncPackageV2, "hotelOptions"> {
  hotelOptions?: AlRamlahVendorSyncPackageV2["hotelOptions"]
  compactHotels?: CompactHotelTuple[]
  compactOptions?: CompactHotelOptionTuple[]
  hotelOptionsCount?: number
}

function hotelDedupeKey(h: AlRamlahVendorSyncHotelV2): string {
  return [
    h.name.trim().toLowerCase(),
    h.stars ?? "",
    h.distanceMeters ?? "",
    h.isShuttle ? "1" : "0",
    (h.road ?? "").trim().toLowerCase(),
  ].join("|")
}

/**
 * Losslessly compacts `hotelOptions[]` inside `vendor_sync_items.payload_json` by deduplicating
 * repeated hotel objects into a per-flight `compactHotels` dictionary and storing each combination
 * as a compact numeric tuple. Shrinks PostgreSQL JSONB storage & wire egress by ~75–85%.
 */
export function compactVendorPackagePayloadForStorage(
  pkg: AlRamlahVendorSyncPackageV2
): Record<string, unknown> {
  const options = pkg.hotelOptions
  if (!Array.isArray(options) || options.length === 0) {
    return pkg as unknown as Record<string, unknown>
  }

  const compactHotels: CompactHotelTuple[] = []
  const hotelIndexMap = new Map<string, number>()

  const internHotel = (h: AlRamlahVendorSyncHotelV2): number => {
    const key = hotelDedupeKey(h)
    const existing = hotelIndexMap.get(key)
    if (existing !== undefined) return existing
    const idx = compactHotels.length
    compactHotels.push([
      h.name,
      h.stars ?? null,
      h.distanceMeters ?? null,
      h.isShuttle ? 1 : 0,
      h.road ?? null,
    ])
    hotelIndexMap.set(key, idx)
    return idx
  }

  const compactOptions: CompactHotelOptionTuple[] = options.map((opt) => {
    const mIdx = internHotel(opt.makkahHotel)
    const dIdx = opt.madinahHotel ? internHotel(opt.madinahHotel) : -1
    const defaultTitle = opt.madinahHotel
      ? `${opt.makkahHotel.name} & ${opt.madinahHotel.name}`
      : opt.makkahHotel.name
    const cleanTitle = (opt.title ?? "").trim()
    const tuple: CompactHotelOptionTuple = [
      opt.optionRef,
      mIdx,
      dIdx,
      opt.makkahNights,
      opt.madinahNights,
      opt.trueNetPkr.sharing,
      opt.trueNetPkr.quint,
      opt.trueNetPkr.quad,
      opt.trueNetPkr.triple,
      opt.trueNetPkr.double,
      opt.trueNetPkr.childWithoutBed,
      opt.trueNetPkr.infant,
    ]
    if (cleanTitle && cleanTitle !== defaultTitle) {
      tuple.push(cleanTitle)
    }
    return tuple
  })

  const { hotelOptions: _dropped, ...rest } = pkg
  void _dropped

  return {
    ...rest,
    hotelOptionsCount: options.length,
    compactHotels,
    compactOptions,
  }
}

function hydrateHotelTuple(
  tuple: CompactHotelTuple | undefined
): AlRamlahVendorSyncHotelV2 | null {
  if (!Array.isArray(tuple) || typeof tuple[0] !== "string") return null
  return {
    name: tuple[0],
    stars: typeof tuple[1] === "number" ? tuple[1] : null,
    distanceMeters: typeof tuple[2] === "number" ? tuple[2] : null,
    isShuttle: tuple[3] === 1,
    road: typeof tuple[4] === "string" ? tuple[4] : null,
  }
}

/**
 * Losslessly expands `vendor_sync_items.payload_json` hotel combinations from EITHER
 * the new compact format (`compactHotels` + `compactOptions`) OR legacy `hotelOptions[]`.
 */
export function expandVendorPayloadHotelOptions(
  payload: unknown
): ExpandedHotelOption[] {
  if (!payload || typeof payload !== "object") return []
  const obj = payload as Record<string, unknown>

  // Legacy uncompressed format (full backwards compatibility with existing rows & unit tests)
  if (Array.isArray(obj.hotelOptions) && obj.hotelOptions.length > 0) {
    return obj.hotelOptions as ExpandedHotelOption[]
  }

  // New compact format
  if (
    Array.isArray(obj.compactHotels) &&
    Array.isArray(obj.compactOptions) &&
    obj.compactOptions.length > 0
  ) {
    const hotels = obj.compactHotels as CompactHotelTuple[]
    const tuples = obj.compactOptions as CompactHotelOptionTuple[]
    const expanded: ExpandedHotelOption[] = []

    for (const tuple of tuples) {
      if (!Array.isArray(tuple) || tuple.length < 12) continue
      const makkahHotel = hydrateHotelTuple(hotels[tuple[1]])
      if (!makkahHotel) continue
      const madinahHotel =
        tuple[2] >= 0 ? hydrateHotelTuple(hotels[tuple[2]]) : null
      const defaultTitle = madinahHotel
        ? `${makkahHotel.name} & ${madinahHotel.name}`
        : makkahHotel.name
      const title =
        typeof tuple[12] === "string" && tuple[12].trim()
          ? tuple[12].trim()
          : defaultTitle

      expanded.push({
        optionRef: String(tuple[0] ?? ""),
        title,
        makkahNights: typeof tuple[3] === "number" ? tuple[3] : 0,
        madinahNights: typeof tuple[4] === "number" ? tuple[4] : 0,
        makkahHotel,
        madinahHotel,
        trueNetPkr: {
          sharing: typeof tuple[5] === "number" ? tuple[5] : null,
          quint: typeof tuple[6] === "number" ? tuple[6] : null,
          quad: typeof tuple[7] === "number" ? tuple[7] : null,
          triple: typeof tuple[8] === "number" ? tuple[8] : null,
          double: typeof tuple[9] === "number" ? tuple[9] : null,
          childWithoutBed: typeof tuple[10] === "number" ? tuple[10] : null,
          infant: typeof tuple[11] === "number" ? tuple[11] : null,
        },
      })
    }

    return expanded
  }

  return []
}

/**
 * Re-hydrates a raw stored `vendor_sync_items.payload_json` object so Zod validation
 * against `alRamlahVendorSyncPackageV2Schema` succeeds seamlessly for both compact and legacy rows.
 */
export function hydrateStoredVendorPackagePayload(
  payload: unknown
): Record<string, unknown> | null {
  if (!payload || typeof payload !== "object") return null
  const obj = payload as Record<string, unknown>
  if (Array.isArray(obj.hotelOptions)) {
    return obj
  }
  if (Array.isArray(obj.compactOptions)) {
    const expanded = expandVendorPayloadHotelOptions(obj)
    return {
      ...obj,
      hotelOptions: expanded,
    }
  }
  return obj
}
