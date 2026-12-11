import * as React from "react"
import type { Metadata } from "next"
import { notFound, permanentRedirect } from "next/navigation"
import { FALLBACK_PUBLIC_HOTELS_BY_CITY } from "@/components/seo/guides-hotels-data"
import { HotelDetailSpokeView } from "@/components/seo/hotel-detail-spoke-view"
import {
  buildHotelDetailSeoMetadata,
  getHotelDetailSpokeData,
  resolveHotelSpokeRedirectPath,
  slugifyHotelName,
} from "@/lib/seo/hotel-spokes"
import { buildPublicMetadata } from "@/lib/seo/metadata"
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
  const city = resolved?.city ?? ""
  const hotelSlug = resolved?.hotelSlug ?? ""
  const data = await getHotelDetailSpokeData(city, hotelSlug)

  if (!data) {
    const redirectPath = await resolveHotelSpokeRedirectPath(city, hotelSlug)
    if (redirectPath) {
      return buildPublicMetadata({
        path: redirectPath,
        title: "Haramain Hotel Guide & Umrah Packages | Al Ramlah Travels",
        description:
          "View verified Makkah and Madinah Umrah hotel distances, access corridors, and active PKR group packages with Al Ramlah Travels.",
      })
    }
    notFound()
  }

  return buildHotelDetailSeoMetadata(data)
}

export default async function HotelDetailSpokePage({
  params,
}: HotelDetailSpokePageProps): Promise<React.ReactElement> {
  const resolved = await params
  const city = resolved?.city ?? ""
  const hotelSlug = resolved?.hotelSlug ?? ""
  const [data, companyInfo] = await Promise.all([
    getHotelDetailSpokeData(city, hotelSlug),
    getCachedCompanyInfo(),
  ])

  if (!data) {
    const redirectPath = await resolveHotelSpokeRedirectPath(city, hotelSlug)
    if (redirectPath) {
      permanentRedirect(redirectPath)
    }
    notFound()
  }

  return <HotelDetailSpokeView data={data} companyInfo={companyInfo} />
}
