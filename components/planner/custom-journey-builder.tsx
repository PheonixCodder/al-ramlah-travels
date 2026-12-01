"use client"

import React from "react"
import dynamic from "next/dynamic"
import { Badge } from "@/components/ui/badge"
import {
  PlannerProvider,
  type PlannerAirlineItem,
  type PlannerCatalogData,
  type PlannerDepartureCityItem,
  type PlannerHotelItem,
  type PlannerTransportSectorItem,
  type PlannerVehicleItem,
  type PlannerVisaRateItem,
  type PlannerZiyaratPlaceItem,
  usePlanner,
} from "./planner-context"
import { WizardStepperHeader, WizardBottomNav } from "./wizard-stepper"
import { ModePresetPills } from "./mode-preset-pills"
import { ServicePillarToggles } from "./service-pillar-toggles"
import { DatesAndTravellersBar } from "./dates-and-travellers-bar"
import { CitySequenceModule } from "./city-sequence-module"
import { LiveSummaryCard } from "./live-summary-card"

function WizardStepSkeleton() {
  return (
    <div className="min-h-[320px] w-full rounded-2xl border border-border bg-secondary/60 p-6 motion-safe:animate-pulse" />
  )
}

const FlightPreferencesModule = dynamic(
  () =>
    import("./flight-preferences-module").then(
      (mod) => mod.FlightPreferencesModule
    ),
  { loading: () => <WizardStepSkeleton /> }
)

const HotelSelectionModule = dynamic(
  () =>
    import("./hotel-selection-module").then((mod) => mod.HotelSelectionModule),
  { loading: () => <WizardStepSkeleton /> }
)

const TransportSelectionModule = dynamic(
  () =>
    import("./transport-selection-module").then(
      (mod) => mod.TransportSelectionModule
    ),
  { loading: () => <WizardStepSkeleton /> }
)

const ZiyaratSelectionModule = dynamic(
  () =>
    import("./ziyarat-selection-module").then(
      (mod) => mod.ZiyaratSelectionModule
    ),
  { loading: () => <WizardStepSkeleton /> }
)

const ReviewAndSubmitStep = dynamic(
  () =>
    import("./review-and-submit-step").then((mod) => mod.ReviewAndSubmitStep),
  { loading: () => <WizardStepSkeleton /> }
)

export interface CustomJourneyBuilderProps {
  visaRates: PlannerVisaRateItem[]
  hotels: PlannerHotelItem[]
  vehicles: PlannerVehicleItem[]
  transportSectors: PlannerTransportSectorItem[]
  ziyaratPlaces: PlannerZiyaratPlaceItem[]
  airlines: PlannerAirlineItem[]
  departureCities: PlannerDepartureCityItem[]
  sarToPkrRate?: number
  headingLevel?: "h1" | "h2"
}

function CustomJourneyWizardLayout({
  headingLevel = "h2",
}: {
  headingLevel?: "h1" | "h2"
}) {
  const { activeStepId } = usePlanner()
  const HeadingTag = headingLevel

  return (
    <section id="custom-journey" className="w-full scroll-mt-20 py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-6 text-center sm:mb-8 sm:text-left">
          <Badge
            variant="outline"
            className="mb-2 border-gold-border bg-secondary px-3 py-1 text-xs font-semibold text-gold-text"
          >
            Sacred Itinerary Architect
          </Badge>
          <HeadingTag className="font-display text-2xl font-extrabold tracking-tight text-primary sm:text-3xl lg:text-4xl">
            Design Your Custom Umrah Pilgrimage
          </HeadingTag>
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Configure your bespoke sacred journey step-by-step across visas,
            Pakistani &amp; international flights, Haram courtyard hotels,
            private transport fleets, and historical ziyarat sanctuaries.
          </p>
        </div>

        {/* Main 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 items-start gap-6 sm:gap-8 lg:grid-cols-12">
          {/* Left 8 Columns: Dynamic Step-by-Step Wizard */}
          <div className="flex flex-col lg:col-span-8">
            <WizardStepperHeader />

            <div className="flex flex-col gap-6">
              {activeStepId === "setup" && (
                <div className="flex flex-col gap-6">
                  <ModePresetPills />
                  <ServicePillarToggles />
                  <DatesAndTravellersBar />
                  <CitySequenceModule />
                </div>
              )}

              {activeStepId === "flights" && <FlightPreferencesModule />}
              {activeStepId === "hotels" && <HotelSelectionModule />}
              {activeStepId === "transport" && <TransportSelectionModule />}
              {activeStepId === "ziyarat" && <ZiyaratSelectionModule />}
              {activeStepId === "review" && <ReviewAndSubmitStep />}

              <WizardBottomNav />
            </div>
          </div>

          {/* Right 4 Columns: Sticky Live Summary Card */}
          <div className="lg:col-span-4">
            <LiveSummaryCard />
          </div>
        </div>
      </div>
    </section>
  )
}

export function CustomJourneyBuilder(props: CustomJourneyBuilderProps) {
  const catalog: PlannerCatalogData = {
    visaRates: props.visaRates,
    hotels: props.hotels,
    vehicles: props.vehicles,
    transportSectors: props.transportSectors,
    ziyaratPlaces: props.ziyaratPlaces,
    airlines: props.airlines,
    departureCities: props.departureCities,
    sarToPkrRate: props.sarToPkrRate,
  }

  return (
    <PlannerProvider catalog={catalog}>
      <CustomJourneyWizardLayout headingLevel={props.headingLevel} />
    </PlannerProvider>
  )
}
