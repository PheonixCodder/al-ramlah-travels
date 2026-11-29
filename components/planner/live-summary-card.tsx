"use client"

import React, { useState } from "react"
import dynamic from "next/dynamic"
import {
  Calendar,
  Users,
  ShieldCheck,
  Plane,
  Building,
  Car,
  Compass,
  Sparkles,
  ArrowRight,
  Pencil,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { LIVE_RATE_CONFIRMATION_LABEL } from "@/lib/constants/brand"
import { formatCitySequence } from "@/lib/domain"
import { formatHotelDisplayName } from "@/lib/umrah/display-formatters"
import {
  usePlanner,
  type PlannerSubmissionPayload,
} from "./planner-context"
import { formatDisplayDate } from "./planner-date-picker"

const LeadCaptureDialog = dynamic(() =>
  import("./lead-capture-dialog").then((mod) => mod.LeadCaptureDialog)
)

export function LiveSummaryCard() {
  const {
    presetMode,
    pillars,
    hasCityLegs,
    dates,
    travellers,
    itinerary,
    flights,
    transport,
    ziyarat,
    derived,
    catalog,
    clientSubmissionId,
    activeStepId,
    goToStep,
  } = usePlanner()

  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const { isVisaOnly, visaCalc, leadVehicle } = derived
  const { hotels, departureCities, airlines } = catalog

  const depCity = departureCities.find(
    (c) => c.id === flights.departureCityId
  )
  const airline = airlines.find((a) => a.id === flights.preferredAirlineId)

  const activeSegments = transport.segments.filter(
    (s) => presetMode !== "transport_only" || s.enabled !== false
  )

  const includeAirportRouting = hasCityLegs || pillars.flights

  const submissionPayload: Omit<PlannerSubmissionPayload, "contact"> = {
    clientSubmissionId,
    presetMode,
    includeVisa: pillars.visa,
    includeFlights: pillars.flights,
    includeHotels: pillars.hotels,
    includeTransport: pillars.transport,
    includeZiyarat: pillars.ziyarat,
    passengers: {
      adults: travellers.adults,
      children: travellers.children,
      infants: travellers.infants,
    },
    ksaArrivalDate: dates.arrivalDate,
    ksaDepartureDate: dates.departureDate,
    citySequence: hasCityLegs ? itinerary.citySequence : undefined,
    entryAirport: includeAirportRouting ? itinerary.entryAirport : undefined,
    exitAirport: includeAirportRouting ? itinerary.exitAirport : undefined,
    departureCityId: pillars.flights
      ? flights.departureCityId || undefined
      : undefined,
    flightRouteType: pillars.flights ? flights.routeType : undefined,
    cabinClass: pillars.flights ? flights.cabinClass : undefined,
    preferredAirlineId: pillars.flights
      ? flights.preferredAirlineId || undefined
      : undefined,
    hotelStays: pillars.hotels
      ? itinerary.stays.map((s) => ({
          stayOrder: s.stayOrder,
          city: s.city,
          hotelId: s.hotelId,
          nights: s.nights,
          checkInDate: s.checkInDate,
          checkOutDate: s.checkOutDate,
          roomCategory: s.roomCategory,
          sharedRoomType: s.sharedRoomType,
          privateRoomAllocation: s.privateRoomAllocation,
          mealPlan: s.mealPlan ?? "room_only",
          includeBreakfast: s.includeBreakfast ?? false,
          includeLunch: s.includeLunch ?? false,
          includeDinner: s.includeDinner ?? false,
        }))
      : undefined,
    transportSegments: pillars.transport
      ? activeSegments.map((s, idx) => ({
          segmentOrder: idx + 1,
          sectorId: s.sectorId,
          serviceType: s.serviceType,
          vehicleId: s.vehicleId,
          pickupTime: s.serviceType === "private" ? s.pickupTime : undefined,
          scheduledDate: s.scheduledDate,
        }))
      : undefined,
    ziyaratScope: pillars.ziyarat ? ziyarat.scope : undefined,
    ziyaratVehicleId: pillars.ziyarat
      ? (pillars.transport && leadVehicle && leadVehicle.category !== "train"
          ? leadVehicle.id
          : ziyarat.fallbackVehicleId) || undefined
      : undefined,
    selectedZiyaratPlaceIds: pillars.ziyarat
      ? (ziyarat.selectedPlaceIds || []).filter((id) =>
          Boolean(id && typeof id === "string" && id.trim())
        )
      : undefined,
  }

  return (
    <>
      <Card className="sticky top-20 w-full rounded-2xl border border-gold-border/60 py-0 shadow-lg shadow-primary/5 ring-0">
        {/* Header */}
        <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border px-5 pt-5 pb-3">
          <div>
            <span className="text-xs font-semibold text-gold-text">
              Live Itinerary Card
            </span>
            <CardTitle className="text-base font-bold text-primary">
              {presetMode === "complete_umrah"
                ? "Complete Umrah Journey"
                : presetMode === "visa_only"
                  ? "Umrah Visa Only"
                  : presetMode === "flights_only"
                    ? "Flight Ticket Only"
                    : presetMode === "hotels_only"
                      ? "Courtyard Hotels"
                      : presetMode === "transport_only"
                        ? "VIP Transport Fleet"
                        : "Custom Package"}
            </CardTitle>
          </div>
          <span className="flex size-7 items-center justify-center rounded-full border border-gold-border bg-secondary text-gold-text">
            <Sparkles className="size-3.5" aria-hidden="true" />
          </span>
        </CardHeader>

        <CardContent className="p-5">
          {/* Travel Parameters Summary */}
          <div className="mb-4 flex flex-col gap-2 rounded-xl border border-border bg-secondary p-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Calendar
                  className="size-3 text-gold-text"
                  aria-hidden="true"
                />
                <span>Dates in KSA:</span>
              </span>
              <span className="text-right font-semibold text-foreground tabular-nums">
                {dates.totalKsaDays} Days ({formatDisplayDate(dates.arrivalDate)}{" "}
                → {formatDisplayDate(dates.departureDate)})
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Users className="size-3 text-gold-text" aria-hidden="true" />
                <span>Pilgrims:</span>
              </span>
              <span className="font-semibold text-foreground tabular-nums">
                {travellers.bedAndSeatCount} Beds/Seats (
                {travellers.totalPassportCount} Passports)
              </span>
            </div>

            {hasCityLegs && itinerary.citySequence && (
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Compass
                    className="size-3 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>Route:</span>
                </span>
                <span className="font-semibold text-foreground">
                  {formatCitySequence(itinerary.citySequence)}
                </span>
              </div>
            )}

            <div className="flex justify-end border-t border-border/60 pt-1.5">
              <Button
                type="button"
                variant="link"
                size="xs"
                onClick={() => goToStep("setup")}
                className="h-auto p-0 text-xs font-semibold text-gold-text hover:text-primary"
              >
                <Pencil className="size-3" aria-hidden="true" />
                <span>Edit Dates &amp; Pilgrims</span>
              </Button>
            </div>
          </div>

          {/* Itemized Summary Items */}
          <div className="mb-5 flex flex-col gap-2.5 text-xs">
            {pillars.visa && (
              <div className="flex items-start justify-between gap-2 border-b border-border pb-2">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck
                    className="size-3.5 text-primary"
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-foreground">
                    Umrah Visa
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-primary tabular-nums">
                    {travellers.totalPassportCount} Passports
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => goToStep("setup")}
                    aria-label="Edit Umrah Visa setup"
                    className="h-5 px-1.5 text-xs text-gold-text hover:text-primary"
                  >
                    Edit
                  </Button>
                </div>
              </div>
            )}

            {pillars.flights && (
              <div className="flex items-start justify-between gap-2 border-b border-border pb-2">
                <div className="flex items-center gap-1.5">
                  <Plane className="size-3.5 text-primary" aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-foreground">
                      Flights (
                      {flights.routeType === "direct" ? "Direct" : "1-Stop"})
                    </span>
                    <p className="text-xs text-muted-foreground">
                      From {depCity?.cityName ?? "Pakistan"} (
                      {flights.cabinClass})
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    {airline?.iataCode ?? "Best Rate"}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => goToStep("flights")}
                    aria-label="Edit Flights"
                    className="h-5 px-1.5 text-xs text-gold-text hover:text-primary"
                  >
                    Edit
                  </Button>
                </div>
              </div>
            )}

            {pillars.hotels && (
              <div className="flex flex-col gap-1 border-b border-border pb-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Building
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-foreground tabular-nums">
                      Courtyard Hotels ({itinerary.stays.length} Leg
                      {itinerary.stays.length > 1 ? "s" : ""})
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => goToStep("hotels")}
                    aria-label="Edit Hotels"
                    className="h-5 px-1.5 text-xs text-gold-text hover:text-primary"
                  >
                    Edit
                  </Button>
                </div>
                {itinerary.stays.map((stay) => {
                  const hotel = hotels.find((h) => h.id === stay.hotelId)
                  return (
                    <div
                      key={stay.stayOrder}
                      className="flex items-center justify-between gap-2 pl-5 text-xs text-muted-foreground"
                    >
                      <span className="max-w-[170px] truncate tabular-nums">
                        {stay.stayOrder}.{" "}
                        {hotel?.name
                          ? formatHotelDisplayName(hotel.name)
                          : stay.city.toUpperCase()}{" "}
                        ({stay.nights}n)
                      </span>
                      <span className="font-medium text-primary capitalize">
                        {stay.roomCategory === "private" ? "Private" : "Shared"}
                        , {(stay.mealPlan ?? "room_only").replace("_", " ")}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}

            {pillars.transport && (
              <div className="flex items-start justify-between gap-2 border-b border-border pb-2">
                <div className="flex items-center gap-1.5">
                  <Car className="size-3.5 text-primary" aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-foreground">
                      Ground Transport Fleet
                    </span>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {activeSegments.length} Point-to-Point Leg
                      {activeSegments.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-primary">
                    {leadVehicle?.name ?? "Private Fleet"}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => goToStep("transport")}
                    aria-label="Edit Transport"
                    className="h-5 px-1.5 text-xs text-gold-text hover:text-primary"
                  >
                    Edit
                  </Button>
                </div>
              </div>
            )}

            {pillars.ziyarat && (
              <div className="flex items-start justify-between gap-2 border-b border-border pb-2">
                <div className="flex items-center gap-1.5">
                  <Compass
                    className="size-3.5 text-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="font-semibold text-foreground">
                      Sacred Historical Ziyarat
                    </span>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {ziyarat.selectedPlaceIds.length} Sanctuary{" "}
                      {ziyarat.selectedPlaceIds.length === 1
                        ? "Site"
                        : "Sites"}{" "}
                      Selected
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-primary">
                    {ziyarat.scope === "both"
                      ? "Makkah & Madinah"
                      : ziyarat.scope === "makkah_only"
                        ? "Makkah"
                        : "Madinah"}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => goToStep("ziyarat")}
                    aria-label="Edit Ziyarat"
                    className="h-5 px-1.5 text-xs text-gold-text hover:text-primary"
                  >
                    Edit
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Pricing Display Box (Business Invariant #2) */}
          <div className="mb-5 rounded-xl border border-border bg-secondary p-4 text-center">
            {isVisaOnly ? (
              <div>
                <span className="text-xs font-semibold text-gold-text">
                  Guaranteed Fixed Total (PKR)
                </span>
                <div className="my-1 font-mono text-2xl font-extrabold text-primary tabular-nums sm:text-3xl">
                  PKR {visaCalc.totalVisaCostPkr.toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {travellers.totalPassportCount} &times; PKR{" "}
                  {visaCalc.pricePerPassportPkr.toLocaleString()} (Includes Visa
                  &amp; Medical Insurance)
                </p>
              </div>
            ) : (
              <div>
                <Badge className="bg-primary px-3 py-1 text-xs font-bold text-gold shadow-xs">
                  <Sparkles className="size-3 text-gold" aria-hidden="true" />
                  <span>{LIVE_RATE_CONFIRMATION_LABEL}</span>
                </Badge>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Airline seats, hotel courtyard rooms, and private fleet
                  tariffs fluctuate dynamically. Our quoting desk locks in
                  wholesale rates within 24 hours without hidden charges.
                </p>
              </div>
            )}
          </div>

          {/* Action Button */}
          <Button
            type="button"
            size="lg"
            onClick={() => {
              if (activeStepId !== "review") {
                goToStep("review")
              } else {
                const formElem = document.getElementById("lead-contact-form")
                if (formElem) {
                  formElem.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                  })
                  const inputElem = document.getElementById("lead-full-name")
                  inputElem?.focus()
                } else {
                  setIsDialogOpen(true)
                }
              }
            }}
            className="group h-auto w-full rounded-xl bg-primary px-4 py-3 text-xs font-bold whitespace-nowrap text-primary-foreground shadow-md shadow-primary/20 transition-colors hover:bg-primary-hover motion-reduce:transition-none sm:text-sm"
          >
            <span>
              {activeStepId !== "review"
                ? isVisaOnly
                  ? "Proceed to Review & Confirm"
                  : "Proceed to Review & Submit"
                : isVisaOnly
                  ? "Confirm Visa Booking"
                  : "Request Official Quote"}
            </span>
            <ArrowRight
              className="size-4 text-gold transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </Button>

          <div className="mt-2.5 text-center text-xs text-muted-foreground">
            <span>No online payment required to request a quote</span>
          </div>
        </CardContent>
      </Card>

      {isDialogOpen && (
        <LeadCaptureDialog
          isOpen={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          payload={submissionPayload}
          isVisaOnly={isVisaOnly}
          calculatedVisaTotalPkr={visaCalc.totalVisaCostPkr}
        />
      )}
    </>
  )
}
