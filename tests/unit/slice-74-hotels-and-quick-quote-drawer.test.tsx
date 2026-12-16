// covers: AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7
import "../setup/hermetic-env"
import { readFileSync } from "node:fs"
import path from "node:path"
import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { QuickHotelQuoteDrawer } from "@/components/public/quick-hotel-quote-drawer"
import { HotelDetailSpokeView } from "@/components/seo/hotel-detail-spoke-view"
import {
  buildHotelDetailPath,
  collectSafeHotelGalleryUrls,
  formatHotelDistanceFromMosque,
  sanitizeSafeHotelPhotoUrl,
  slugifyHotelName,
} from "@/lib/domain/hotel-canonical"
import type {
  HotelDetailSpokeData,
  HotelMatchedPackageItem,
  HotelNearbyPricedAlternative,
} from "@/lib/seo/hotel-spokes"
import { formatHotelDisplayName } from "@/lib/umrah/display-formatters"

const WEB_ROOT = process.cwd()

function readWebFile(relPath: string): string {
  return readFileSync(path.resolve(WEB_ROOT, relPath), "utf8")
}

function buildHotelSpokeFixture(
  overrides: Partial<HotelDetailSpokeData> = {},
  hotelOverrides: Partial<HotelDetailSpokeData["hotel"]> = {}
): HotelDetailSpokeData {
  return {
    city: "makkah",
    cityLabel: "Makkah",
    arabicCity: "مكة المكرمة",
    arabicMosque: "المسجد الحرام",
    sacredMosqueName: "Masjid al-Haram",
    hotelSlug: "shuttle-sanctuary-makkah",
    canonicalPath: "/hotels/makkah/shuttle-sanctuary-makkah",
    canonicalUrl:
      "https://alramlahtravels.com/hotels/makkah/shuttle-sanctuary-makkah",
    displayName: formatHotelDisplayName("SHUTTLE SANCTUARY MAKKAH"),
    distanceMetricLabel: "Shuttle Service to Masjid al-Haram",
    accessSummary: "24/7 Haram Shuttle Service",
    hotel: {
      id: "54000000-0000-4000-8000-000000000074",
      name: "Shuttle Sanctuary Makkah",
      city: "makkah",
      starRating: 4,
      distanceMeters: null,
      distanceLabel: "Shuttle Service to Masjid al-Haram",
      accessType: "shuttle",
      locationNotes: "Kudai Shuttle Corridor",
      imageUrl: "/brand/og-share-1200x630.png",
      galleryUrls: [],
      googleMapsUrl: "https://maps.app.goo.gl/test",
      latitude: 21.4012,
      longitude: 39.8265,
      amenities: ["24/7 Haram Shuttle", "High-Speed Wi-Fi"],
      allowsSharedRooms: true,
      availableRoomTypes: ["quad", "triple", "double"],
      offersDining: false,
      availableMealPlans: [],
      isFeatured: false,
      isVerified: true,
      ...hotelOverrides,
    },
    matchingPackages: [],
    nearbyPricedAlternatives: [],
    siblingHotels: [
      {
        name: "Swissotel Makkah",
        slug: "swissotel-makkah",
        href: "/hotels/makkah/swissotel-makkah",
        starRating: 5,
        distanceLabel: "150 m",
        accessType: "walking",
      },
    ],
    faqs: [
      {
        question:
          "How far is Shuttle Sanctuary Makkah from Masjid al-Haram?",
        answer:
          "Operates a dedicated 24/7 shuttle service directly to Masjid al-Haram.",
      },
    ],
    ...overrides,
  }
}

function extractJsonLdObjects(html: string): Array<Record<string, unknown>> {
  const matches = html.matchAll(
    /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g
  )
  const parsed: Array<Record<string, unknown>> = []
  for (const match of matches) {
    const raw = match[1]?.trim()
    if (!raw) continue
    const decoded = JSON.parse(raw) as unknown
    if (decoded && typeof decoded === "object" && !Array.isArray(decoded)) {
      parsed.push(decoded as Record<string, unknown>)
    }
  }
  return parsed
}

