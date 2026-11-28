import * as React from "react"
import { asc } from "drizzle-orm"
import { db } from "@/db"
import * as schema from "@/db/schema"
import { requireAdmin } from "@/lib/auth-guard"
import { getTodayPktIso } from "@/lib/seo/public-queries"
import { StudioHubClient } from "@/components/admin/hubs/studio-hub-client"
import type { PackageWithRelations } from "@/components/admin/catalog/groups-client"
import type { GroupTicketRecord } from "@/components/admin/studio/group-tickets-workbench-client"
import type { VendorSyncItemRecord } from "@/components/admin/studio/vendor-sync-inbox-client"

export const metadata = {
  title: "Umrah Packages, Tickets & Sync | Al Ramlah Travels Admin",
  description:
    "Manage Umrah group & land-only packages, standalone group airline tickets, and multi-vendor MCP sync feeds.",
}

interface AdminStudioPageProps {
  searchParams: Promise<{
    tab?: string
  }>
}

export default async function AdminStudioPage({
  searchParams,
}: AdminStudioPageProps) {
  const session = await requireAdmin()
  const isSuperAdmin = session.user.role === "super_admin"

  const resolvedParams = await searchParams
  const initialTab = resolvedParams?.tab || "packages"
  const todayPktIso = getTodayPktIso()

  const [
    groupPackagesData,
    groupTicketsData,
    vendorSyncItemsData,
    allAirlines,
    allHotels,
    allCities,
  ] = await Promise.all([
    db.query.groupPackages.findMany({
      orderBy: (table, { asc: ascCol }) => [
        ascCol(table.sortOrder),
        ascCol(table.createdAt),
      ],
      limit: 120,
      with: {
        airline: {
          columns: {
            id: true,
            name: true,
            iataCode: true,
          },
        },
        supplier: {
          columns: {
            id: true,
            name: true,
            codePrefix: true,
            vendorAdapter: true,
          },
        },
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
      limit: 150,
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
        supplier: {
          columns: {
            id: true,
            name: true,
            codePrefix: true,
            vendorAdapter: true,
          },
        },
      },
    }),
    isSuperAdmin
      ? db.query.vendorSyncItems.findMany({
          orderBy: (table, { desc: descCol }) => [descCol(table.lastSyncedAt)],
          limit: 300,
          with: {
            supplier: {
              columns: {
                id: true,
                name: true,
                slug: true,
                codePrefix: true,
                vendorAdapter: true,
                umrahMarkupMode: true,
                umrahMarkupValue: true,
                ticketMarkupMode: true,
                ticketMarkupValue: true,
              },
            },
          },
        })
      : Promise.resolve([]),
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

  // T-061 Wholesale Redaction: strip supplier wholesale net costs & markup values for non-super_admin
  const safePackages: PackageWithRelations[] = groupPackagesData.map((pkg) => {
    if (isSuperAdmin) {
      return pkg as unknown as PackageWithRelations
    }
    return {
      ...pkg,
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
      multiHotelOptions: (pkg.multiHotelOptions ?? []).map((opt) => ({
        ...opt,
        netSharingPkr: null,
        netQuintPkr: null,
        netQuadPkr: null,
        netTriplePkr: null,
        netDoublePkr: null,
      })),
    } as unknown as PackageWithRelations
  })

  const safeTickets: GroupTicketRecord[] = groupTicketsData.map((ticket) => {
    if (isSuperAdmin) {
      return ticket as unknown as GroupTicketRecord
    }
    return {
      ...ticket,
      supplierId: null,
      vendorExternalRef: null,
      netAdultPkr: null,
      netChildPkr: null,
      netInfantPkr: null,
      markupMode: null,
      markupValue: null,
    } as unknown as GroupTicketRecord
  })

  return (
    <StudioHubClient
      initialTab={initialTab}
      todayPktIso={todayPktIso}
      isSuperAdmin={isSuperAdmin}
      groupPackages={safePackages}
      groupTickets={safeTickets}
      vendorSyncItems={vendorSyncItemsData as unknown as VendorSyncItemRecord[]}
      airlines={allAirlines}
      hotels={allHotels}
      departureCities={allCities}
    />
  )
}
