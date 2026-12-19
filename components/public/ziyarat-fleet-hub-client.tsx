"use client"

import * as React from "react"
import { useMemo, useState } from "react"
import NextImage, { type ImageProps } from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  TrainFront,
} from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import { useTrackedWaMeUrl } from "@/components/seo/utm-tracker"
import {
  ZIYARAT_FLEET_CAPACITY_BANDS,
  type FleetBandRow,
} from "@/components/seo/guides-ziyarat-data"
import { shouldBypassNextImageOptimization } from "@/components/seo/umrah-pricing-helpers"
import { Checkbox } from "@/components/ui/checkbox"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { LIVE_RATE_CONFIRMATION_LABEL } from "@/lib/constants/brand"
import { getBillableSeatCount } from "@/lib/domain/vehicle-capacity"
import {
  resolveFleetBandImageUrl,
  resolvePublicVehicleImageUrl,
  resolvePublicZiyaratImageUrl,
} from "@/lib/domain/ziyarat-fleet-media"
import type {
  PublicVehicleDto,
  PublicZiyaratDto,
} from "@/lib/seo/public-queries"

const Image = (
  typeof NextImage === "object" &&
  NextImage !== null &&
  "default" in NextImage &&
  (NextImage as { default?: React.ComponentType<ImageProps> }).default
    ? (NextImage as { default: React.ComponentType<ImageProps> }).default
    : NextImage
) as React.ComponentType<ImageProps>

type CityFilterKey = "all" | "makkah" | "madinah"
type ZiyaratScopeKey = "both" | "makkah_only" | "madinah_only"

const MAX_ADULTS = 30
const MAX_CHILDREN = 15

interface FleetTierRecommendation {
  rangeLabel: string
  vehicleTitle: string
  band: FleetBandRow
}

function resolveZiyaratFleetMatch(seatedPax: number): FleetTierRecommendation {
  const safePax = Math.max(1, seatedPax)
  if (safePax <= 3) {
    return {
      rangeLabel: "1 to 3 Seats",
      vehicleTitle: "Executive Sedan",
      band: ZIYARAT_FLEET_CAPACITY_BANDS[0]!,
    }
  }
  if (safePax <= 6) {
    return {
      rangeLabel: "4 to 6 Seats",
      vehicleTitle: "GMC Yukon / Full-Size SUV",
      band: ZIYARAT_FLEET_CAPACITY_BANDS[1]!,
    }
  }
  if (safePax <= 9) {
    return {
      rangeLabel: "7 to 9 Seats",
      vehicleTitle: "Hyundai Staria / Executive Van",
      band: ZIYARAT_FLEET_CAPACITY_BANDS[2]!,
    }
  }
  if (safePax <= 14) {
    return {
      rangeLabel: "10 to 14 Seats",
      vehicleTitle: "Toyota HiAce High-Roof",
      band:
        safePax <= 12
          ? ZIYARAT_FLEET_CAPACITY_BANDS[2]!
          : ZIYARAT_FLEET_CAPACITY_BANDS[3]!,
    }
  }
  return {
    rangeLabel: "15+ Seats",
    vehicleTitle: "Toyota Coaster Coach",
    band: ZIYARAT_FLEET_CAPACITY_BANDS[3]!,
  }
}

function formatBookingModeLabel(mode: PublicVehicleDto["bookingMode"]): string {
  if (mode === "private_only") return "Private Only"
  if (mode === "shared_only") return "Shared Seat"
  return "Private & Shared"
}

interface TravellerStepperProps {
  label: string
  hint: string
  value: number
  min: number
  max: number
  decrementLabel: string
  incrementLabel: string
  onDecrement: () => void
  onIncrement: () => void
}

