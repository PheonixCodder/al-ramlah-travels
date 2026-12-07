import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { UmrahFacetSpokeView } from "@/components/seo/umrah-facet-spoke-view"
import { getCachedCompanyInfo } from "@/lib/seo/public-queries"
import { ALL_PAKISTAN_GATEWAY_CITY_SLUGS } from "@/lib/seo/slugs"
import {
  buildUmrahFacetSeoMetadata,
  getUmrahFacetPageData,
  UMRAH_DURATION_FACETS,
  UMRAH_TIER_FACETS,
} from "@/lib/seo/umrah-facets"
import { parseUmrahBoardSearchParams } from "@/lib/umrah/flight-matrix-engine"

export const revalidate = 3600

export function generateStaticParams(): Array<{
  city: string
  facet: string
}> {
  const staticFacetSlugs = [
    ...UMRAH_DURATION_FACETS.map((d) => d.slug),
    ...UMRAH_TIER_FACETS.map((t) => t.slug),
  ]

  const paramsList: Array<{ city: string; facet: string }> = []
  for (const city of ALL_PAKISTAN_GATEWAY_CITY_SLUGS) {
    for (const facet of staticFacetSlugs) {
      paramsList.push({ city, facet })
    }
  }
  return paramsList
}

export interface UmrahFromCityFacetPageProps {
  params: Promise<{ city?: string; facet?: string }>
}

export async function generateMetadata({
  params,
}: UmrahFromCityFacetPageProps): Promise<Metadata> {
  const resolved = await params
  const data = await getUmrahFacetPageData(
    resolved?.city ?? "",
    resolved?.facet ?? ""
  )

  if (!data) {
    notFound()
  }

  return buildUmrahFacetSeoMetadata(data)
}

export default async function UmrahPackagesFromCityFacetPage({
  params,
}: UmrahFromCityFacetPageProps) {
  const resolved = await params
  const parsedFilters = parseUmrahBoardSearchParams({})

  const [data, company] = await Promise.all([
    getUmrahFacetPageData(
      resolved?.city ?? "",
      resolved?.facet ?? "",
      parsedFilters
    ),
    getCachedCompanyInfo(),
  ])

  if (!data) {
    notFound()
  }

  return <UmrahFacetSpokeView data={data} company={company} />
}
