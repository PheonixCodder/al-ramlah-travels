"use client"

import React, { useRef, useState } from "react"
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
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  Loader2,
  AlertCircle,
  Search,
  Pencil,
  RotateCcw,
  Check,
} from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  submitCustomApplication,
  type CustomApplicationResult,
} from "@/app/actions/applications"
import { LIVE_RATE_CONFIRMATION_LABEL } from "@/lib/constants/brand"
import { formatCitySequence } from "@/lib/domain"
import { trackPublicEvent } from "@/lib/observability/analytics-events"
import { readStoredAttribution } from "@/lib/seo/utm"
import {
  usePlanner,
  type StayConfig,
  type PlannerSubmissionPayload,
} from "./planner-context"
import { formatDisplayDate } from "./planner-date-picker"

function formatPickupTime(time?: string): string {
  if (!time) return "10:00 AM"
  const [hStr, mStr] = time.split(":")
  if (!hStr || !mStr) return time
  const h = parseInt(hStr, 10)
  if (isNaN(h)) return time
  const ampm = h >= 12 ? "PM" : "AM"
  const h12 = h % 12 === 0 ? 12 : h % 12
  const paddedH12 = h12 < 10 ? `0${h12}` : `${h12}`
  return `${paddedH12}:${mStr} ${ampm}`
}

function formatRoomAllocationLabel(stay: StayConfig): string {
  if (stay.roomCategory === "private") {
    const parts: string[] = []
    const alloc = stay.privateRoomAllocation || {
      double: 0,
      triple: 0,
      quad: 0,
    }
    if (alloc.quad > 0) {
      parts.push(`${alloc.quad} Quad${alloc.quad > 1 ? "s" : ""}`)
    }
    if (alloc.triple > 0) {
      parts.push(`${alloc.triple} Triple${alloc.triple > 1 ? "s" : ""}`)
    }
    if (alloc.double > 0) {
      parts.push(`${alloc.double} Double${alloc.double > 1 ? "s" : ""}`)
    }
    const label = parts.join(" + ")
    return label ? `${label} (Private)` : "Private Room"
  }

  if (stay.sharedRoomType) {
    const title =
      stay.sharedRoomType === "sharing"
        ? "Shared"
        : stay.sharedRoomType.charAt(0).toUpperCase() +
          stay.sharedRoomType.slice(1)
    return `${title} Room Beds`
  }
  return "Shared Room Beds"
}

function formatZiyaratScope(scope: string): string {
  if (scope === "both") return "Makkah & Madinah"
  if (scope === "makkah_only") return "Makkah Only"
  if (scope === "madinah_only") return "Madinah Only"
  return scope.replace("_", " ")
}

