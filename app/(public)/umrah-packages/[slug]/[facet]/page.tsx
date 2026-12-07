import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { UmrahFacetSpokeView } from "@/components/seo/umrah-facet-spoke-view"
import { getCachedCompanyInfo } from "@/lib/seo/public-queries"
import { ALL_PAKISTAN_GATEWAY_CITY_SLUGS } from "@/lib/seo/slugs"
import {
  buildUmrahFacetSeoMetadata,
  getRollingMonthFacets,
  getUmrahFacetPageData,
  UMRAH_DURATION_FACETS,
  UMRAH_TIER_FACETS,
} from "@/lib/seo/umrah-facets"
import { parseUmrahBoardSearchParams } from "@/lib/umrah/flight-matrix-engine"

export const revalidate = 3600
export const dynamicParams = true

function extractFromCitySlug(rawSlug: string | undefined): string | null {
  const normalized = (rawSlug ?? "").trim().toLowerCase()
  if (!normalized.startsWith("from-")) {
    return null
  }
  const citySlug = normalized.slice("from-".length).trim()
  return citySlug.length > 0 ? citySlug : null
}

export function generateStaticParams(): Array<{
  slug: string
  facet: string
}> {
  const staticFacetSlugs = [
    ...UMRAH_DURATION_FACETS.map((d) => d.slug),
    ...UMRAH_TIER_FACETS.map((t) => t.slug),
    ...getRollingMonthFacets(new Date(), 5).map((m) => m.slug),
  ]

  const paramsList: Array<{ slug: string; facet: string }> = []
  for (const city of ALL_PAKISTAN_GATEWAY_CITY_SLUGS) {
    for (const facet of staticFacetSlugs) {
      paramsList.push({ slug: `from-${city}`, facet })
    }
  }
  return paramsList
}

export interface UmrahSlugFacetPageProps {
  params: Promise<{ slug?: string; facet?: string }>
}

export async function generateMetadata({
  params,
}: UmrahSlugFacetPageProps): Promise<Metadata> {
  const resolved = await params
  const citySlug = extractFromCitySlug(resolved?.slug)
  if (!citySlug) {
    notFound()
  }

  const data = await getUmrahFacetPageData(citySlug, resolved?.facet ?? "")
  if (!data) {
    notFound()
  }

  return buildUmrahFacetSeoMetadata(data)
}

export default async function UmrahPackagesSlugFacetPage({
  params,
}: UmrahSlugFacetPageProps) {
  const resolved = await params
  const citySlug = extractFromCitySlug(resolved?.slug)
  if (!citySlug) {
    notFound()
  }

  const parsedFilters = parseUmrahBoardSearchParams({})
  const [data, company] = await Promise.all([
    getUmrahFacetPageData(citySlug, resolved?.facet ?? "", parsedFilters),
    getCachedCompanyInfo(),
  ])

  if (!data) {
    notFound()
  }

  return <UmrahFacetSpokeView data={data} company={company} />
}
