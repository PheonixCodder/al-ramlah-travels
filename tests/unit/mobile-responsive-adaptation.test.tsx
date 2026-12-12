import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import {
  ResponsiveDataCell,
  ResponsiveDataTable,
  ResponsiveTableBody,
  ResponsiveTableHead,
  ResponsiveTableHeader,
  ResponsiveTableRow,
} from "@/components/public/responsive-data-table"
import { WhatsAppFab } from "@/components/layout/whatsapp-fab"
import { Ramadan2027View } from "@/components/seo/ramadan-2027-view"
import {
  collectSafeHotelGalleryUrls,
  isPlaceholderStockHotelPhotoUrl,
  sanitizeSafeHotelPhotoUrl,
} from "@/lib/domain/hotel-canonical"

describe("Mobile Responsive Adaptation & Hotel Photo Honesty", () => {
  it("renders single-DOM semantic <table> with max-md:hidden progressive disclosure keeping 100% of rows in SSR HTML", () => {
    const rows = Array.from({ length: 12 }, (_, idx) => ({
      id: `flight-${idx + 1}`,
      flightNo: `SV-70${idx + 1}`,
      fare: `PKR ${(112000 + idx * 1000).toLocaleString("en-PK")}`,
    }))

    const html = renderToStaticMarkup(
      <ResponsiveDataTable caption="Lahore to Jeddah schedule">
        <ResponsiveTableHeader>
          <ResponsiveTableRow>
            <ResponsiveTableHead>Flight</ResponsiveTableHead>
            <ResponsiveTableHead align="right">Adult PKR</ResponsiveTableHead>
          </ResponsiveTableRow>
        </ResponsiveTableHeader>
        <ResponsiveTableBody
          mobileInitialRows={8}
          mobileItemLabel="scheduled flights"
        >
          {rows.map((row) => (
            <ResponsiveTableRow key={row.id}>
              <ResponsiveDataCell isRowHeader>
                {row.flightNo}
              </ResponsiveDataCell>
              <ResponsiveDataCell
                label="Adult PKR"
                mobileLayout="inline"
                align="right"
              >
                {row.fare}
              </ResponsiveDataCell>
            </ResponsiveTableRow>
          ))}
        </ResponsiveTableBody>
      </ResponsiveDataTable>
    )

    // Single semantic <table> with all 12 rows present in SSR HTML for crawlers
    expect((html.match(/<table\b/g) ?? []).length).toBe(1)
    expect(html).toContain("SV-701")
    expect(html).toContain("SV-7012")
    expect(html).toContain("max-md:hidden")
    expect(html).toContain("Show all 12 scheduled flights (+4 more)")
  })

  it("rejects generic Unsplash placeholder hotel URLs while keeping first-party R2 and root-relative hotel imagery", () => {
    expect(
      isPlaceholderStockHotelPhotoUrl(
        "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?w=800"
      )
    ).toBe(true)
    expect(
      sanitizeSafeHotelPhotoUrl(
        "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?w=800"
      )
    ).toBeNull()
    expect(
      sanitizeSafeHotelPhotoUrl("https://cdn.alramlahtravels.com/hotels/a.webp")
    ).toBe("https://cdn.alramlahtravels.com/hotels/a.webp")

    const urls = collectSafeHotelGalleryUrls(
      "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?w=800",
      [
        "https://plus.unsplash.com/premium_photo-1234",
        "https://cdn.alramlahtravels.com/hotels/fairmont-1.webp",
        "/hotels/fairmont-local.webp",
      ]
    )
    expect(urls).toEqual([
      "https://cdn.alramlahtravels.com/hotels/fairmont-1.webp",
      "/hotels/fairmont-local.webp",
    ])
  })

  it("renders full hotel names on Ramadan2027View even with 50-char walking distance descriptions and responsive Ashra table", () => {
    const html = renderToStaticMarkup(
      <Ramadan2027View
        packages={[
          {
            id: "pkg-ramadan-1",
            slug: "royal-ramadan-15-day-luxury-umrah",
            title: "Royal Ramadan 15-Day Luxury Umrah",
            tier: "vip_5_star",
            packageMode: "with_flight",
            durationDays: 15,
            makkahNights: 8,
            madinahNights: 7,
            makkahHotelNameSnapshot: "Fairmont Makkah Clock Royal Tower",
            madinahHotelNameSnapshot: "The Oberoi Madina",
            makkahDistanceMeters: 0,
            madinahDistanceMeters: 50,
            makkahIsShuttle: false,
            madinahIsShuttle: false,
            sharingPricePkr: 258299,
            quintPricePkr: 0,
            quadPricePkr: 485000,
            triplePricePkr: 545000,
            doublePricePkr: 635000,
            childWithoutBedPricePkr: 220000,
            infantPricePkr: 85000,
            inclusions: ["Saudi E-Visa"],
            exclusions: [],
            isActive: true,
            isFeatured: true,
            sortOrder: 1,
            subtitle: null,
            airlineNameSnapshot: "Saudia",
            makkahMealPlan: null,
            madinahMealPlan: null,
            price: 485000,
            airline: {
              id: "air-sv",
              name: "Saudia",
              iataCode: "SV",
              logoUrl: "/airlines/sv.png",
            },
            makkahHotel: {
              id: "h-mak",
              name: "Fairmont Makkah Clock Royal Tower",
              city: "makkah",
              starRating: 5,
              distanceMeters: 0,
              distanceLabel: "0m Courtyard Access (Direct Haram / Clock Tower)",
              accessType: "walking",
              imageUrl: null,
            },
            madinahHotel: {
              id: "h-med",
              name: "The Oberoi Madina",
              city: "madinah",
              starRating: 5,
              distanceMeters: 50,
              distanceLabel: "50m from Prophet's Mosque Northern Courtyard",
              accessType: "walking",
              imageUrl: null,
            },
            departures: [
              {
                id: "dep-1",
                batchCode: "ART-RAM-01",
                departureDate: "2027-02-20",
                returnDate: "2027-03-06",
                totalSeats: 30,
                bookedSeats: 10,
                seatsRemaining: 20,
                status: "open",
                sharingPriceOverridePkr: null,
                quintPriceOverridePkr: null,
                quadPriceOverridePkr: null,
                triplePriceOverridePkr: null,
                doublePriceOverridePkr: null,
                childWithoutBedPriceOverridePkr: null,
                infantPriceOverridePkr: null,
                departureCity: {
                  id: "c-lhe",
                  name: "Lahore",
                  airportCode: "LHE",
                },
              },
            ],
          },
        ]}
      />
    )

    expect(html).toContain("Fairmont Makkah Clock Royal Tower")
    expect(html).toContain("The Oberoi Madina")
    expect(html).toContain('data-slot="responsive-data-table"')
  })

  it("renders compact 44px mobile WhatsAppFab with desktop sm:size-14 restoration", () => {
    const html = renderToStaticMarkup(<WhatsAppFab />)
    expect(html).toContain("size-11")
    expect(html).toContain("sm:size-14")
  })
})
