import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { UmrahFacetSpokeView } from "@/components/seo/umrah-facet-spoke-view"
import { getCachedCompanyInfo } from "@/lib/seo/public-queries"
import type { UmrahGatewayCitySlug } from "@/lib/seo/slugs"
import {
  buildUmrahFacetSeoMetadata,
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

const TIER_1_GATEWAY_SLUGS: readonly UmrahGatewayCitySlug[] = [
  "lahore",
  "karachi",
  "islamabad",
]

export function generateStaticParams(): Array<{
  slug: string
  facet: string
}> {
  const staticFacetSlugs = [
    ...UMRAH_DURATION_FACETS.map((d) => d.slug),
    ...UMRAH_TIER_FACETS.map((t) => t.slug),
  ]

  const paramsList: Array<{ slug: string; facet: string }> = []
  for (const city of TIER_1_GATEWAY_SLUGS) {
    for (const facet of staticFacetSlugs) {
      paramsList.push({ slug: `from-${city}`, facet })
    }
  }
  return paramsList
}

export interface UmrahSlugFacetPageProps {
  params: Promise<{ slug?: string; facet?: string }>
  searchParams?: Promise<Record<string, string | string[] | undefined>>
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
  searchParams,
}: UmrahSlugFacetPageProps) {
  const resolved = await params
  const citySlug = extractFromCitySlug(resolved?.slug)
  if (!citySlug) {
    notFound()
  }

  const rawSearchParams = searchParams ? await searchParams : {}
  const parsedFilters = parseUmrahBoardSearchParams(rawSearchParams)
  const [data, company] = await Promise.all([
    getUmrahFacetPageData(citySlug, resolved?.facet ?? "", parsedFilters),
    getCachedCompanyInfo(),
  ])

  if (!data) {
    notFound()
  }

  return <UmrahFacetSpokeView data={data} company={company} />
}
