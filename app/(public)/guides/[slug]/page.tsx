import * as React from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import {
  GuideArticleView,
  type GuideRateSnapshot,
} from "@/components/seo/guide-article-view"
import { DEFAULT_COMPANY_INFO } from "@/lib/company-info"
import {
  getGuideBySlug,
  getSiblingGuides,
  UMRAH_AUTHORITY_GUIDES,
} from "@/lib/seo/guides-catalog"
import { buildPublicMetadata, CANONICAL_ORIGIN } from "@/lib/seo/metadata"
import {
  getCachedCompanyInfo,
  getPublicVisaRates,
} from "@/lib/seo/public-queries"
import { queryPublicUmrahFlightBoard } from "@/lib/umrah/flight-matrix-engine"

export const revalidate = 3600
export const dynamicParams = false

export function generateStaticParams(): Array<{ slug: string }> {
  return UMRAH_AUTHORITY_GUIDES.map((guide) => ({ slug: guide.slug }))
}

export interface GuideDetailPageProps {
  params: Promise<{ slug?: string }>
}

export async function generateMetadata({
  params,
}: GuideDetailPageProps): Promise<Metadata> {
  const resolved = await params
  const guide = getGuideBySlug(resolved?.slug ?? "")

  if (!guide) {
    return buildPublicMetadata({
      path: "/guides",
      title: "Umrah Guide Not Found | Al Ramlah Travels",
      description:
        "The requested Umrah planning guide was not found. Browse 15 Askari 10 Lahore desk guides covering visas, flights, hotels, and family travel.",
      noIndex: true,
    })
  }

  return buildPublicMetadata({
    path: `/guides/${guide.slug}`,
    title: guide.seoTitle,
    description: guide.seoDescription,
    ogType: "article",
    ogImage: `${CANONICAL_ORIGIN}/guides/${guide.slug}/opengraph-image`,
  })
}

function minPositivePrice(
  values: ReadonlyArray<number | null | undefined>
): number | null {
  const positive = values.filter(
    (val): val is number =>
      typeof val === "number" && Number.isFinite(val) && val > 0
  )
  return positive.length > 0 ? Math.min(...positive) : null
}

export default async function GuideDetailPage({
  params,
}: GuideDetailPageProps): Promise<React.ReactElement> {
  const resolved = await params
  const guide = getGuideBySlug(resolved?.slug ?? "")

  if (!guide) {
    notFound()
  }

  const [visaRates, lahoreBoard, companyInfo] = await Promise.all([
    getPublicVisaRates().catch(() => []),
    queryPublicUmrahFlightBoard({
      departureCities: ["LHE"],
      pageSize: 50,
    }).catch(() => null),
    getCachedCompanyInfo().catch(() => DEFAULT_COMPANY_INFO),
  ])

  const flights = lahoreBoard?.flights ?? []
  const shortTermRow = visaRates.find(
    (r) => r.tier === "short_term" && r.pricePkr > 0
  )
  const longTermRow = visaRates.find(
    (r) => r.tier === "long_term" && r.pricePkr > 0
  )

  const rateSnapshot: GuideRateSnapshot = {
    shortTermVisaPkr: shortTermRow?.pricePkr ?? null,
    longTermVisaPkr: longTermRow?.pricePkr ?? null,
    lahoreLowestPackagePkr: minPositivePrice(
      flights.map((f) => f.lowestMatchingPkr)
    ),
    lahore15DayLowestPkr: minPositivePrice(
      flights
        .filter((f) => f.durationDays >= 13 && f.durationDays <= 16)
        .map((f) => f.lowestMatchingPkr)
    ),
    lahore21DayLowestPkr: minPositivePrice(
      flights
        .filter((f) => f.durationDays >= 19 && f.durationDays <= 23)
        .map((f) => f.lowestMatchingPkr)
    ),
    lahoreUpcomingFlightsCount: lahoreBoard?.totalFlights ?? 0,
  }

  const siblingGuides = getSiblingGuides(guide.slug, 3)

  return (
    <main className="min-h-screen bg-background">
      <GuideArticleView
        guide={guide}
        rateSnapshot={rateSnapshot}
        companyInfo={companyInfo}
        siblingGuides={siblingGuides}
      />
    </main>
  )
}
