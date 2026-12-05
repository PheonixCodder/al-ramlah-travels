import * as React from "react"
import { asc, eq, sql } from "drizzle-orm"
import { db } from "@/db"
import * as schema from "@/db/schema"
import { requireAdminPageSession } from "@/lib/auth-guard"
import { getTodayPktIso } from "@/lib/seo/public-queries"
import { StudioHubClient } from "@/components/admin/hubs/studio-hub-client"
import type { GroupTicketRecord } from "@/components/admin/studio/group-tickets-workbench-client"
import type { StudioPackageRecord } from "@/components/admin/studio/package-workbench-client"
import type { SupplierStudioSummary } from "@/components/admin/studio/vendor-sync-inbox-client"

export const metadata = {
  title: "Inventory & Pricing Studio | Al Ramlah Travels Admin",
  description:
    "Manage auto-published Umrah flights, hotel combination matrices, group air tickets, and supplier markup rules.",
}

interface AdminStudioPageProps {
  searchParams: Promise<{
    tab?: string
  }>
}

function extractSqlRows<T extends Record<string, unknown>>(
  result: unknown
): T[] {
  if (
    result &&
    typeof result === "object" &&
    "rows" in result &&
    Array.isArray((result as { rows?: unknown }).rows)
  ) {
    return (result as { rows: T[] }).rows
  }
  if (Array.isArray(result)) {
    return result as T[]
  }
  return []
}

function toInt(val: unknown): number {
  if (typeof val === "number") return Number.isFinite(val) ? Math.trunc(val) : 0
  if (typeof val === "bigint") return Number(val)
  if (typeof val === "string") {
    const parsed = Number.parseInt(val, 10)
    return Number.isFinite(parsed) ? parsed : 0
  }
  return 0
}