function TravellerStepper({
  label,
  hint,
  value,
  min,
  max,
  decrementLabel,
  incrementLabel,
  onDecrement,
  onIncrement,
}: TravellerStepperProps): React.ReactElement {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 flex-col">
        <span className="text-sm font-semibold text-foreground">{label}</span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          disabled={value <= min}
          onClick={onDecrement}
          aria-label={decrementLabel}
          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none"
        >
          <Minus className="size-3.5" aria-hidden="true" />
        </button>
        <span className="w-8 text-center font-mono text-sm font-bold text-primary tabular-nums">
          {value}
        </span>
        <button
          type="button"
          disabled={value >= max}
          onClick={onIncrement}
          aria-label={incrementLabel}
          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none"
        >
          <Plus className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export interface ZiyaratFleetHubClientProps {
  places: ReadonlyArray<PublicZiyaratDto>
  vehicles: ReadonlyArray<PublicVehicleDto>
  whatsappNumber: string
}

export function ZiyaratFleetHubClient({
  places,
  vehicles,
  whatsappNumber,
}: ZiyaratFleetHubClientProps): React.ReactElement {
  const [cityFilter, setCityFilter] = useState<CityFilterKey>("all")
  const [selectedScope, setSelectedScope] = useState<ZiyaratScopeKey>("both")
  const [includeTaif, setIncludeTaif] = useState(false)
  const [includeBadr, setIncludeBadr] = useState(false)
  const [adults, setAdults] = useState(4)
  const [children, setChildren] = useState(0)
  const [infants, setInfants] = useState(0)

  const counts = useMemo(() => {
    let makkah = 0
    let madinah = 0
    for (const p of places) {
      if (p.city === "makkah") makkah += 1
      else if (p.city === "madinah") madinah += 1
    }
    return { all: places.length, makkah, madinah }
  }, [places])

  const visiblePlaces = useMemo(() => {
    if (cityFilter === "all") return places
    return places.filter((p) => p.city === cityFilter)
  }, [cityFilter, places])

  const seatedPax = getBillableSeatCount({ adults, children, infants })
  const fleetMatch = useMemo(
    () => resolveZiyaratFleetMatch(seatedPax),
    [seatedPax]
  )
  const activeFleetPhotoUrl = resolveFleetBandImageUrl(seatedPax)

  const { matchingRoadVehicles, requiresMultiVehicleFallback } = useMemo(() => {
    const roadOnly = vehicles.filter((v) => v.category !== "train")
    const fitting = roadOnly
      .filter((v) => v.seatCapacity >= seatedPax)
      .sort(
        (a, b) => a.seatCapacity - b.seatCapacity || a.sortOrder - b.sortOrder
      )
    if (fitting.length > 0) {
      return {
        matchingRoadVehicles: fitting.slice(0, 3),
        requiresMultiVehicleFallback: false,
      }
    }
    const closest = [...roadOnly].sort(
      (a, b) => b.seatCapacity - a.seatCapacity || a.sortOrder - b.sortOrder
    )
    return {
      matchingRoadVehicles: closest.slice(0, 2),
      requiresMultiVehicleFallback: closest.length > 0,
    }
  }, [vehicles, seatedPax])

  const handleAdultsChange = (nextAdults: number) => {
    const clamped = Math.max(1, Math.min(MAX_ADULTS, nextAdults))
    setAdults(clamped)
    if (infants > clamped) {
      setInfants(clamped)
    }
  }

  const scopeLabel =
    selectedScope === "both"
      ? "Makkah & Madinah"
      : selectedScope === "makkah_only"
        ? "Makkah Only"
        : "Madinah Only"

  const waMessage = useMemo(() => {
    const addons: string[] = []
    if (includeTaif) addons.push("Taif Day Trip")
    if (includeBadr) addons.push("Badr Day Trip")
    const addonNote = addons.length > 0 ? addons.join(" + ") : "Core city stops"
    return [
      "Assalam o Alaikum Al Ramlah Travels, I would like to book a private Ziyarat vehicle.",
      `Tour Cities: ${scopeLabel} (${addonNote})`,
      `Passengers: ${adults} Adults, ${children} Children (${seatedPax} vehicle seats) + ${infants} Infants (0 seats)`,
      `Matched Fleet Tier: ${fleetMatch.vehicleTitle} (${fleetMatch.rangeLabel})`,
    ].join("\n")
  }, [
    adults,
    children,
    fleetMatch.rangeLabel,
    fleetMatch.vehicleTitle,
    includeBadr,
    includeTaif,
    infants,
    scopeLabel,
    seatedPax,
  ])

  const whatsappHref = useTrackedWaMeUrl(whatsappNumber, waMessage)

  const filterTabs: ReadonlyArray<{
    key: CityFilterKey
    label: string
    count: number
  }> = [
    { key: "all", label: "All Sites", count: counts.all },
    { key: "makkah", label: "Makkah", count: counts.makkah },
    { key: "madinah", label: "Madinah", count: counts.madinah },
  ]

  const scopeOptions: ReadonlyArray<{
    key: ZiyaratScopeKey
    label: string
  }> = [
    { key: "both", label: "Both Cities" },
    { key: "makkah_only", label: "Makkah" },
    { key: "madinah_only", label: "Madinah" },
  ]

  const builderHref = useMemo(() => {
    const params = new URLSearchParams()
    params.set("ziyaratCity", selectedScope)
    params.set("includeZiyarat", "1")
    params.set("adults", String(adults))
    if (children > 0) {
      params.set("children", String(children))
    }
    if (infants > 0) {
      params.set("infants", String(infants))
    }
    return `/custom-umrah?${params.toString()}`
  }, [adults, children, infants, selectedScope])

  return (
    <section
      aria-label="Sacred landmarks explorer and private family vehicle finder"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Column: Clean Sacred Landmarks List */}
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ToggleGroup
              multiple={false}
              spacing={1}
              value={[cityFilter]}
              onValueChange={(vals) => {
                const next = vals[0] as CityFilterKey | undefined
                if (next) setCityFilter(next)
              }}
              aria-label="Filter sacred Ziyarat landmarks by city"
              className="flex-wrap rounded-xl border border-border bg-secondary p-1"
            >
              {filterTabs.map((tab) => (
                <ToggleGroupItem
                  key={tab.key}
                  value={tab.key}
                  className="min-h-9 gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground data-pressed:bg-primary data-pressed:text-primary-foreground motion-reduce:transition-none"
                >
                  <span>{tab.label}</span>
                  <span className="font-mono font-bold tabular-nums opacity-85">
                    {tab.count}
                  </span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>

            <span
              aria-live="polite"
              className="text-xs font-medium text-muted-foreground tabular-nums"
            >
              Showing{" "}
              <span className="font-mono font-bold text-primary">
                {visiblePlaces.length}
              </span>{" "}
              {visiblePlaces.length === 1 ? "site" : "sites"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {visiblePlaces.map((place, idx) => {
              const isMakkah = place.city === "makkah"
              const citySpokeHref = isMakkah
                ? "/ziyarat/makkah"
                : "/ziyarat/madinah"
              const imageUrl = resolvePublicZiyaratImageUrl(place)

              return (
                <article
                  key={place.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-gold-border motion-reduce:transition-none"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-secondary">
                    <Image
                      src={imageUrl}
                      alt={`${place.name} in ${isMakkah ? "Makkah" : "Madinah"}`}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 380px"
                      preload={idx < 2}
                      unoptimized={shouldBypassNextImageOptimization(imageUrl)}
                      className="object-cover"
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-background/95 px-2.5 py-1 text-xs font-semibold text-primary shadow-2xs backdrop-blur-xs">
                      <MapPin
                        className="size-3 shrink-0 text-gold-text"
                        aria-hidden="true"
                      />
                      <span>{isMakkah ? "Makkah" : "Madinah"}</span>
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-3 p-4 sm:p-5">
                    <div className="flex flex-col gap-2">
                      <ArabicText className="text-sm font-semibold text-gold-text">
                        {place.arabicName}
                      </ArabicText>

                      <h3 className="text-base leading-snug font-bold tracking-[-0.015em] text-primary">
                        {place.name}
                      </h3>

                      <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                        {place.description}
                      </p>
                    </div>

                    <div className="border-t border-border pt-3">
                      <Link
                        href={citySpokeHref}
                        className="inline-flex min-h-8 items-center gap-1.5 text-xs font-bold text-primary underline decoration-gold-text/60 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                      >
                        <span>
                          {isMakkah
                            ? "Explore Makkah & Taif guide"
                            : "Explore Madinah & Badr guide"}
                        </span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>

        {/* Right Column: Sticky Private Vehicle Finder */}
        <aside
          aria-label="Find Your Family Vehicle"
          className="min-w-0 lg:sticky lg:top-24 lg:col-span-5"
        >
          <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold tracking-[-0.015em] text-primary">
                  Find Your Family Vehicle
                </h2>
                <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 font-mono text-xs font-bold text-primary tabular-nums">
                  {seatedPax} {seatedPax === 1 ? "Seat" : "Seats"}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Adults and children count toward seats; infants under 2 travel
                on lap at 0 seats.
              </p>
            </div>

            {/* Tour Cities Selector */}
            <div className="flex flex-col gap-2">
              <span
                id="ziyarat-scope-label"
                className="text-xs font-semibold text-foreground"
              >
                Tour Cities
              </span>
              <ToggleGroup
                multiple={false}
                spacing={1}
                value={[selectedScope]}
                onValueChange={(vals) => {
                  const next = vals[0] as ZiyaratScopeKey | undefined
                  if (next) setSelectedScope(next)
                }}
                aria-labelledby="ziyarat-scope-label"
                className="grid w-full grid-cols-3 gap-1 rounded-xl border border-border bg-background p-1"
              >
                {scopeOptions.map((opt) => (
                  <ToggleGroupItem
                    key={opt.key}
                    value={opt.key}
                    className="min-h-9 w-full justify-center rounded-lg px-2 py-1.5 text-xs font-semibold whitespace-nowrap text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground data-pressed:bg-primary data-pressed:text-primary-foreground motion-reduce:transition-none"
                  >
                    {opt.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            {/* Optional Day Trips */}
            <div className="divide-y divide-border border-y border-border py-1">
              <label
                htmlFor="ziyarat-addon-taif"
                className="flex cursor-pointer items-start gap-3 py-3"
              >
                <Checkbox
                  id="ziyarat-addon-taif"
                  checked={includeTaif}
                  onCheckedChange={(checked) =>
                    setIncludeTaif(checked === true)
                  }
                  className="mt-0.5"
                />
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-primary">
                    Taif Day Trip (from Makkah)
                  </span>
                  <span className="text-xs leading-relaxed text-muted-foreground">
                    180 km round trip via Al-Hada &amp; Qarn al-Manazil Miqat
                  </span>
                </span>
              </label>

              <label
                htmlFor="ziyarat-addon-badr"
                className="flex cursor-pointer items-start gap-3 py-3"
              >
                <Checkbox
                  id="ziyarat-addon-badr"
                  checked={includeBadr}
                  onCheckedChange={(checked) =>
                    setIncludeBadr(checked === true)
                  }
                  className="mt-0.5"
                />
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-primary">
                    Badr Day Trip (from Madinah)
                  </span>
                  <span className="text-xs leading-relaxed text-muted-foreground">
                    Shuhada of Badr &amp; Masjid al-Arish highway visit
                  </span>
                </span>
              </label>
            </div>

            {/* Travellers Steppers */}
            <div className="divide-y divide-border">
              <TravellerStepper
                label="Adults (12+ yrs)"
                hint="Full vehicle seat"
                value={adults}
                min={1}
                max={MAX_ADULTS}
                decrementLabel="Decrease adults"
                incrementLabel="Increase adults"
                onDecrement={() => handleAdultsChange(adults - 1)}
                onIncrement={() => handleAdultsChange(adults + 1)}
              />
              <TravellerStepper
                label="Children (2–11 yrs)"
                hint="Full vehicle seat"
                value={children}
                min={0}
                max={MAX_CHILDREN}
                decrementLabel="Decrease children"
                incrementLabel="Increase children"
                onDecrement={() => setChildren((c) => Math.max(0, c - 1))}
                onIncrement={() =>
                  setChildren((c) => Math.min(MAX_CHILDREN, c + 1))
                }
              />
              <TravellerStepper
                label="Infants (under 2 yrs)"
                hint="Lap travel, 0 seats"
                value={infants}
                min={0}
                max={adults}
                decrementLabel="Decrease infants"
                incrementLabel="Increase infants"
                onDecrement={() => setInfants((n) => Math.max(0, n - 1))}
                onIncrement={() => setInfants((n) => Math.min(adults, n + 1))}
              />
            </div>

            {/* Warm-Ivory Recommendation Summary */}
            <div
              aria-live="polite"
              className="overflow-hidden rounded-xl border border-gold-border/60 bg-background"
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-secondary">
                <Image
                  src={activeFleetPhotoUrl}
                  alt={fleetMatch.vehicleTitle}
                  fill
                  sizes="(max-width: 1024px) 100vw, 420px"
                  unoptimized={shouldBypassNextImageOptimization(
                    activeFleetPhotoUrl
                  )}
                  className="object-cover"
                />
                <span className="absolute top-3 right-3 rounded-full bg-background/95 px-3 py-1 font-mono text-xs font-bold text-primary tabular-nums shadow-2xs backdrop-blur-xs">
                  {fleetMatch.rangeLabel}
                </span>
              </div>

              <div className="flex flex-col gap-2.5 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-base font-bold tracking-[-0.015em] text-primary">
                    {fleetMatch.vehicleTitle}
                  </p>
                  <span className="font-mono text-xs font-semibold text-gold-text tabular-nums">
                    {fleetMatch.rangeLabel}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-foreground">
                  {fleetMatch.band.representativeModels}
                </p>

                {matchingRoadVehicles.length > 0 ? (
                  <ul className="flex flex-col gap-2 border-t border-border pt-2.5 text-sm">
                    {matchingRoadVehicles.map((vehicle) => {
                      const vehicleImgUrl =
                        resolvePublicVehicleImageUrl(vehicle)
                      return (
                        <li
                          key={vehicle.id}
                          className="flex items-center justify-between gap-2.5"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div className="relative h-7 w-11 shrink-0 overflow-hidden rounded-md bg-secondary">
                              <Image
                                src={vehicleImgUrl}
                                alt={vehicle.name}
                                fill
                                sizes="44px"
                                unoptimized={shouldBypassNextImageOptimization(
                                  vehicleImgUrl
                                )}
                                className="object-cover"
                              />
                            </div>
                            <span className="truncate font-medium text-primary">
                              {vehicle.name}
                            </span>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-semibold text-muted-foreground tabular-nums">
                            {vehicle.seatCapacity} seats (
                            {formatBookingModeLabel(vehicle.bookingMode)})
                          </span>
                        </li>
                      )
                    })}
                    {requiresMultiVehicleFallback ? (
                      <li className="text-xs text-muted-foreground">
                        Multi-vehicle group dispatch arranged for {seatedPax}{" "}
                        seats
                      </li>
                    ) : null}
                  </ul>
                ) : null}

                <p className="flex items-start gap-2 border-t border-border pt-2.5 text-sm leading-relaxed text-muted-foreground">
                  <TrainFront
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    Haramain High-Speed Train is shared city-to-city rail only,
                    not used for landmark tours.
                  </span>
                </p>

                <p className="text-xs font-semibold text-gold-text">
                  {LIVE_RATE_CONFIRMATION_LABEL}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2.5">
              <Link
                href={builderHref}
                rel="nofollow"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
              >
                <span>Add to Custom Umrah</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                data-wa-surface="ziyarat_fleet_sidebar"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
              >
                <MessageCircle
                  className="size-4 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>Ask on WhatsApp</span>
              </a>
            </div>
          </div>
        </aside>
      </div>
    </section>
  )
}
