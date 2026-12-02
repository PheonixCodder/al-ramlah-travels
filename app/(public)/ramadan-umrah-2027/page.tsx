import * as React from "react"
import type { Metadata } from "next"
import { RAMADAN_2027_METADATA } from "@/components/seo/ramadan-2027-data"
import { Ramadan2027View } from "@/components/seo/ramadan-2027-view"
import { buildPublicMetadata } from "@/lib/seo/metadata"
import {
  getCachedCompanyInfo,
  getPublicGroupPackagesSummary,
} from "@/lib/seo/public-queries"

export const revalidate = 1800

export const metadata: Metadata = buildPublicMetadata(RAMADAN_2027_METADATA)

export default async function RamadanUmrah2027Page(): Promise<React.ReactElement> {
  const [packages, companyInfo] = await Promise.all([
    getPublicGroupPackagesSummary(),
    getCachedCompanyInfo(),
  ])

  return (
    <main className="min-h-screen bg-background">
      <Ramadan2027View packages={packages} companyInfo={companyInfo} />
    </main>
  )
}
