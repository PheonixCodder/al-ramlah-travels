import * as React from "react"
import type { Metadata } from "next"
import { RAMADAN_2027_METADATA } from "@/components/seo/ramadan-2027-data"
import { Ramadan2027View } from "@/components/seo/ramadan-2027-view"
import { buildPublicMetadata } from "@/lib/seo/metadata"
import {
  getCachedCompanyInfo,
  getPublicGroupPackagesSummary,
} from "@/lib/seo/public-queries"
import {
  parseUmrahBoardSearchParams,
  queryPublicUmrahFlightBoard,
} from "@/lib/umrah/flight-matrix-engine"

export const revalidate = 1800

export const metadata: Metadata = buildPublicMetadata(RAMADAN_2027_METADATA)

export default async function RamadanUmrah2027Page(): Promise<React.ReactElement> {
  const ramadanWindowFilters = parseUmrahBoardSearchParams({
    departureDateFrom: "2027-02-01",
    departureDateTo: "2027-03-20",
  })

  const [ramadanBoard, companyInfo, packages] = await Promise.all([
    queryPublicUmrahFlightBoard(ramadanWindowFilters),
    getCachedCompanyInfo(),
    getPublicGroupPackagesSummary(),
  ])

  const isSeasonalWindowActive = ramadanBoard.totalFlights > 0

  return (
    <div className="min-h-screen bg-background">
      <Ramadan2027View
        boardData={isSeasonalWindowActive ? ramadanBoard : undefined}
        initialFilters={ramadanWindowFilters}
        isSeasonalWindowActive={isSeasonalWindowActive}
        packages={packages}
        companyInfo={companyInfo}
      />
    </div>
  )
}