function toIsoOrNull(val: unknown): string | null {
  if (!val) return null
  const date = val instanceof Date ? val : new Date(String(val))
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export default async function AdminStudioPage({
  searchParams,
}: AdminStudioPageProps) {
  const session = await requireAdminPageSession()
  if (session.user.mustChangePassword) {
    return null
  }
  const isSuperAdmin = session.user.role === "super_admin"

  const resolvedParams = await searchParams
  const initialTab = resolvedParams?.tab || "packages"
  const todayPktIso = getTodayPktIso()

  const [
    groupPackagesData,
    groupTicketsData,
    packageOptionCountsRaw,
    suppliersRaw,
    supplierPkgAggRaw,
    supplierTktAggRaw,
    supplierSyncAggRaw,
    allAirlines,
    allHotels,
    allCities,
  ] = await Promise.all([
    db.query.groupPackages.findMany({
      orderBy: (table, { asc: ascCol }) => [
        ascCol(table.sortOrder),
        ascCol(table.createdAt),
      ],
      limit: 1500,
      columns: {
        multiHotelOptions: false,
      },
      extras: {
        slimMultiHotelOptions: sql<
          typeof schema.groupPackages.$inferSelect.multiHotelOptions
        >`CASE WHEN ${schema.groupPackages.vendorExternalRef} IS NOT NULL THEN '[]'::jsonb ELSE ${schema.groupPackages.multiHotelOptions} END`.as(
          "slim_multi_hotel_options"
        ),
        multiOptionsDbCount:
          sql<number>`CASE WHEN jsonb_typeof(${schema.groupPackages.multiHotelOptions}) = 'array' THEN jsonb_array_length(${schema.groupPackages.multiHotelOptions})::int ELSE 0 END`.as(
            "multi_options_db_count"
          ),
      },
      with: {
        airline: {
          columns: {
            id: true,
            name: true,
            iataCode: true,
          },
        },
        ...(isSuperAdmin
          ? {
              supplier: {
                columns: {
                  id: true,
                  name: true,
                  codePrefix: true,
                  vendorAdapter: true,
                },
              },
            }
          : {}),
        makkahHotel: {
          columns: {
            id: true,
            name: true,
            city: true,
            starRating: true,
            distanceMeters: true,
            distanceLabel: true,
            accessType: true,
          },
        },
        madinahHotel: {
          columns: {
            id: true,
            name: true,
            city: true,
            starRating: true,
            distanceMeters: true,
            distanceLabel: true,
            accessType: true,
          },
        },
        departures: {
          orderBy: (dep, { asc: ascCol }) => [ascCol(dep.departureDate)],
          with: {
            departureCity: {
              columns: {
                id: true,
                cityName: true,
                airportCode: true,
              },
            },
          },
        },
      },
    }),
    db.query.groupTickets.findMany({
      orderBy: (table, { asc: ascCol, desc: descCol }) => [
        ascCol(table.sortOrder),
        ascCol(table.outboundDate),
        descCol(table.createdAt),
      ],
      limit: 3000,
      with: {
        airline: {
          columns: {
            id: true,
            name: true,
            iataCode: true,
          },
        },
        departureCity: {
          columns: {
            id: true,
            cityName: true,
            airportCode: true,
          },
        },
        ...(isSuperAdmin
          ? {
              supplier: {
                columns: {
                  id: true,
                  name: true,
                  codePrefix: true,
                  vendorAdapter: true,
                },
              },
            }
          : {}),
      },
    }),
    db.execute(sql`
      SELECT
        published_package_id,
        COALESCE(
          SUM(
            CASE
              WHEN jsonb_typeof(payload_json->'compactOptions') = 'array'
                AND jsonb_array_length(payload_json->'compactOptions') > 0
              THEN jsonb_array_length(payload_json->'compactOptions')
              WHEN jsonb_typeof(payload_json->'hotelOptions') = 'array'
                AND jsonb_array_length(payload_json->'hotelOptions') > 0
              THEN jsonb_array_length(payload_json->'hotelOptions')
              ELSE 1
            END
          ),
          1
        )::int AS options_count
      FROM vendor_sync_items
      WHERE item_kind = 'umrah_package'
        AND published_package_id IS NOT NULL
      GROUP BY published_package_id
    `),
    isSuperAdmin
      ? db
          .select({
            id: schema.suppliers.id,
            name: schema.suppliers.name,
            slug: schema.suppliers.slug,
            codePrefix: schema.suppliers.codePrefix,
            vendorAdapter: schema.suppliers.vendorAdapter,
            umrahMarkupMode: schema.suppliers.umrahMarkupMode,
            umrahMarkupValue: schema.suppliers.umrahMarkupValue,
            ticketMarkupMode: schema.suppliers.ticketMarkupMode,
            ticketMarkupValue: schema.suppliers.ticketMarkupValue,
            upskyCommissionDeductionPkr:
              schema.suppliers.upskyCommissionDeductionPkr,
            autoUpdatePublishedOnSync:
              schema.suppliers.autoUpdatePublishedOnSync,
            updatedAt: schema.suppliers.updatedAt,
          })
          .from(schema.suppliers)
          .where(eq(schema.suppliers.isActive, true))
          .orderBy(asc(schema.suppliers.name))
      : Promise.resolve([]),
    isSuperAdmin
      ? db.execute(sql`
          SELECT
            supplier_id,
            COUNT(*)::int AS total_flights_count,
            COUNT(*) FILTER (WHERE is_active = true)::int AS live_flights_count,
            MAX(last_synced_at) AS last_synced_at
          FROM group_packages
          WHERE supplier_id IS NOT NULL
          GROUP BY supplier_id
        `)
      : Promise.resolve({ rows: [] }),
    isSuperAdmin
      ? db.execute(sql`
          SELECT
            supplier_id,
            COUNT(*)::int AS total_tickets_count,
            COUNT(*) FILTER (WHERE is_active = true)::int AS live_tickets_count,
            MAX(last_synced_at) AS last_synced_at
          FROM group_tickets
          WHERE supplier_id IS NOT NULL
          GROUP BY supplier_id
        `)
      : Promise.resolve({ rows: [] }),
    isSuperAdmin
      ? db.execute(sql`
          SELECT
            supplier_id,
            COALESCE(
              SUM(
                CASE
                  WHEN item_kind = 'umrah_package'
                    AND jsonb_typeof(payload_json->'compactOptions') = 'array'
                    AND jsonb_array_length(payload_json->'compactOptions') > 0
                  THEN jsonb_array_length(payload_json->'compactOptions')
                  WHEN item_kind = 'umrah_package'
                    AND jsonb_typeof(payload_json->'hotelOptions') = 'array'
                    AND jsonb_array_length(payload_json->'hotelOptions') > 0
                  THEN jsonb_array_length(payload_json->'hotelOptions')
                  WHEN item_kind = 'umrah_package'
                  THEN 1
                  ELSE 0
                END
              ),
              0
            )::int AS total_combinations_count,
            MAX(last_synced_at) AS last_synced_at
          FROM vendor_sync_items
          GROUP BY supplier_id
        `)
      : Promise.resolve({ rows: [] }),
    db
      .select({
        id: schema.airlines.id,
        name: schema.airlines.name,
        iataCode: schema.airlines.iataCode,
      })
      .from(schema.airlines)
      .orderBy(asc(schema.airlines.name)),
    db
      .select({
        id: schema.hotels.id,
        name: schema.hotels.name,
        city: schema.hotels.city,
        starRating: schema.hotels.starRating,
        distanceMeters: schema.hotels.distanceMeters,
        distanceLabel: schema.hotels.distanceLabel,
        accessType: schema.hotels.accessType,
      })
      .from(schema.hotels)
      .orderBy(asc(schema.hotels.sortOrder), asc(schema.hotels.name)),
    db
      .select({
        id: schema.departureCities.id,
        cityName: schema.departureCities.cityName,
        airportCode: schema.departureCities.airportCode,
      })
      .from(schema.departureCities)
      .orderBy(asc(schema.departureCities.cityName)),
  ])

  const optionCountByPackageId = new Map<string, number>()
  for (const row of extractSqlRows<{
    published_package_id: string
    options_count: unknown
  }>(packageOptionCountsRaw)) {
    if (row.published_package_id) {
      optionCountByPackageId.set(
        row.published_package_id,
        Math.max(1, toInt(row.options_count))
      )
    }
  }

  type StudioHydratedPackageRecord = StudioPackageRecord & {
    multiOptionsDbCount: number
    isCuratedInStudio: boolean
    hasCustomMarkup: boolean
  }

  // T-061 Wholesale Redaction: strip supplier metadata, net costs & markup values for non-super_admin
  const safePackages: StudioHydratedPackageRecord[] = groupPackagesData.map(
    (row) => {
      const { slimMultiHotelOptions, multiOptionsDbCount, ...pkg } = row
      const safeSlimOptions = Array.isArray(slimMultiHotelOptions)
        ? slimMultiHotelOptions
        : []
      const safeMultiOptionsDbCount = toInt(multiOptionsDbCount)
      const dbOptionsCount =
        safeMultiOptionsDbCount > 0 ? 1 + safeMultiOptionsDbCount : 1
      const syncOptionsCount = optionCountByPackageId.get(pkg.id) ?? 1
      const optionsCount = Math.max(syncOptionsCount, dbOptionsCount)

      if (isSuperAdmin) {
        return {
          ...pkg,
          multiHotelOptions: safeSlimOptions,
          optionsCount,
          multiOptionsDbCount: safeMultiOptionsDbCount,
          isCuratedInStudio: Boolean(pkg.isCuratedInStudio),
          hasCustomMarkup: Boolean(pkg.hasCustomMarkup),
        } as unknown as StudioHydratedPackageRecord
      }

      return {
        ...pkg,
        supplier: null,
        supplierId: null,
        vendorExternalRef: null,
        netSharingPkr: null,
        netQuintPkr: null,
        netQuadPkr: null,
        netTriplePkr: null,
        netDoublePkr: null,
        netChildWithoutBedPkr: null,
        netInfantPkr: null,
        markupMode: null,
        markupValue: null,
        hasCustomMarkup: false,
        lastSyncedAt: null,
        departures: (pkg.departures ?? []).map((dep) => ({
          ...dep,
          vendorExternalRef: null,
          lastSyncedAt: null,
        })),
        multiHotelOptions: safeSlimOptions.map((opt) => ({
          ...opt,
          vendorExternalRef: undefined,
          netSharingPkr: null,
          netQuintPkr: null,
          netQuadPkr: null,
          netTriplePkr: null,
          netDoublePkr: null,
        })),
        optionsCount,
        multiOptionsDbCount: safeMultiOptionsDbCount,
        isCuratedInStudio: Boolean(pkg.isCuratedInStudio),
      } as unknown as StudioHydratedPackageRecord
    }
  )

  const totalHotelCombinations = safePackages.reduce(
    (sum, pkg) => sum + (pkg.optionsCount ?? 1),
    0
  )

  const safeTickets: GroupTicketRecord[] = groupTicketsData.map((ticket) => {
    if (isSuperAdmin) {
      return ticket as unknown as GroupTicketRecord
    }
    return {
      ...ticket,
      supplier: null,
      supplierId: null,
      vendorExternalRef: null,
      upstreamSource: null,
      netAdultPkr: null,
      netChildPkr: null,
      netInfantPkr: null,
      markupMode: null,
      markupValue: null,
      hasCustomMarkup: false,
      lastSyncedAt: null,
    } as unknown as GroupTicketRecord
  })

  let safeSuppliers: SupplierStudioSummary[] = []
  if (isSuperAdmin) {
    const pkgAggBySupplier = new Map<
      string,
      { total: number; live: number; lastSyncedAt: string | null }
    >()
    for (const row of extractSqlRows<{
      supplier_id: string
      total_flights_count: unknown
      live_flights_count: unknown
      last_synced_at: unknown
    }>(supplierPkgAggRaw)) {
      pkgAggBySupplier.set(row.supplier_id, {
        total: toInt(row.total_flights_count),
        live: toInt(row.live_flights_count),
        lastSyncedAt: toIsoOrNull(row.last_synced_at),
      })
    }

    const tktAggBySupplier = new Map<
      string,
      { total: number; live: number; lastSyncedAt: string | null }
    >()
    for (const row of extractSqlRows<{
      supplier_id: string
      total_tickets_count: unknown
      live_tickets_count: unknown
      last_synced_at: unknown
    }>(supplierTktAggRaw)) {
      tktAggBySupplier.set(row.supplier_id, {
        total: toInt(row.total_tickets_count),
        live: toInt(row.live_tickets_count),
        lastSyncedAt: toIsoOrNull(row.last_synced_at),
      })
    }

    const syncAggBySupplier = new Map<
      string,
      { combinations: number; lastSyncedAt: string | null }
    >()
    for (const row of extractSqlRows<{
      supplier_id: string
      total_combinations_count: unknown
      last_synced_at: unknown
    }>(supplierSyncAggRaw)) {
      syncAggBySupplier.set(row.supplier_id, {
        combinations: toInt(row.total_combinations_count),
        lastSyncedAt: toIsoOrNull(row.last_synced_at),
      })
    }

    safeSuppliers = suppliersRaw.map((sup) => {
      const pkgAgg = pkgAggBySupplier.get(sup.id)
      const tktAgg = tktAggBySupplier.get(sup.id)
      const syncAgg = syncAggBySupplier.get(sup.id)

      const timestamps = [
        pkgAgg?.lastSyncedAt,
        tktAgg?.lastSyncedAt,
        syncAgg?.lastSyncedAt,
      ].filter((ts): ts is string => Boolean(ts))
      const latestSyncIso =
        timestamps.length > 0
          ? timestamps.sort((a, b) => (a > b ? -1 : 1))[0]!
          : null

      return {
        id: sup.id,
        name: sup.name,
        slug: sup.slug,
        codePrefix: sup.codePrefix,
        vendorAdapter: sup.vendorAdapter,
        umrahMarkupMode: sup.umrahMarkupMode,
        umrahMarkupValue: sup.umrahMarkupValue,
        ticketMarkupMode: sup.ticketMarkupMode,
        ticketMarkupValue: sup.ticketMarkupValue,
        upskyCommissionDeductionPkr: sup.upskyCommissionDeductionPkr,
        autoUpdatePublishedOnSync: sup.autoUpdatePublishedOnSync,
        liveFlightsCount: pkgAgg?.live ?? 0,
        totalFlightsCount: pkgAgg?.total ?? 0,
        liveTicketsCount: tktAgg?.live ?? 0,
        totalTicketsCount: tktAgg?.total ?? 0,
        totalCombinationsCount: syncAgg?.combinations ?? 0,
        lastSyncedAt: latestSyncIso,
        updatedAt: sup.updatedAt.toISOString(),
      }
    })
  }

  return (
    <StudioHubClient
      initialTab={initialTab}
      todayPktIso={todayPktIso}
      isSuperAdmin={isSuperAdmin}
      groupPackages={safePackages}
      groupTickets={safeTickets}
      suppliers={safeSuppliers}
      totalHotelCombinations={totalHotelCombinations}
      airlines={allAirlines}
      hotels={allHotels}
      departureCities={allCities}
    />
  )
}
