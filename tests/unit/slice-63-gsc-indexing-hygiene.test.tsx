import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { NextRequest } from "next/server"
import { describe, expect, it } from "vitest"
import { PublicFooter } from "@/components/layout/public-footer"
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld"
import {
  buildCanonicalPackageIndexResolution,
  resolveEvergreenSpokeForExpiredPackage,
} from "@/lib/seo/public-queries"
import { hasNonAttributionQueryParams, proxy } from "@/proxy"

describe("Slice 63 (Spec 0043): Google Search Console Indexing Hygiene & Canonical Consolidation", () => {
  it("Spec 0043 AC-1: emits X-Robots-Tag on /track and parameterized builder/filter query URLs while keeping clean paths and pure ?utm_* campaign links indexable", () => {
    // covers: Spec 0043 AC-1
    const trackRes = proxy(new NextRequest("https://alramlahtravels.com/track"))
    expect(trackRes.headers.get("X-Robots-Tag")).toBe(
      "noindex, nofollow, noarchive, nosnippet"
    )

    const parameterizedBuilderRes = proxy(
      new NextRequest(
        "https://alramlahtravels.com/custom-umrah?preset=hotels_only&hotelId=9bdb6c11-4b67-4dd7-87ba-5aeec30d9561"
      )
    )
    expect(parameterizedBuilderRes.headers.get("X-Robots-Tag")).toBe(
      "noindex, nofollow"
    )

    const cleanBuilderRes = proxy(
      new NextRequest("https://alramlahtravels.com/custom-umrah")
    )
    expect(cleanBuilderRes.headers.get("X-Robots-Tag")).toBeNull()

    const gbpUtmRes = proxy(
      new NextRequest(
        "https://alramlahtravels.com/umrah-packages/from-lahore/15-days?utm_source=gbp&utm_medium=organic_social&utm_campaign=lahore_15_days"
      )
    )
    expect(gbpUtmRes.headers.get("X-Robots-Tag")).toBeNull()

    expect(
      hasNonAttributionQueryParams(
        new URLSearchParams("utm_source=gbp&gclid=test123&fbclid=abc")
      )
    ).toBe(false)
    expect(
      hasNonAttributionQueryParams(
        new URLSearchParams("utm_source=gbp&preset=hotels_only")
      )
    ).toBe(true)
  })

  it("Spec 0043 AC-3: consolidates expired ephemeral date-hash packages via 308 evergreen spoke target and keeps unpriced noIndex drafts strictly self-canonical", () => {
    // covers: Spec 0043 AC-3
    expect(resolveEvergreenSpokeForExpiredPackage("lahore", 14)).toBe(
      "/umrah-packages/from-lahore/15-days"
    )
    expect(resolveEvergreenSpokeForExpiredPackage("multan", 21)).toBe(
      "/umrah-packages/from-multan/21-days"
    )
    expect(resolveEvergreenSpokeForExpiredPackage("karachi", null)).toBe(
      "/umrah-packages/from-karachi"
    )
    expect(resolveEvergreenSpokeForExpiredPackage(null, 15)).toBe(
      "/umrah-packages"
    )

    const resolution = buildCanonicalPackageIndexResolution({
      todayPktIso: "2026-12-07",
      packages: [
        {
          id: "expired-14d",
          slug: "14-day-umrah-lahore-sv-739-2026-12-05-b95af9",
          packageMode: "with_flight",
          durationDays: 14,
          airlineId: "air-sv",
          makkahHotelNameSnapshot: "Emaar Al Khalil",
          madinahHotelNameSnapshot: "Artal International",
          quadPricePkr: 279_000,
          triplePricePkr: 0,
          doublePricePkr: 0,
          sharingPricePkr: 0,
          quintPricePkr: 0,
          updatedAt: new Date("2026-12-01T00:00:00Z"),
        },
        {
          id: "unpriced-upcoming",
          slug: "15-day-umrah-lahore-sv-739-2026-12-25-000000",
          packageMode: "with_flight",
          durationDays: 15,
          airlineId: "air-sv",
          makkahHotelNameSnapshot: "Emaar Al Khalil",
          madinahHotelNameSnapshot: "Artal International",
          quadPricePkr: 0,
          triplePricePkr: 0,
          doublePricePkr: 0,
          sharingPricePkr: 0,
          quintPricePkr: 0,
          updatedAt: new Date("2026-12-06T00:00:00Z"),
        },
      ],
      departures: [
        {
          packageId: "expired-14d",
          departureDate: "2026-12-05",
          status: "open",
          airportCode: "LHE",
          updatedAt: new Date("2026-12-01T00:00:00Z"),
        },
        {
          packageId: "unpriced-upcoming",
          departureDate: "2026-12-25",
          status: "open",
          airportCode: "LHE",
          updatedAt: new Date("2026-12-06T00:00:00Z"),
        },
      ],
    })

    const expired = resolution.bySlug.get(
      "14-day-umrah-lahore-sv-739-2026-12-05-b95af9"
    )
    expect(expired?.noIndex).toBe(false)
    expect(expired?.expiredRedirectPath).toBe(
      "/umrah-packages/from-lahore/15-days"
    )
    expect(expired?.canonicalPath).toBe("/umrah-packages/from-lahore/15-days")

    const unpriced = resolution.bySlug.get(
      "15-day-umrah-lahore-sv-739-2026-12-25-000000"
    )
    expect(unpriced?.noIndex).toBe(true)
    expect(unpriced?.expiredRedirectPath).toBeNull()
    expect(unpriced?.canonicalPath).toBe(
      "/umrah-packages/15-day-umrah-lahore-sv-739-2026-12-25-000000"
    )
  })

  it("Spec 0043 AC-2 & AC-4: names BreadcrumbList entities explicitly and attaches rel=nofollow to /track footer links while keeping /custom-umrah followed", () => {
    // covers: Spec 0043 AC-2, AC-4
    const breadcrumb = buildBreadcrumbJsonLd([
      { label: "Home", href: "/" },
      { label: "Umrah Packages", href: "/umrah-packages" },
      { label: "15 Days from Lahore", href: "/umrah-packages/from-lahore/15-days" },
    ])
    expect(breadcrumb.name).toBe("15 Days from Lahore Breadcrumbs")

    const footerHtml = renderToStaticMarkup(React.createElement(PublicFooter))
    const anchorMatches = [
      ...footerHtml.matchAll(/<a\s+[^>]*href="([^"]+)"[^>]*>/gi),
    ]
    const trackAnchors = anchorMatches.filter((m) => m[1] === "/track")
    for (const m of trackAnchors) {
      expect(m[0]).toContain('rel="nofollow"')
    }
    const cleanBuilderAnchors = anchorMatches.filter(
      (m) => m[1] === "/custom-umrah"
    )
    for (const m of cleanBuilderAnchors) {
      expect(m[0]).not.toContain('rel="nofollow"')
    }
  })
})