describe("Slice 74 (Spec 0054 · Feature #78): Hotels & Quick Room Quote Drawer", () => {
  it("sanitizeSafeHotelPhotoUrl rejects brand/airline/logo/og-share/unsplash URLs and preserves real hotel photos (covers: AC-1)", () => {
    const rejectedUrls = [
      "/brand/og-share-1200x630.png",
      "/brand/makkah-haram.webp",
      "/airlines/sv.png",
      "/logo.jpg",
      "/logo-mark.png",
      "/icon.png",
      "/opengraph-image",
      "https://alramlahtravels.com/brand/og-share-1200x630.png",
      "https://images.unsplash.com/photo-1",
    ]

    for (const candidate of rejectedUrls) {
      expect(sanitizeSafeHotelPhotoUrl(candidate)).toBeNull()
    }

    expect(sanitizeSafeHotelPhotoUrl("/hotels/fairmont-local.webp")).toBe(
      "/hotels/fairmont-local.webp"
    )
    expect(
      sanitizeSafeHotelPhotoUrl("https://r2.alramlahtravels.com/hotels/real.webp")
    ).toBe("https://r2.alramlahtravels.com/hotels/real.webp")

    expect(
      collectSafeHotelGalleryUrls("/brand/og-share-1200x630.png", [])
    ).toEqual([])
  })

  it("formatHotelDistanceFromMosque formats raw distances cleanly without duplicating mosque prepositions (covers: AC-2)", () => {
    expect(formatHotelDistanceFromMosque("250 m", "Masjid al-Haram")).toBe(
      "250 m from Masjid al-Haram"
    )
    expect(
      formatHotelDistanceFromMosque(
        "Shuttle Service to Masjid al-Haram",
        "Masjid al-Haram"
      )
    ).toBe("Shuttle Service to Masjid al-Haram")
    expect(
      formatHotelDistanceFromMosque(
        "350 m from Masjid an-Nabawi",
        "Masjid an-Nabawi"
      )
    ).toBe("350 m from Masjid an-Nabawi")
  })

  it("HotelDetailSpokeView renders single Google Maps CTA, clean distance copy, omits placeholder image JSON-LD while keeping hasMap, and promotes Request Room Rate drawer CTA (covers: AC-3)", () => {
    const spokeData = buildHotelSpokeFixture()
    const html = renderToStaticMarkup(
      React.createElement(HotelDetailSpokeView, { data: spokeData })
    )

    expect((html.match(/Open in Google Maps/g) ?? []).length).toBe(1)
    expect(html).not.toContain("from Masjid al-Haram from")
    expect(html).not.toContain("to Masjid al-Haram from")
    expect(html).not.toContain("og-share")
    expect(html).not.toContain("View photo")

    const jsonLdBlocks = extractJsonLdObjects(html)
    const hotelJsonLd = jsonLdBlocks.find((item) => item["@type"] === "Hotel")
    expect(hotelJsonLd).toBeDefined()
    expect(hotelJsonLd?.image).toBeUndefined()
    expect(hotelJsonLd?.hasMap).toBe("https://maps.app.goo.gl/test")

    expect(html).toContain("Request Room Rate")
    expect(html).toContain("Customize in full builder")
    expect(html).not.toContain("WhatsApp Makkah Hotel Desk")
  })

  it("HotelDetailSpokeView renders Active Umrah Packages table before FAQs and preserves rel=nofollow on ephemeral slugs (covers: AC-4)", () => {
    const ephemeralSlug = "15-day-umrah-lahore-sv-733-2026-12-25-2a0f91"
    const canonicalPkgSlug = "15-days-gold-umrah-lahore"
    const matchingPackages: HotelMatchedPackageItem[] = [
      {
        id: "54000000-0000-4000-8000-000000000101",
        slug: canonicalPkgSlug,
        title: "15 Days Gold Umrah from Lahore",
        tier: "gold",
        tierLabel: "Gold",
        durationDays: 15,
        makkahNights: 8,
        madinahNights: 6,
        packageMode: "with_flight",
        airlineName: "Saudia",
        quadPricePkr: 315_000,
        lowestPricePkr: 315_000,
        matchedOptionLabel: "Quad Room",
        nextDepartureDate: "2026-12-25",
        gatewayCodes: ["LHE"],
      },
      {
        id: "54000000-0000-4000-8000-000000000102",
        slug: ephemeralSlug,
        title: "15 Day Umrah Lahore SV 733 Batch",
        tier: "silver",
        tierLabel: "Silver",
        durationDays: 15,
        makkahNights: 8,
        madinahNights: 6,
        packageMode: "with_flight",
        airlineName: "Saudia",
        quadPricePkr: 279_000,
        lowestPricePkr: 279_000,
        matchedOptionLabel: null,
        nextDepartureDate: "2026-12-25",
        gatewayCodes: ["LHE"],
      },
    ]

    const spokeData = buildHotelSpokeFixture({ matchingPackages })
    const html = renderToStaticMarkup(
      React.createElement(HotelDetailSpokeView, { data: spokeData })
    )

    const packagesTableIdx = html.indexOf("<table")
    const packagesHeadingIdx = html.indexOf("Active Umrah Packages Featuring")
    const faqsHeadingIdx = html.indexOf("Frequently Asked Questions:")

    expect(packagesHeadingIdx).toBeGreaterThan(-1)
    expect(packagesTableIdx).toBeGreaterThan(-1)
    expect(faqsHeadingIdx).toBeGreaterThan(-1)
    expect(packagesTableIdx).toBeLessThan(faqsHeadingIdx)
    expect(packagesHeadingIdx).toBeLessThan(faqsHeadingIdx)

    const ephemeralLinkMatch = html.match(
      new RegExp(
        `<a[^>]*href="/umrah-packages/${ephemeralSlug}"[^>]*>`,
        "g"
      )
    )
    expect(ephemeralLinkMatch).not.toBeNull()
    expect(ephemeralLinkMatch?.length).toBeGreaterThanOrEqual(1)
    for (const anchorTag of ephemeralLinkMatch ?? []) {
      expect(anchorTag).toContain('rel="nofollow"')
    }
  })

  it("HotelDetailSpokeView renders Nearby Priced Makkah Alternatives when matchingPackages is empty and hotel-spokes.ts strips wholesale SAR keys (covers: AC-5)", () => {
    const nearbyPricedAlternatives: HotelNearbyPricedAlternative[] = [
      {
        id: "54000000-0000-4000-8000-000000000201",
        slug: slugifyHotelName("Voco Makkah an IHG Hotel"),
        name: "Voco Makkah",
        city: "makkah",
        starRating: 5,
        distanceMeters: 1400,
        distanceLabel: "1.4 km (24/7 Shuttle)",
        lowestPricePkr: 245_000,
        activePackageCount: 3,
      },
      {
        id: "54000000-0000-4000-8000-000000000202",
        slug: slugifyHotelName("Emaar Grand Hotel"),
        name: "Emaar Grand Hotel",
        city: "makkah",
        starRating: 4,
        distanceMeters: 750,
        distanceLabel: "750 m",
        lowestPricePkr: 295_000,
        activePackageCount: 2,
      },
    ]

    const spokeData = buildHotelSpokeFixture({
      matchingPackages: [],
      nearbyPricedAlternatives,
    })
    const html = renderToStaticMarkup(
      React.createElement(HotelDetailSpokeView, { data: spokeData })
    )

    expect(html).toContain("Nearby Priced Makkah Alternatives")
    expect(html).toContain(
      `href="/hotels/makkah/${nearbyPricedAlternatives[0].slug}"`
    )
    expect(html).toContain(
      `href="/hotels/makkah/${nearbyPricedAlternatives[1].slug}"`
    )
    expect(html).toContain("PKR 245,000")
    expect(html).toContain("PKR 295,000")

    const hotelSpokesSource = readWebFile("lib/seo/hotel-spokes.ts")
    expect(hotelSpokesSource).toContain("deriveNearbyPricedAlternatives")
    expect(hotelSpokesSource).toContain("nearbyPricedAlternatives")
    expect(hotelSpokesSource).not.toMatch(
      /\b(?:sharingPriceSar|roomPriceSar|wholesaleSar|vendorNetSar|costSar)\b/
    )
  })

  it("QuickHotelQuoteDrawer renders Request Room Rate trigger cleanly on SSR and wires inquiry action, rate label, telemetry, attribution, and WhatsApp surface (covers: AC-6)", () => {
    const drawerHtml = renderToStaticMarkup(
      React.createElement(QuickHotelQuoteDrawer, {
        hotelName: "Swissotel Makkah",
        hotelSlug: "swissotel-makkah",
        city: "makkah",
        distanceLabel: "150 m from Masjid al-Haram",
        whatsappNumber: "+923274029701",
        triggerLabel: "Request Room Rate",
      })
    )

    expect(drawerHtml).toContain("Request Room Rate")
    expect(drawerHtml).toContain("<button")

    const drawerSource = readWebFile(
      "components/public/quick-hotel-quote-drawer.tsx"
    )
    expect(drawerSource).toContain("submitPublicContactInquiryAction")
    expect(drawerSource).toContain("LIVE_RATE_CONFIRMATION_LABEL")
    expect(drawerSource).toContain("hotel_quote_drawer_opened")
    expect(drawerSource).toContain("hotel_quote_submitted")
    expect(drawerSource).toContain('data-wa-surface="quick_hotel_quote_success"')
    expect(drawerSource).toContain("readStoredAttribution()")
  })

  it("HotelsCityExplorer, GuidesHotelsSpokeView, and Home page enforce canonical hotel-canonical imports, spoke links, and clean directory removal (covers: AC-7)", () => {
    const explorerSource = readWebFile(
      "components/public/hotels-city-explorer.tsx"
    )
    expect(explorerSource).toContain('@/lib/domain/hotel-canonical"')
    expect(explorerSource).not.toContain("@/lib/seo/hotel-spokes")
    expect(explorerSource).toContain("href={detailHref}")
    expect(explorerSource).toContain("Request Room Rate")
    expect(explorerSource).toContain("Customize in Builder")

    const guidesHotelsSource = readWebFile(
      "components/seo/guides-hotels-view.tsx"
    )
    expect(guidesHotelsSource).not.toContain(
      "Individual Crawlable Haramain Hotel Spokes Directory"
    )

    const homePageSource = readWebFile("app/(public)/page.tsx")
    expect(homePageSource).toContain("buildHotelDetailPath")
    expect(homePageSource).not.toContain("`/hotels/${hotel.city}`")
    expect(buildHotelDetailPath("makkah", "Swissotel Makkah")).toBe(
      "/hotels/makkah/swissotel-makkah"
    )
  })
})
