import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { UmrahCityGatewayView } from "@/components/seo/umrah-city-gateway-view"
import { buildUmrahCitySpokeMetadata } from "@/components/seo/umrah-pricing-helpers"
import { getUmrahGatewayCorridorPageData } from "@/lib/seo/corridor-queries"
import { buildPublicMetadata } from "@/lib/seo/metadata"
import { getCachedCompanyInfo } from "@/lib/seo/public-queries"
import {
  ALL_PAKISTAN_GATEWAY_CITY_SLUGS,
  resolveAnyPakistanGatewayCity,
  type PakistanGatewayCityInfo,
  type PakistanGatewayCitySlug,
} from "@/lib/seo/slugs"
import {
  parseUmrahBoardSearchParams,
  queryPublicUmrahFlightBoard,
  type UmrahBoardFilterInput,
} from "@/lib/umrah/flight-matrix-engine"

export const revalidate = 3600
export const dynamicParams = false

export function generateStaticParams(): Array<{
  city: PakistanGatewayCitySlug
}> {
  return ALL_PAKISTAN_GATEWAY_CITY_SLUGS.map((city) => ({ city }))
}

export interface UmrahFromCityPageProps {
  params: Promise<{ city?: string }>
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}

function buildGatewayMetadata(gateway: PakistanGatewayCityInfo): Metadata {
  if (
    gateway.slug === "lahore" ||
    gateway.slug === "karachi" ||
    gateway.slug === "islamabad"
  ) {
    return buildUmrahCitySpokeMetadata(gateway.slug)
  }

  const shortBrandTitle = `Umrah Packages from ${gateway.cityName} (${gateway.airportCode}) 2027 | Al Ramlah`
  const fullBrandTitle = `Umrah Packages from ${gateway.cityName} (${gateway.airportCode}) 2027 | Al Ramlah Travels`
  const title =
    fullBrandTitle.length <= 60 ? fullBrandTitle : shortBrandTitle

  return buildPublicMetadata({
    path: `/umrah-packages/from-${gateway.slug}`,
    title,
    description: `Compare fixed-departure Umrah packages from ${gateway.airportName} (${gateway.airportCode}) to Jeddah & Madinah with verified Haramain hotels and PKR rates.`,
  })
}

export async function generateMetadata({
  params,
}: UmrahFromCityPageProps): Promise<Metadata> {
  const resolved = await params
  const gateway = resolveAnyPakistanGatewayCity(resolved?.city)
  if (!gateway) {
    return buildPublicMetadata({
      path: "/umrah-packages",
      title: "Departure Gateway Not Found | Al Ramlah Travels",
      description:
        "The requested Umrah departure city page is unavailable. Explore verified group departures from Lahore, Karachi, Islamabad, Multan & Sialkot.",
      noIndex: true,
    })
  }
  return buildGatewayMetadata(gateway)
}

export default async function UmrahPackagesFromCityPage({
  params,
  searchParams,
}: UmrahFromCityPageProps) {
  const resolved = await params
  const gateway = resolveAnyPakistanGatewayCity(resolved?.city)
  if (!gateway) {
    notFound()
  }

  const rawSearchParams = searchParams ? await searchParams : {}
  const parsedFilters = parseUmrahBoardSearchParams(rawSearchParams)
  const lockedFilters: UmrahBoardFilterInput = {
    ...parsedFilters,
    departureCities: [gateway.airportCode],
  }

  const [corridorData, boardData, company] = await Promise.all([
    getUmrahGatewayCorridorPageData(gateway.slug),
    queryPublicUmrahFlightBoard(lockedFilters),
    getCachedCompanyInfo(),
  ])

  if (!corridorData) {
    notFound()
  }

  return (
    <UmrahCityGatewayView
      corridorData={corridorData}
      boardData={boardData}
      activeFilters={lockedFilters}
      company={company}
    />
  )
}
