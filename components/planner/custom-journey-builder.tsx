"use client"

import React, { useState } from "react"
import dynamic from "next/dynamic"
import { ReceiptText } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { LIVE_RATE_CONFIRMATION_LABEL } from "@/lib/constants/brand"
import {
  PlannerProvider,
  type PlannerAirlineItem,
  type PlannerCatalogData,
  type PlannerDepartureCityItem,
  type PlannerHotelItem,
  type PlannerPresetMode,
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

function formatPresetModeLabel(mode: PlannerPresetMode): string {
  switch (mode) {
    case "complete_umrah":
      return "Complete Umrah"
    case "hotels_only":
      return "Hotels Only"
    case "visa_only":
      return "Visa Only"
    case "flights_only":
      return "Flights Only"
    case "transport_only":
      return "Transport Only"
    case "custom_mix":
      return "Custom Mix"
  }
}

function CustomJourneyWizardLayout({
  headingLevel = "h2",
}: {
  headingLevel?: "h1" | "h2"
}) {
  const { activeStepId, presetMode, dates, travellers, derived } = usePlanner()
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false)

  const HeadingTag = headingLevel
  const sectionHeadingLevel: "h2" | "h3" = headingLevel === "h1" ? "h2" : "h3"
  const activeModeLabel = formatPresetModeLabel(presetMode)

  return (
    <section
      id="custom-journey"
      className="w-full scroll-mt-20 pt-8 pb-24 sm:pt-12 lg:pb-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-6 text-center sm:mb-8 sm:text-left">
          <HeadingTag className="font-heading text-2xl leading-snug font-extrabold tracking-tight text-primary sm:text-3xl lg:text-4xl">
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
            <WizardStepperHeader headingLevel={sectionHeadingLevel} />

            <div className="flex flex-col gap-6">
              {activeStepId === "setup" && (
                <div className="flex flex-col gap-6">
                  <ModePresetPills headingLevel={sectionHeadingLevel} />
                  <ServicePillarToggles headingLevel={sectionHeadingLevel} />
                  <DatesAndTravellersBar headingLevel={sectionHeadingLevel} />
                  <CitySequenceModule headingLevel={sectionHeadingLevel} />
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

          {/* Right 4 Columns: Desktop Sticky Live Summary Card */}
          <div className="hidden lg:col-span-4 lg:block">
            <LiveSummaryCard headingLevel={sectionHeadingLevel} />
          </div>
        </div>
      </div>

      {/* Pinned Compact Mobile Summary Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 px-4 py-2.5 backdrop-blur-sm lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <span className="font-bold text-primary">{activeModeLabel}</span>
              <span className="text-muted-foreground tabular-nums">
                {dates.totalKsaDays} {dates.totalKsaDays === 1 ? "Day" : "Days"}
                , {travellers.totalPassportCount}{" "}
                {travellers.totalPassportCount === 1 ? "Pilgrim" : "Pilgrims"}
              </span>
            </div>
            <p className="truncate text-xs leading-snug font-semibold text-gold-text tabular-nums">
              {derived.isVisaOnly && derived.visaCalc
                ? `PKR ${derived.visaCalc.totalVisaCostPkr.toLocaleString()}`
                : LIVE_RATE_CONFIRMATION_LABEL}
            </p>
          </div>

          <Button
            type="button"
            onClick={() => setMobileSummaryOpen(true)}
            className="min-h-11 shrink-0 rounded-xl bg-primary px-3.5 text-xs font-bold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-hover motion-reduce:transition-none"
          >
            <ReceiptText className="size-4 text-gold" aria-hidden="true" />
            <span>View summary</span>
          </Button>
        </div>
      </div>

      {/* Mobile Summary Bottom Sheet */}
      <Sheet open={mobileSummaryOpen} onOpenChange={setMobileSummaryOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] overflow-y-auto rounded-t-2xl p-0"
        >
          <SheetHeader className="border-b border-border px-4 py-3 pr-12">
            <SheetTitle className="text-sm font-bold text-primary">
              Journey Summary
            </SheetTitle>
            <SheetDescription className="sr-only">
              Review your active custom Umrah selections and pricing status.
            </SheetDescription>
          </SheetHeader>
          <div className="p-4">
            <LiveSummaryCard
              embeddedInSheet
              headingLevel="h3"
              onClose={() => setMobileSummaryOpen(false)}
            />
          </div>
        </SheetContent>
      </Sheet>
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
