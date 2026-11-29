import * as React from "react"
import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { asc, eq } from "drizzle-orm"
import { ArrowRight, MessageCircle, ShieldCheck } from "lucide-react"
import { CustomJourneyBuilder } from "@/components/planner/custom-journey-builder"
import { PublicPageHero } from "@/components/public/public-page-hero"
import { toWaMeUrl } from "@/components/public/public-utils"
import { sanitizeHomePlannerCatalog } from "@/components/seo/trust-home-overview"
import { db } from "@/db"
import * as schema from "@/db/schema"
import { BRAND_ARABIC_NAME } from "@/lib/constants/brand"
import { buildTravelAgencyJsonLd, JsonLd } from "@/lib/seo/json-ld"
import { buildPublicMetadata } from "@/lib/seo/metadata"
import {
  getCachedCompanyInfo,
  getPublicHotelsCatalog,
  getPublicVehiclesCatalog,
  getPublicZiyaratCatalog,
} from "@/lib/seo/public-queries"

export const revalidate = 3600

export const metadata: Metadata = buildPublicMetadata({
  path: "/custom-umrah",
  title: "Custom Umrah Package Builder Pakistan | Al Ramlah Travels",
  description:
    "Design your bespoke Umrah package from Pakistan in 5 steps: Saudi e-visa, Makkah & Madinah Haramain hotels, flights, private SUVs, and guided Ziyarat.",
})

function BuilderLoadingFallback(): React.ReactElement {
  return (
    <div
      aria-hidden="true"
      className="mx-auto my-10 min-h-[540px] w-full max-w-7xl rounded-2xl border border-border bg-card px-4 sm:px-6 lg:px-8"
    />
  )
}

