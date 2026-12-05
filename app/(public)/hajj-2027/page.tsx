import * as React from "react"
import type { Metadata } from "next"
import { sql } from "drizzle-orm"
import { HajjInquirySection } from "@/components/public/hajj-inquiry-section"
import {
  FALLBACK_INDICATIVE_HAJJ_PACKAGES,
  HAJJ_2027_METADATA_SPEC,
} from "@/components/seo/guides-hajj-data"
import { GuidesHajjSpokeView } from "@/components/seo/guides-hajj-view"
import { db } from "@/db"
import * as schema from "@/db/schema"
import { buildPublicMetadata } from "@/lib/seo/metadata"
import {
  getCachedCompanyInfo,
  getPublicHajjPackages,
} from "@/lib/seo/public-queries"

export const revalidate = 3600

export const metadata: Metadata = buildPublicMetadata({
  path: HAJJ_2027_METADATA_SPEC.path,
  title: HAJJ_2027_METADATA_SPEC.title,
  description: HAJJ_2027_METADATA_SPEC.description,
})

export default async function Hajj2027Page(): Promise<React.ReactElement> {
  const [hajjPackages, companyInfo] = await Promise.all([
    getPublicHajjPackages(),
    getCachedCompanyInfo(),
  ])

  let totalHajjCount: number | null = null
  if (hajjPackages.length === 0) {
    try {
      const [row] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.hajjPackages)
      totalHajjCount = row?.count ?? 0
    } catch {
      totalHajjCount = null
    }
  }

  // Respect deliberate closed-season deactivation (`totalHajjCount > 0` with `0` active rows)
  // while keeping offline static builds & unseeded SEO tests falling back cleanly (`S15-005`).
  const isClosedSeason =
    hajjPackages.length === 0 &&
    totalHajjCount !== null &&
    totalHajjCount > 0

  const effectivePackages =
    hajjPackages.length > 0
      ? hajjPackages
      : isClosedSeason
        ? []
        : FALLBACK_INDICATIVE_HAJJ_PACKAGES

  const inquiryProps = {
    hajjPackages: effectivePackages,
    packages: effectivePackages,
    agencyWhatsapp: companyInfo.primaryWhatsapp,
    secondaryPhone: companyInfo.secondaryPhone,
  }

  return (
    <main className="min-h-screen bg-background">
      <GuidesHajjSpokeView
        packages={effectivePackages}
        companyInfo={companyInfo}
        inquirySection={<HajjInquirySection {...inquiryProps} />}
      />
    </main>
  )
}
