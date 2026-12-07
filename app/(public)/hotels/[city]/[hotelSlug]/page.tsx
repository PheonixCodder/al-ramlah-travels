import * as React from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { FALLBACK_PUBLIC_HOTELS_BY_CITY } from "@/components/seo/guides-hotels-data"
import { HotelDetailSpokeView } from "@/components/seo/hotel-detail-spoke-view"
import {
  buildHotelDetailSeoMetadata,
  getHotelDetailSpokeData,
  slugifyHotelName,
} from "@/lib/seo/hotel-spokes"
import {
  getCachedCompanyInfo,
  getPublicHotelsCatalog,
} from "@/lib/seo/public-queries"

export const revalidate = 3600

export async function generateStaticParams(): Promise<
  Array<{ city: string; hotelSlug: string }>
> {
  try {
    const [makkahDb, madinahDb] = await Promise.all([
      getPublicHotelsCatalog("makkah"),
      getPublicHotelsCatalog("madinah"),
    ])

    const makkahList =
      makkahDb.length > 0 ? makkahDb : FALLBACK_PUBLIC_HOTELS_BY_CITY.makkah
    const madinahList =
      madinahDb.length > 0 ? madinahDb : FALLBACK_PUBLIC_HOTELS_BY_CITY.madinah

    const seen = new Set<string>()
    const paramsList: Array<{ city: string; hotelSlug: string }> = []

    for (const [city, hotels] of [
      ["makkah", makkahList],
      ["madinah", madinahList],
    ] as const) {
      for (const hotel of hotels) {
        const hotelSlug = slugifyHotelName(hotel.name)
        const key = `${city}:${hotelSlug}`
        if (seen.has(key)) continue
        seen.add(key)
        paramsList.push({ city, hotelSlug })
      }
    }

    return paramsList
  } catch {
    return []
  }
}

export interface HotelDetailSpokePageProps {
  params: Promise<{ city?: string; hotelSlug?: string }>
}

export async function generateMetadata({
  params,
}: HotelDetailSpokePageProps): Promise<Metadata> {
  const resolved = await params
  const data = await getHotelDetailSpokeData(
    resolved?.city ?? "",
    resolved?.hotelSlug ?? ""
  )

  if (!data) {
    notFound()
  }

  return buildHotelDetailSeoMetadata(data)
}

export default async function HotelDetailSpokePage({
  params,
}: HotelDetailSpokePageProps): Promise<React.ReactElement> {
  const resolved = await params
  const [data, companyInfo] = await Promise.all([
    getHotelDetailSpokeData(resolved?.city ?? "", resolved?.hotelSlug ?? ""),
    getCachedCompanyInfo(),
  ])

  if (!data) {
    notFound()
  }

  return <HotelDetailSpokeView data={data} companyInfo={companyInfo} />
}