export function ReviewAndSubmitStep() {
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
    contactDraft,
    updateContactDraft,
    clientSubmissionId,
    resetSubmissionSession,
    togglePillar,
    goToStep,
  } = usePlanner()

  const { isVisaOnly, visaCalc, leadVehicle } = derived
  const {
    hotels,
    departureCities,
    airlines,
    transportSectors,
    vehicles,
    ziyaratPlaces,
  } = catalog

  const depCity = departureCities.find((c) => c.id === flights.departureCityId)
  const airline = airlines.find((a) => a.id === flights.preferredAirlineId)

  const [honeypot, setHoneypot] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [result, setResult] = useState<CustomApplicationResult | null>(null)
  const [copied, setCopied] = useState(false)
  const [visaBrnConfirmed, setVisaBrnConfirmed] = useState(false)
  const inFlightRef = useRef(false)
  const errorAlertRef = useRef<HTMLDivElement>(null)

  const requiresVisaBrnQualification =
    presetMode === "visa_only" || (pillars.visa && !pillars.hotels)

  const activeSegments = transport.segments.filter(
    (s) => presetMode !== "transport_only" || s.enabled !== false
  )

  const missingHotelStays = pillars.hotels
    ? itinerary.stays.filter((s) => !s.hotelId)
    : []
  const hasMissingHotels =
    pillars.hotels &&
    (itinerary.stays.length === 0 || missingHotelStays.length > 0)
  const hasMissingTransport =
    pillars.transport &&
    (activeSegments.length === 0 || activeSegments.some((s) => !s.vehicleId))
  const hasIncompleteRequiredSteps = hasMissingHotels || hasMissingTransport

  const roadVehicles = vehicles.filter(
    (v) => v.category !== "train" && (v.isActive === undefined || v.isActive)
  )
  const ziyaratVehicle =
    pillars.transport && leadVehicle && leadVehicle.category !== "train"
      ? leadVehicle
      : ziyarat.fallbackVehicleId
        ? roadVehicles.find((v) => v.id === ziyarat.fallbackVehicleId)
        : undefined

  const selectedLandmarks = ziyaratPlaces.filter((p) =>
    ziyarat.selectedPlaceIds.includes(p.id)
  )

  const includeAirportRouting = hasCityLegs || pillars.flights

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (inFlightRef.current || isLoading) return
    if (hasMissingHotels || hasMissingTransport) {
      const missingParts: string[] = []
      if (hasMissingHotels) missingParts.push("hotel stay selection")
      if (hasMissingTransport) missingParts.push("ground transport vehicle")
      setError(
        `Please select your ${missingParts.join(" and ")} before submitting your inquiry.`
      )
      if (typeof window !== "undefined") {
        window.requestAnimationFrame(() => {
          errorAlertRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          })
          errorAlertRef.current?.focus()
        })
      }
      return
    }
    if (requiresVisaBrnQualification && !visaBrnConfirmed) {
      setError(
        "Please confirm qualifying residency/visa eligibility or a pre-arranged Nusuk-verified hotel BRN before submitting a visa-only request, or switch to Visa + Hotels."
      )
      if (typeof window !== "undefined") {
        window.requestAnimationFrame(() => {
          errorAlertRef.current?.focus()
        })
      }
      return
    }
    inFlightRef.current = true
    setError(null)
    setFieldErrors({})
    setIsLoading(true)

    try {
      const fullPayload: PlannerSubmissionPayload = {
        clientSubmissionId,
        honeypot,
        attribution: readStoredAttribution(),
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
        entryAirport: includeAirportRouting
          ? itinerary.entryAirport
          : undefined,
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
              pickupTime:
                s.serviceType === "private" ? s.pickupTime : undefined,
              scheduledDate: s.scheduledDate,
            }))
          : undefined,
        ziyaratScope: pillars.ziyarat ? ziyarat.scope : undefined,
        ziyaratVehicleId: pillars.ziyarat
          ? (pillars.transport &&
            leadVehicle &&
            leadVehicle.category !== "train"
              ? leadVehicle.id
              : ziyarat.fallbackVehicleId) || undefined
          : undefined,
        selectedZiyaratPlaceIds: pillars.ziyarat
          ? (ziyarat.selectedPlaceIds || []).filter((id) =>
              Boolean(id && typeof id === "string" && id.trim())
            )
          : undefined,
        contact: {
          customerName: contactDraft.customerName.trim(),
          customerPhone: contactDraft.customerPhone.trim(),
          customerWhatsapp: (contactDraft.sameAsPhone
            ? contactDraft.customerPhone
            : contactDraft.customerWhatsapp
          ).trim(),
          customerCity: contactDraft.customerCity.trim(),
          customerEmail: contactDraft.customerEmail.trim() || undefined,
          specialRequests: contactDraft.specialRequests.trim() || undefined,
        },
      }

      const res = await submitCustomApplication(fullPayload)
      if (res.success) {
        trackPublicEvent("custom_builder_submitted", {
          preset_mode: presetMode,
          total_ksa_days: dates.totalKsaDays,
          adults: travellers.adults,
          children: travellers.children,
          infants: travellers.infants,
          include_visa: pillars.visa,
          include_flights: pillars.flights,
          include_hotels: pillars.hotels,
          include_transport: pillars.transport,
          include_ziyarat: pillars.ziyarat,
        })
        setResult(res)
        if (typeof window !== "undefined") {
          document
            .getElementById("custom-journey")
            ?.scrollIntoView({ behavior: "smooth", block: "start" })
        }
      } else {
        setError(res.error || "Failed to submit request. Please check inputs.")
        if (res.fieldErrors) {
          setFieldErrors(res.fieldErrors)
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Submission failed.")
    } finally {
      inFlightRef.current = false
      setIsLoading(false)
    }
  }

  const handleCopyRef = () => {
    if (result?.referenceNumber) {
      navigator.clipboard.writeText(result.referenceNumber)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleTrackStatus = () => {
    const refCode = result?.referenceNumber ?? ""
    const element = document.getElementById("track-status")
    if (element) {
      if (refCode && typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("alramlah:prefill-tracker", {
            detail: { referenceNumber: refCode },
          })
        )
      }
      element.scrollIntoView({ behavior: "smooth" })
      return
    }
    const targetUrl = refCode
      ? `/track?trackRef=${encodeURIComponent(refCode)}`
      : "/track"
    if (typeof window !== "undefined") {
      window.location.assign(targetUrl)
    }
  }

  // ==========================================
  // VIEW A: SUBMISSION SUCCESS SCREEN
  // ==========================================
  if (result?.success) {
    return (
      <Card className="w-full rounded-2xl border border-gold-border py-0 shadow-md ring-0">
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-status-success-bg text-status-success shadow-xs">
              <CheckCircle2 className="size-9" aria-hidden="true" />
            </div>

            <h2 className="font-heading text-2xl font-extrabold text-primary sm:text-3xl">
              Alhamdulillah! Inquiry Dispatched Successfully
            </h2>
            <p className="mt-2 max-w-lg text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Your customized pilgrimage inquiry has been registered with our
              senior quoting desk. A dedicated Haramain specialist will prepare
              and confirm your official quote.
            </p>

            {/* Reference Number Card */}
            <div className="mt-6 flex w-full max-w-md flex-col items-center justify-center rounded-2xl border border-gold-border/60 bg-secondary p-5 shadow-xs">
              <span className="text-xs font-bold text-gold-text">
                Official Reference Code
              </span>
              <div className="mt-1.5 flex items-center gap-3">
                <span className="font-mono text-2xl font-black tracking-wider text-primary tabular-nums sm:text-3xl">
                  {result.referenceNumber}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={handleCopyRef}
                  className="bg-card text-muted-foreground hover:bg-muted hover:text-primary"
                  title="Copy reference code"
                  aria-label="Copy reference code"
                >
                  <Copy className="size-4" aria-hidden="true" />
                </Button>
              </div>
              {copied && (
                <span className="mt-1 text-xs font-semibold text-status-success">
                  Copied to clipboard!
                </span>
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                Save this reference number to track your application status live
                on this website.
              </p>
            </div>

            {/* Pricing Confirmation if Visa Only */}
            {result.isVisaOnly && result.calculatedVisaTotalPkr && (
              <div className="mt-4 w-full max-w-md rounded-xl border border-border bg-secondary p-4 text-center tabular-nums">
                <span className="text-xs text-muted-foreground">
                  Locked Total (PKR):
                </span>
                <div className="my-0.5 font-mono text-xl font-black text-primary sm:text-2xl">
                  PKR {result.calculatedVisaTotalPkr.toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">
                  {travellers.totalPassportCount} Passports,{" "}
                  {result.totalKsaDays} Days in KSA,{" "}
                  {result.calculatedVisaTier?.replace("_", " ").toUpperCase()}
                </p>
              </div>
            )}

            {/* Action CTAs */}
            <div className="mt-6 flex w-full max-w-md flex-col gap-3">
              {result.whatsappUrl && (
                <Button
                  size="lg"
                  nativeButton={false}
                  render={
                    <a
                      href={result.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-wa-surface="custom_builder_success"
                    />
                  }
                  className="h-auto w-full rounded-xl bg-primary px-5 py-3.5 text-xs font-bold whitespace-nowrap text-primary-foreground shadow-md shadow-primary/20 transition-colors hover:bg-primary-hover motion-reduce:transition-none sm:text-sm"
                >
                  <MessageCircle
                    className="size-4 text-gold"
                    aria-hidden="true"
                  />
                  <span>Send Itinerary to WhatsApp Concierge</span>
                  <ExternalLink
                    className="size-3.5 text-gold"
                    aria-hidden="true"
                  />
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handleTrackStatus}
                className="h-auto w-full rounded-xl border-border bg-secondary px-5 py-3 text-xs font-semibold whitespace-nowrap text-foreground transition-colors hover:bg-card motion-reduce:transition-none sm:text-sm"
              >
                <Search className="size-4 text-gold-text" aria-hidden="true" />
                <span>Track Application Status Live</span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setResult(null)
                  resetSubmissionSession()
                  goToStep("setup")
                }}
                className="mt-2 gap-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground hover:text-primary"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Configure another custom pilgrimage</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  // ==========================================
  // VIEW B: REVIEW RECAP & CONTACT FORM
  // ==========================================
  return (
    <div className="flex w-full flex-col gap-5">
      {/* CARD 1: Review Your Journey Summary Card */}
      <Card className="w-full rounded-2xl border border-border py-0 shadow-xs ring-0">
        <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border px-5 pt-5 pb-3 sm:px-6 sm:pt-6">
          <div>
            <h3 className="font-heading text-base leading-snug font-bold text-primary sm:text-lg">
              Review Your Configured Pilgrimage
            </h3>
            <CardDescription className="text-xs leading-snug">
              Verify your travel dates, pilgrims, and selected services before
              submitting
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => goToStep("setup")}
            className="gap-1 border-border bg-secondary px-2.5 text-xs font-semibold whitespace-nowrap text-gold-text hover:bg-muted"
          >
            <Pencil className="size-3" aria-hidden="true" />
            <span>Edit Setup</span>
          </Button>
        </CardHeader>

        <CardContent className="p-5 sm:p-6">
          {/* Top 2-Column Overview Strip: Travel Window & Pilgrims */}
          <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl border border-border bg-secondary p-3.5">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-gold-border/50 bg-card text-gold-text">
                <Calendar className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-gold-text tabular-nums">
                    Travel Window ({dates.totalKsaDays} Days in KSA)
                  </span>
                  {includeAirportRouting && (
                    <Badge
                      variant="outline"
                      className="border-border bg-card px-2 py-0.5 text-xs font-bold text-primary"
                    >
                      {hasCityLegs && itinerary.citySequence
                        ? `${formatCitySequence(itinerary.citySequence)}, `
                        : ""}
                      Entry: {itinerary.entryAirport}, Exit:{" "}
                      {itinerary.exitAirport}
                    </Badge>
                  )}
                </div>
                <p className="mt-0.5 text-xs font-bold text-foreground tabular-nums sm:text-sm">
                  {formatDisplayDate(dates.arrivalDate)} →{" "}
                  {formatDisplayDate(dates.departureDate)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-border bg-secondary p-3.5">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-gold-border/50 bg-card text-gold-text">
                <Users className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-gold-text">
                    Pilgrim Count
                  </span>
                  <Badge
                    variant="outline"
                    className="border-border bg-card px-2 py-0.5 text-xs font-bold text-primary tabular-nums"
                  >
                    {travellers.bedAndSeatCount} Beds &amp; Seats,{" "}
                    {travellers.totalPassportCount} Passports
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs font-bold text-foreground tabular-nums sm:text-sm">
                  {travellers.adults} Adults
                  {travellers.children > 0
                    ? `, ${travellers.children} Children`
                    : ""}
                  {travellers.infants > 0
                    ? `, ${travellers.infants} Infants`
                    : ""}
                </p>
              </div>
            </div>
          </div>

          {/* Itemized Active Service Pillar Sections */}
          <div className="flex flex-col gap-3">
            {pillars.visa && (
              <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/60 p-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-card text-primary">
                    <ShieldCheck className="size-4.5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-xs font-bold text-foreground">
                        Umrah Visa Processing
                      </h4>
                      <Badge
                        variant="outline"
                        className="border-border bg-card px-2 py-0 text-xs font-semibold text-gold-text"
                      >
                        {dates.totalKsaDays <= 30
                          ? "Short-Term (≤30 Days)"
                          : "Long-Term (>30 Days)"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      {travellers.totalPassportCount}{" "}
                      {travellers.totalPassportCount === 1
                        ? "Passport"
                        : "Passports"}
                      , Comprehensive Medical Health Insurance Included
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  {isVisaOnly ? (
                    <span className="text-xs font-extrabold text-primary tabular-nums sm:text-sm">
                      PKR {visaCalc.totalVisaCostPkr.toLocaleString()}
                    </span>
                  ) : (
                    <Badge className="bg-status-success-bg px-2.5 py-0.5 text-xs font-semibold text-status-success">
                      <Check
                        className="size-2.5 stroke-[3]"
                        aria-hidden="true"
                      />
                      <span>Included</span>
                    </Badge>
                  )}
                </div>
              </div>
            )}

            {pillars.flights && (
              <div className="flex flex-col gap-2 rounded-xl border border-border bg-secondary/60 p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-card text-primary">
                      <Plane className="size-4.5" aria-hidden="true" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-foreground">
                        Return Airfare
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        From {depCity?.cityName ?? "Pakistan"} (
                        {depCity?.airportCode ?? "PAK"}) →{" "}
                        {itinerary.entryAirport === "JED"
                          ? "Jeddah (JED)"
                          : "Madinah (MED)"}
                        , Return from{" "}
                        {itinerary.exitAirport === "JED"
                          ? "Jeddah (JED)"
                          : "Madinah (MED)"}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => goToStep("flights")}
                    className="shrink-0 gap-1 text-xs font-semibold text-gold-text hover:text-primary"
                  >
                    <span>Edit</span>
                    <Pencil className="size-3" aria-hidden="true" />
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-2 pl-0 sm:pl-12">
                  <Badge
                    variant="outline"
                    className="border-border bg-card px-2.5 py-0.5 text-xs font-bold text-primary"
                  >
                    {flights.routeType === "direct"
                      ? "Direct Flight"
                      : "1-Stop Flight"}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="border-border bg-card px-2.5 py-0.5 text-xs font-bold text-gold-text"
                  >
                    {flights.cabinClass === "business"
                      ? "Business Class"
                      : "Economy Class"}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="border-border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
                  >
                    {airline?.name ?? "Any Airline (Best Available)"}
                  </Badge>
                </div>
              </div>
            )}

            {pillars.hotels && (
              <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-secondary/60 p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-card text-primary">
                      <Building className="size-4.5" aria-hidden="true" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-foreground tabular-nums">
                        Haramain Hotels ({itinerary.stays.length}{" "}
                        {itinerary.stays.length === 1 ? "Stay" : "Stays"})
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        Selected courtyard accommodations in the two Holy Cities
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => goToStep("hotels")}
                    className="shrink-0 gap-1 text-xs font-semibold text-gold-text hover:text-primary"
                  >
                    <span>Edit</span>
                    <Pencil className="size-3" aria-hidden="true" />
                  </Button>
                </div>

                <div className="flex flex-col gap-2 pl-0 sm:pl-12">
                  {hasMissingHotels && (
                    <div
                      role="status"
                      className="flex flex-col justify-between gap-2.5 rounded-xl border border-status-warning-border bg-status-warning-bg p-3 text-xs sm:flex-row sm:items-center"
                    >
                      <span className="font-medium text-foreground">
                        {itinerary.stays.length === 0
                          ? "No hotel stay configured yet."
                          : `Please select a hotel for ${missingHotelStays
                              .map((s) =>
                                s.city === "makkah" ? "Makkah" : "Madinah"
                              )
                              .join(" and ")} before submitting.`}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => goToStep("hotels")}
                        className="shrink-0 self-start border-gold-border bg-card text-xs font-bold whitespace-nowrap text-primary hover:bg-secondary sm:self-auto"
                      >
                        Select Hotels
                      </Button>
                    </div>
                  )}

                  {itinerary.stays.map((stay) => {
                    const hotel = stay.hotelId
                      ? hotels.find((h) => h.id === stay.hotelId)
                      : undefined
                    const roomLabel = formatRoomAllocationLabel(stay)
                    const cityName =
                      stay.city === "makkah" ? "Makkah" : "Madinah"

                    return (
                      <div
                        key={stay.stayOrder}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-border bg-card p-3 text-xs text-foreground shadow-2xs sm:flex-row sm:items-center"
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-gold-border/50 bg-secondary text-xs font-bold text-gold-text tabular-nums">
                            {stay.stayOrder}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-primary">
                                {cityName}:{" "}
                                {hotel ? (
                                  hotel.name
                                ) : (
                                  <span className="font-semibold text-status-warning">
                                    Not selected yet
                                  </span>
                                )}
                              </span>
                              {hotel &&
                                typeof hotel.starRating === "number" &&
                                hotel.starRating >= 1 && (
                                  <Badge
                                    variant="outline"
                                    className="border-gold-border/40 bg-secondary px-1.5 py-0 text-xs font-bold text-gold-text"
                                  >
                                    {hotel.starRating}-Star
                                  </Badge>
                                )}
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                              {stay.nights}{" "}
                              {stay.nights === 1 ? "Night" : "Nights"} (
                              {formatDisplayDate(stay.checkInDate)} →{" "}
                              {formatDisplayDate(stay.checkOutDate)})
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 self-start pl-7 sm:self-auto sm:pl-0">
                          <Badge
                            variant="outline"
                            className="border-gold-border/50 bg-secondary px-2 py-0.5 text-xs font-semibold text-primary"
                          >
                            {roomLabel}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="border-border bg-card px-2 py-0.5 text-xs font-semibold text-gold-text capitalize"
                          >
                            {(stay.mealPlan ?? "room_only").replace("_", " ")}
                          </Badge>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {pillars.transport && (
              <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-secondary/60 p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-card text-primary">
                      <Car className="size-4.5" aria-hidden="true" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-foreground tabular-nums">
                        Ground Transport ({activeSegments.length}{" "}
                        {activeSegments.length === 1 ? "Transfer" : "Transfers"}
                        )
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        Point-to-point intercity and airport transfers across
                        the Kingdom
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => goToStep("transport")}
                    className="shrink-0 gap-1 text-xs font-semibold text-gold-text hover:text-primary"
                  >
                    <span>Edit</span>
                    <Pencil className="size-3" aria-hidden="true" />
                  </Button>
                </div>

                <div className="flex flex-col gap-2 pl-0 sm:pl-12">
                  {hasMissingTransport && (
                    <div
                      role="status"
                      className="flex flex-col justify-between gap-2.5 rounded-xl border border-status-warning-border bg-status-warning-bg p-3 text-xs sm:flex-row sm:items-center"
                    >
                      <span className="font-medium text-foreground">
                        {activeSegments.length === 0
                          ? "No ground transport transfer legs selected yet."
                          : "Please select a vehicle for your transfer leg(s) before submitting."}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => goToStep("transport")}
                        className="shrink-0 self-start border-gold-border bg-card text-xs font-bold whitespace-nowrap text-primary hover:bg-secondary sm:self-auto"
                      >
                        Select Transport
                      </Button>
                    </div>
                  )}

                  {activeSegments.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Not selected yet
                    </p>
                  ) : (
                    activeSegments.map((seg, idx) => {
                      const sector = transportSectors.find(
                        (s) => s.id === seg.sectorId
                      )
                      const veh = seg.vehicleId
                        ? vehicles.find((v) => v.id === seg.vehicleId)
                        : undefined
                      const isPrivate = seg.serviceType === "private"

                      return (
                        <div
                          key={`${seg.segmentOrder}-${seg.sectorId}-${idx}`}
                          className="flex flex-col justify-between gap-2 rounded-xl border border-border bg-card p-3 text-xs text-foreground shadow-2xs sm:flex-row sm:items-center"
                        >
                          <div className="flex items-start gap-2.5">
                            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-gold-border/50 bg-secondary text-xs font-bold text-gold-text tabular-nums">
                              {idx + 1}
                            </span>
                            <div>
                              <span className="font-bold text-primary">
                                {sector?.label ?? "Transfer Sector"}
                              </span>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground tabular-nums">
                                <span>
                                  {formatDisplayDate(seg.scheduledDate)}
                                </span>
                                <span
                                  className={
                                    veh
                                      ? "font-medium text-foreground"
                                      : "font-semibold text-status-warning"
                                  }
                                >
                                  {veh?.name ?? "Not selected yet"}
                                </span>
                                <span className="font-semibold text-gold-text">
                                  {isPrivate
                                    ? formatPickupTime(seg.pickupTime)
                                    : "Fixed Schedule"}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="self-start pl-7 sm:self-auto sm:pl-0">
                            <Badge
                              variant="outline"
                              className="border-gold-border/50 bg-secondary px-2 py-0.5 text-xs font-semibold text-gold-text"
                            >
                              {isPrivate
                                ? "Private Fleet"
                                : "Shared Coach / Rail"}
                            </Badge>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )}

            {pillars.ziyarat && (
              <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-secondary/60 p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-card text-primary">
                      <Compass className="size-4.5" aria-hidden="true" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-foreground tabular-nums">
                        Sacred Historical Ziyarat (
                        {ziyarat.selectedPlaceIds.length === 0
                          ? "Not selected yet"
                          : `${ziyarat.selectedPlaceIds.length} ${
                              ziyarat.selectedPlaceIds.length === 1
                                ? "Site"
                                : "Sites"
                            }`}
                        )
                      </h4>
                      <p className="text-xs leading-snug text-muted-foreground">
                        Scope:{" "}
                        <strong className="text-primary">
                          {formatZiyaratScope(ziyarat.scope)}
                        </strong>{" "}
                        | Dedicated Vehicle:{" "}
                        <strong
                          className={
                            ziyaratVehicle
                              ? "text-primary"
                              : "text-muted-foreground"
                          }
                        >
                          {ziyaratVehicle?.name ?? "Not selected yet"}
                        </strong>
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => goToStep("ziyarat")}
                    className="shrink-0 gap-1 text-xs font-semibold text-gold-text hover:text-primary"
                  >
                    <span>Edit</span>
                    <Pencil className="size-3" aria-hidden="true" />
                  </Button>
                </div>

                {selectedLandmarks.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1 pl-0 sm:pl-12">
                    {selectedLandmarks.map((place) => (
                      <Badge
                        key={place.id}
                        variant="outline"
                        className="gap-1 border-border bg-card px-2.5 py-0.5 text-xs font-medium text-primary"
                      >
                        <span className="size-1 rounded-full bg-gold" />
                        <span>{place.name}</span>
                        <span className="font-semibold text-gold-text">
                          ({place.city === "makkah" ? "Makkah" : "Madinah"})
                        </span>
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="pl-0 text-xs text-muted-foreground sm:pl-12">
                    Landmarks: Not selected yet
                  </p>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* CARD 2: Pilgrim Contact Details & Submit Card */}
      <Card
        id="lead-contact-form"
        className="w-full rounded-2xl border border-gold-border py-0 shadow-md ring-0"
      >
        <CardHeader className="px-5 pt-5 pb-3 sm:px-6 sm:pt-6">
          <h3 className="font-heading text-base leading-snug font-bold text-primary sm:text-lg">
            {isVisaOnly
              ? "Confirm Visa Applicant Information"
              : "Your Contact Details"}
          </h3>
          <CardDescription className="text-xs leading-snug">
            Enter your contact information to receive your official quotation on
            WhatsApp and email.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 pt-1 sm:p-6 sm:pt-1">
          {error && (
            <Alert
              ref={errorAlertRef}
              tabIndex={-1}
              role="alert"
              variant="destructive"
              className="mb-4 rounded-xl border-status-danger-border bg-status-danger-bg p-3 text-status-danger focus:outline-none"
            >
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription className="text-xs leading-snug text-status-danger">
                {error}
              </AlertDescription>
            </Alert>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
            noValidate
          >
            {/* Hidden Anti-Spam Honeypot (T-055) */}
            <div aria-hidden="true" className="sr-only">
              <label htmlFor="lead-website-hp">Website</label>
              <input
                id="lead-website-hp"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            {/* Row 1: Full Name * and Phone / WhatsApp * side-by-side */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                data-invalid={
                  Boolean(fieldErrors["contact.customerName"]) || undefined
                }
                className="gap-1"
              >
                <FieldLabel
                  htmlFor="lead-full-name"
                  className="text-xs font-semibold text-foreground"
                >
                  Lead Pilgrim Full Name *
                </FieldLabel>
                <Input
                  id="lead-full-name"
                  type="text"
                  required
                  aria-invalid={Boolean(fieldErrors["contact.customerName"])}
                  aria-describedby={
                    fieldErrors["contact.customerName"]
                      ? "lead-err-name"
                      : undefined
                  }
                  placeholder="e.g. Muhammad Usman Farooq"
                  value={contactDraft.customerName}
                  onChange={(e) =>
                    updateContactDraft({ customerName: e.target.value })
                  }
                  className="h-10 rounded-xl border-border bg-secondary px-3.5 text-xs font-medium text-foreground focus-visible:border-gold-border focus-visible:bg-card sm:text-sm"
                />
                {fieldErrors["contact.customerName"] && (
                  <FieldError id="lead-err-name" className="text-xs">
                    {fieldErrors["contact.customerName"]}
                  </FieldError>
                )}
              </Field>

              <Field
                data-invalid={
                  Boolean(fieldErrors["contact.customerPhone"]) || undefined
                }
                className="gap-1"
              >
                <FieldLabel
                  htmlFor="lead-phone"
                  className="text-xs font-semibold text-foreground"
                >
                  Phone / WhatsApp Number *
                </FieldLabel>
                <Input
                  id="lead-phone"
                  type="tel"
                  required
                  aria-invalid={Boolean(fieldErrors["contact.customerPhone"])}
                  aria-describedby={
                    fieldErrors["contact.customerPhone"]
                      ? "lead-err-phone"
                      : undefined
                  }
                  placeholder="0327 4029701 or +44 7700 900123"
                  value={contactDraft.customerPhone}
                  onChange={(e) =>
                    updateContactDraft({ customerPhone: e.target.value })
                  }
                  className="h-10 rounded-xl border-border bg-secondary px-3.5 text-xs font-medium text-foreground focus-visible:border-gold-border focus-visible:bg-card sm:text-sm"
                />
                {fieldErrors["contact.customerPhone"] && (
                  <FieldError id="lead-err-phone" className="text-xs">
                    {fieldErrors["contact.customerPhone"]}
                  </FieldError>
                )}
              </Field>
            </div>

            {/* Row 2: City of Residence * and Email Address (Optional) side-by-side */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                data-invalid={
                  Boolean(fieldErrors["contact.customerCity"]) || undefined
                }
                className="gap-1"
              >
                <FieldLabel
                  htmlFor="lead-city"
                  className="text-xs font-semibold text-foreground"
                >
                  City of Residence *
                </FieldLabel>
                <Input
                  id="lead-city"
                  type="text"
                  required
                  aria-invalid={Boolean(fieldErrors["contact.customerCity"])}
                  aria-describedby={
                    fieldErrors["contact.customerCity"]
                      ? "lead-err-city"
                      : undefined
                  }
                  placeholder="e.g. Lahore / Islamabad / London / Dubai"
                  value={contactDraft.customerCity}
                  onChange={(e) =>
                    updateContactDraft({
                      cityTouched: true,
                      customerCity: e.target.value,
                    })
                  }
                  className="h-10 rounded-xl border-border bg-secondary px-3.5 text-xs font-medium text-foreground focus-visible:border-gold-border focus-visible:bg-card sm:text-sm"
                />
                {fieldErrors["contact.customerCity"] && (
                  <FieldError id="lead-err-city" className="text-xs">
                    {fieldErrors["contact.customerCity"]}
                  </FieldError>
                )}
              </Field>

              <Field
                data-invalid={
                  Boolean(fieldErrors["contact.customerEmail"]) || undefined
                }
                className="gap-1"
              >
                <FieldLabel
                  htmlFor="lead-email"
                  className="text-xs font-semibold text-foreground"
                >
                  Email Address (Optional)
                </FieldLabel>
                <Input
                  id="lead-email"
                  type="email"
                  aria-invalid={Boolean(fieldErrors["contact.customerEmail"])}
                  aria-describedby={
                    fieldErrors["contact.customerEmail"]
                      ? "lead-err-email"
                      : undefined
                  }
                  placeholder="name@example.com"
                  value={contactDraft.customerEmail}
                  onChange={(e) =>
                    updateContactDraft({ customerEmail: e.target.value })
                  }
                  className="h-10 rounded-xl border-border bg-secondary px-3.5 text-xs font-medium text-foreground focus-visible:border-gold-border focus-visible:bg-card sm:text-sm"
                />
                {fieldErrors["contact.customerEmail"] && (
                  <FieldError id="lead-err-email" className="text-xs">
                    {fieldErrors["contact.customerEmail"]}
                  </FieldError>
                )}
              </Field>
            </div>

            {/* Optional Checkbox: WhatsApp number is the same as contact phone number */}
            <div className="flex items-center gap-2">
              <Checkbox
                id="lead-same-whatsapp"
                checked={contactDraft.sameAsPhone}
                onCheckedChange={(checked) =>
                  updateContactDraft({ sameAsPhone: Boolean(checked) })
                }
              />
              <FieldLabel
                htmlFor="lead-same-whatsapp"
                className="cursor-pointer text-xs text-muted-foreground"
              >
                WhatsApp number is the same as contact phone number
              </FieldLabel>
            </div>

            {!contactDraft.sameAsPhone && (
              <Field
                data-invalid={
                  Boolean(fieldErrors["contact.customerWhatsapp"]) || undefined
                }
                className="gap-1"
              >
                <FieldLabel
                  htmlFor="lead-whatsapp"
                  className="text-xs font-semibold text-foreground"
                >
                  WhatsApp Number *
                </FieldLabel>
                <Input
                  id="lead-whatsapp"
                  type="tel"
                  required
                  aria-invalid={Boolean(
                    fieldErrors["contact.customerWhatsapp"]
                  )}
                  aria-describedby={
                    fieldErrors["contact.customerWhatsapp"]
                      ? "lead-err-whatsapp"
                      : undefined
                  }
                  placeholder="0327 4029701 or +44 7700 900123"
                  value={contactDraft.customerWhatsapp}
                  onChange={(e) =>
                    updateContactDraft({ customerWhatsapp: e.target.value })
                  }
                  className="h-10 rounded-xl border-border bg-secondary px-3.5 text-xs font-medium text-foreground focus-visible:border-gold-border focus-visible:bg-card sm:text-sm"
                />
                {fieldErrors["contact.customerWhatsapp"] && (
                  <FieldError id="lead-err-whatsapp" className="text-xs">
                    {fieldErrors["contact.customerWhatsapp"]}
                  </FieldError>
                )}
              </Field>
            )}

            {/* Row 3: Special Requests or Notes */}
            <Field
              data-invalid={
                Boolean(fieldErrors["contact.specialRequests"]) || undefined
              }
              className="gap-1"
            >
              <FieldLabel
                htmlFor="lead-special-requests"
                className="text-xs font-semibold text-foreground"
              >
                Special Requests or Notes (Optional)
              </FieldLabel>
              <Textarea
                id="lead-special-requests"
                rows={2}
                aria-invalid={Boolean(fieldErrors["contact.specialRequests"])}
                placeholder="e.g. Traveling with elderly parents; wheelchair assistance requested at airports and Haramain High-Speed Rail."
                value={contactDraft.specialRequests}
                onChange={(e) =>
                  updateContactDraft({ specialRequests: e.target.value })
                }
                className="rounded-xl border-border bg-secondary px-3.5 py-2.5 text-xs font-medium text-foreground focus-visible:border-gold-border focus-visible:bg-card sm:text-sm"
              />
              {fieldErrors["contact.specialRequests"] && (
                <FieldError className="text-xs">
                  {fieldErrors["contact.specialRequests"]}
                </FieldError>
              )}
            </Field>

            {/* Standalone Umrah Visa Nusuk BRN / Residency Qualification */}
            {requiresVisaBrnQualification && (
              <div className="rounded-xl border border-gold-border bg-secondary/75 p-3.5 text-xs">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck
                    className="mt-0.5 size-4 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <div className="flex flex-1 flex-col gap-2">
                    <p className="leading-relaxed font-medium text-foreground">
                      Per Saudi Ministry of Hajj &amp; Umrah rules, standalone
                      Umrah e-Visa issuance without hotels requires either
                      qualifying residency/visa eligibility (UK/US/EU/Schengen/GCC)
                      or a pre-arranged Nusuk-verified hotel BRN.
                    </p>
                    <div className="flex items-start gap-2">
                      <Checkbox
                        id="lead-visa-brn-confirm"
                        checked={visaBrnConfirmed}
                        onCheckedChange={(checked) =>
                          setVisaBrnConfirmed(checked === true)
                        }
                        className="mt-0.5"
                      />
                      <FieldLabel
                        htmlFor="lead-visa-brn-confirm"
                        className="cursor-pointer text-xs leading-snug font-semibold text-primary"
                      >
                        I confirm our group meets UK/US/EU/Schengen/GCC
                        residency or holds a pre-arranged Nusuk-verified hotel
                        BRN.
                      </FieldLabel>
                    </div>
                    {!pillars.hotels && (
                      <div className="pt-0.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() =>
                            togglePillar("hotels", { goToAddedStep: true })
                          }
                          className="border-gold-border bg-card font-semibold text-primary hover:bg-secondary active:opacity-90"
                        >
                          Switch to Visa + Hotels
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Pricing & Submission Footer */}
            <div className="mt-2 flex flex-col gap-3 border-t border-border pt-4">
              <div className="rounded-xl border border-gold-border/50 bg-secondary p-4 text-center">
                {isVisaOnly ? (
                  <div>
                    <span className="text-xs font-bold text-gold-text">
                      Guaranteed Fixed Total
                    </span>
                    <div className="my-0.5 font-mono text-2xl font-black text-primary tabular-nums sm:text-3xl">
                      PKR {visaCalc.totalVisaCostPkr.toLocaleString()}
                    </div>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {travellers.totalPassportCount} &times; PKR{" "}
                      {visaCalc.pricePerPassportPkr.toLocaleString()}, no hidden
                      taxes or processing fees
                    </p>
                  </div>
                ) : (
                  <div>
                    <Badge className="bg-primary px-3 py-1 text-xs font-bold text-gold shadow-xs">
                      <Sparkles
                        className="size-3 text-gold"
                        aria-hidden="true"
                      />
                      <span>{LIVE_RATE_CONFIRMATION_LABEL}</span>
                    </Badge>
                    <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-muted-foreground">
                      Airline seats, courtyard rooms, and VIP fleet rates are
                      dynamically locked at agency rates upon inquiry
                      submission. No online payment required now.
                    </p>
                  </div>
                )}
              </div>

              {hasIncompleteRequiredSteps && (
                <div
                  role="status"
                  className="flex flex-col justify-between gap-2.5 rounded-xl border border-status-warning-border bg-status-warning-bg p-3 text-xs sm:flex-row sm:items-center"
                >
                  <span className="leading-snug font-medium text-foreground">
                    Complete your remaining selections before submitting:
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {hasMissingHotels && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => goToStep("hotels")}
                        className="border-gold-border bg-card text-xs font-bold whitespace-nowrap text-primary hover:bg-secondary"
                      >
                        Select Hotels
                      </Button>
                    )}
                    {hasMissingTransport && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => goToStep("transport")}
                        className="border-gold-border bg-card text-xs font-bold whitespace-nowrap text-primary hover:bg-secondary"
                      >
                        Select Transport
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={
                  isLoading ||
                  !contactDraft.customerName.trim() ||
                  !contactDraft.customerPhone.trim() ||
                  !contactDraft.customerCity.trim() ||
                  (requiresVisaBrnQualification && !visaBrnConfirmed) ||
                  Boolean(result?.success)
                }
                className="h-12 w-full cursor-pointer gap-2 rounded-xl border border-gold-border/50 bg-primary text-sm font-bold text-primary-foreground tabular-nums shadow-md shadow-primary/20 transition-colors hover:bg-primary-hover active:opacity-90 disabled:cursor-not-allowed motion-reduce:transition-none sm:text-base"
              >
                {isLoading ? (
                  <>
                    <Loader2
                      className="size-4 text-gold motion-safe:animate-spin"
                      aria-hidden="true"
                    />
                    <span>Submitting Request &amp; Generating Reference…</span>
                  </>
                ) : isVisaOnly ? (
                  <>
                    <span>
                      Confirm &amp; Submit Visa Booking (PKR{" "}
                      {visaCalc.totalVisaCostPkr.toLocaleString()})
                    </span>
                    <ArrowRight
                      className="size-4 text-gold"
                      aria-hidden="true"
                    />
                  </>
                ) : (
                  <>
                    <span>Request Official Pilgrimage Quote</span>
                    <ArrowRight
                      className="size-4 text-gold"
                      aria-hidden="true"
                    />
                  </>
                )}
              </Button>

              {/* Trust Badges */}
              <div className="mt-1 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <CheckCircle2
                    className="size-3 text-status-success"
                    aria-hidden="true"
                  />
                  <span>No online payment required now</span>
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2
                    className="size-3 text-status-success"
                    aria-hidden="true"
                  />
                  <span>24/7 VIP Concierge Response</span>
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2
                    className="size-3 text-status-success"
                    aria-hidden="true"
                  />
                  <span>Official Saudi Umrah Operator</span>
                </span>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