export default async function CustomUmrahBuilderPage(): Promise<React.ReactElement> {
  const [
    rawVisaRates,
    publicHotels,
    publicVehicles,
    rawTransportSectors,
    publicZiyaratPlaces,
    rawAirlines,
    rawDepartureCities,
    companyInfo,
  ] = await Promise.all([
    db
      .select({
        id: schema.visaRates.id,
        tier: schema.visaRates.tier,
        label: schema.visaRates.label,
        maxDays: schema.visaRates.maxDays,
        pricePkr: schema.visaRates.pricePkr,
        priceSar: schema.visaRates.priceSar,
        withoutMasarPriceSar: schema.visaRates.withoutMasarPriceSar,
        withMasar10DaysSar: schema.visaRates.withMasar10DaysSar,
        withMasar15DaysSar: schema.visaRates.withMasar15DaysSar,
        withMasar21DaysSar: schema.visaRates.withMasar21DaysSar,
        withMasar28DaysSar: schema.visaRates.withMasar28DaysSar,
        notes: schema.visaRates.notes,
        updatedAt: schema.visaRates.updatedAt,
      })
      .from(schema.visaRates)
      .catch(() => []),
    getPublicHotelsCatalog(),
    getPublicVehiclesCatalog(),
    db
      .select({
        id: schema.transportSectors.id,
        code: schema.transportSectors.code,
        label: schema.transportSectors.label,
        originCity: schema.transportSectors.originCity,
        destinationCity: schema.transportSectors.destinationCity,
        originType: schema.transportSectors.originType,
        destinationType: schema.transportSectors.destinationType,
        supportsTrain: schema.transportSectors.supportsTrain,
        isSharedBusEligible: schema.transportSectors.isSharedBusEligible,
        approxDistanceKm: schema.transportSectors.approxDistanceKm,
        approxDurationMinutes: schema.transportSectors.approxDurationMinutes,
        isActive: schema.transportSectors.isActive,
        sortOrder: schema.transportSectors.sortOrder,
      })
      .from(schema.transportSectors)
      .where(eq(schema.transportSectors.isActive, true))
      .orderBy(asc(schema.transportSectors.sortOrder))
      .catch(() => []),
    getPublicZiyaratCatalog(),
    db
      .select({
        id: schema.airlines.id,
        name: schema.airlines.name,
        iataCode: schema.airlines.iataCode,
        logoUrl: schema.airlines.logoUrl,
        isDirectAvailable: schema.airlines.isDirectAvailable,
        isConnectingAvailable: schema.airlines.isConnectingAvailable,
        isActive: schema.airlines.isActive,
        sortOrder: schema.airlines.sortOrder,
      })
      .from(schema.airlines)
      .where(eq(schema.airlines.isActive, true))
      .orderBy(asc(schema.airlines.sortOrder))
      .catch(() => []),
    db
      .select({
        id: schema.departureCities.id,
        cityName: schema.departureCities.cityName,
        airportCode: schema.departureCities.airportCode,
        airportName: schema.departureCities.airportName,
        isActive: schema.departureCities.isActive,
        sortOrder: schema.departureCities.sortOrder,
      })
      .from(schema.departureCities)
      .where(eq(schema.departureCities.isActive, true))
      .orderBy(asc(schema.departureCities.sortOrder))
      .catch(() => []),
    getCachedCompanyInfo(),
  ])

  const orderedPublicHotels = [...publicHotels].sort(
    (a, b) =>
      Number(b.isFeatured) - Number(a.isFeatured) || a.sortOrder - b.sortOrder
  )

  const sanitizedPlannerProps = sanitizeHomePlannerCatalog({
    visaRates: rawVisaRates,
    hotels: orderedPublicHotels,
    vehicles: publicVehicles,
    transportSectors: rawTransportSectors,
    ziyaratPlaces: publicZiyaratPlaces,
    airlines: rawAirlines,
    departureCities: rawDepartureCities,
  })

  const whatsappHref = toWaMeUrl(
    companyInfo.primaryWhatsapp,
    "Assalam-o-Alaikum Al Ramlah Travels, please help me plan a Custom Umrah itinerary from Pakistan."
  )

  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={buildTravelAgencyJsonLd(companyInfo)} />

      <PublicPageHero
        variant="persuade-emerald"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Custom Umrah Builder", href: "/custom-umrah" },
        ]}
        arabicInvocation={BRAND_ARABIC_NAME}
        title="Design Your Custom Umrah Itinerary"
        description="Configure Saudi e-visa, Makkah and Madinah Haramain hotels, flights, private transport, and Ziyarat in 5 steps. Receive an itemized PKR quotation verified by our Lahore Cantt ticketing directors within 24 hours."
        actions={
          <>
            <Link
              href="/umrah-packages"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-xs font-bold text-gold-foreground transition-colors hover:bg-gold/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none sm:text-sm"
            >
              <span>Compare Fixed Umrah Departures</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:border-gold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none sm:text-sm"
            >
              <MessageCircle className="size-4 text-gold" aria-hidden="true" />
              <span>WhatsApp Custom Umrah Desk</span>
            </a>
          </>
        }
        aside={
          <div className="flex flex-col gap-3 rounded-2xl border border-gold/30 bg-sidebar-accent/70 p-5 text-sidebar-foreground">
            <div className="flex items-center gap-2 text-xs font-semibold text-gold">
              <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
              <span>Pilgrim Itinerary Safeguards</span>
            </div>
            <ul className="flex flex-col gap-2 text-xs text-sidebar-foreground/90">
              <li>
                Saudi visa tier (up to 30 days vs 31 to 90 days) calculates
                automatically from your KSA dates.
              </li>
              <li>
                Makkah-first arrivals lock Jeddah (JED) entry with direct ground
                or Haramain Train transfer.
              </li>
              <li>
                Infants under 2 years require an e-visa and lap ticket while
                occupying 0 hotel beds and 0 seats.
              </li>
            </ul>
          </div>
        }
      />

      <div id="journey-builder" className="scroll-mt-20">
        <Suspense fallback={<BuilderLoadingFallback />}>
          <CustomJourneyBuilder
            visaRates={sanitizedPlannerProps.visaRates}
            hotels={sanitizedPlannerProps.hotels}
            vehicles={sanitizedPlannerProps.vehicles}
            transportSectors={sanitizedPlannerProps.transportSectors}
            ziyaratPlaces={sanitizedPlannerProps.ziyaratPlaces}
            airlines={sanitizedPlannerProps.airlines}
            departureCities={sanitizedPlannerProps.departureCities}
            sarToPkrRate={companyInfo.sarToPkrRate}
          />
        </Suspense>
      </div>
    </div>
  )
}
