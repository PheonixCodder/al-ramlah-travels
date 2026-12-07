import * as React from "react"
import type { Metadata } from "next"
import { GuidesHubView } from "@/components/seo/guides-hub-view"
import { DEFAULT_COMPANY_INFO } from "@/lib/company-info"
import { buildPublicMetadata } from "@/lib/seo/metadata"
import {
  getCachedCompanyInfo,
  getPublicVisaRates,
} from "@/lib/seo/public-queries"
import { queryPublicUmrahFlightBoard } from "@/lib/umrah/flight-matrix-engine"

export const revalidate = 3600

export const metadata: Metadata = buildPublicMetadata({
  path: "/guides",
  title: "Umrah Guides Pakistan & Lahore 2027 | Al Ramlah Travels",
  description:
    "Read 15 Askari 10 Lahore desk guides on 15-day and 21-day Umrah costs, Saudi Visa Bio, Nusuk Rawdah permits, elderly wheelchair rules, and Miqat travel.",
})

export default async function GuidesHubPage(): Promise<React.ReactElement> {
  const [visaRates, lahoreBoard, companyInfo] = await Promise.all([
    getPublicVisaRates().catch(() => []),
    queryPublicUmrahFlightBoard({
      departureCities: ["LHE"],
      pageSize: 24,
    }).catch(() => null),
    getCachedCompanyInfo().catch(() => DEFAULT_COMPANY_INFO),
  ])

  const positivePrices = (lahoreBoard?.flights ?? [])
    .map((f) => f.lowestMatchingPkr)
    .filter((p): p is number => typeof p === "number" && p > 0)

  const lahoreLowestPackagePkr =
    positivePrices.length > 0 ? Math.min(...positivePrices) : null

  return (
    <main className="min-h-screen bg-background">
      <GuidesHubView
        visaRates={visaRates}
        lahoreLowestPackagePkr={lahoreLowestPackagePkr}
        lahoreUpcomingFlightsCount={lahoreBoard?.totalFlights ?? 0}
        companyInfo={companyInfo}
      />
    </main>
  )
}
