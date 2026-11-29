import { cache } from "react"
import { eq } from "drizzle-orm"
import { db } from "@/db"
import { agencySettings } from "@/db/schema"
import { createPublicCachedLoader } from "@/lib/cache/safe-unstable-cache"
import {
  DEFAULT_COMPANY_INFO,
  getCompanyInfo,
  type ResolvedCompanyInfo,
} from "@/lib/company-info"
import { PUBLIC_CACHE_TAGS } from "@/lib/seo/revalidate-public"

const loadCompanyInfoCrossRequest = createPublicCachedLoader(
  async (): Promise<ResolvedCompanyInfo> => {
    const [row] = await db
      .select({
        agencyName: agencySettings.agencyName,
        legalEntityName: agencySettings.legalEntityName,
        tagline: agencySettings.tagline,
        primaryWhatsapp: agencySettings.primaryWhatsapp,
        secondaryPhone: agencySettings.secondaryPhone,
        supportEmail: agencySettings.supportEmail,
        officeAddress: agencySettings.officeAddress,
        workingHours: agencySettings.workingHours,
        mapsEmbedUrl: agencySettings.mapsEmbedUrl,
        facebookUrl: agencySettings.facebookUrl,
        instagramUrl: agencySettings.instagramUrl,
        youtubeUrl: agencySettings.youtubeUrl,
        tiktokUrl: agencySettings.tiktokUrl,
        dtsLicense: agencySettings.dtsLicense,
        moraLicense: agencySettings.moraLicense,
        iataCode: agencySettings.iataCode,
        ntnNumber: agencySettings.ntnNumber,
        bankName: agencySettings.bankName,
        accountTitle: agencySettings.accountTitle,
        officialIban: agencySettings.officialIban,
        ibanVerified: agencySettings.ibanVerified,
        sarToPkrRate: agencySettings.sarToPkrRate,
      })
      .from(agencySettings)
      .where(eq(agencySettings.id, "default"))
      .limit(1)
    return getCompanyInfo(row ?? null)
  },
  ["public-company-info-v1"],
  {
    revalidate: 86400,
    tags: [PUBLIC_CACHE_TAGS.companyInfo],
  }
)

export const getCachedCompanyInfo: () => Promise<ResolvedCompanyInfo> = cache(
  async (): Promise<ResolvedCompanyInfo> => {
    try {
      return await loadCompanyInfoCrossRequest()
    } catch {
      return DEFAULT_COMPANY_INFO
    }
  }
)
