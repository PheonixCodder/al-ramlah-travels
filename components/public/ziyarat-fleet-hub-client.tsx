"use client"

import * as React from "react"
import { useMemo, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  Car,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  TrainFront,
  Users,
} from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import { useTrackedWaMeUrl } from "@/components/seo/utm-tracker"
import {
  ZIYARAT_FLEET_CAPACITY_BANDS,
  type FleetBandRow,
} from "@/components/seo/guides-ziyarat-data"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ButtonGroup, ButtonGroupText } from "@/components/ui/button-group"
import { Checkbox } from "@/components/ui/checkbox"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { LIVE_RATE_CONFIRMATION_LABEL } from "@/lib/constants/brand"
import { getBillableSeatCount } from "@/lib/domain/vehicle-capacity"
import type {
  PublicVehicleDto,
  PublicZiyaratDto,
} from "@/lib/seo/public-queries"
import { cn } from "@/lib/utils"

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

interface PaxStepperRowProps {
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

function PaxStepperRow({
  label,
  hint,
  value,
  min,
  max,
  decrementLabel,
  incrementLabel,
  onDecrement,
  onIncrement,
}: PaxStepperRowProps): React.ReactElement {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/45 px-3.5 py-2.5">
      <div className="flex min-w-0 flex-col">
        <span className="text-xs font-bold text-foreground sm:text-sm">
          {label}
        </span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </div>
      <ButtonGroup>
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={value <= min}
          onClick={onDecrement}
          aria-label={decrementLabel}
          className="size-8 bg-card active:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Minus className="size-3.5" aria-hidden="true" />
        </Button>
        <ButtonGroupText className="w-9 justify-center border-border bg-card px-0 text-sm font-bold text-primary tabular-nums">
          {value}
        </ButtonGroupText>
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={value >= max}
          onClick={onIncrement}
          aria-label={incrementLabel}
          className="size-8 bg-card active:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="size-3.5" aria-hidden="true" />
        </Button>
      </ButtonGroup>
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
    if (includeTaif) addons.push("Taif Mountain Excursion")
    if (includeBadr) addons.push("Battlefield of Badr Add-On")
    const addonNote = addons.length > 0 ? addons.join(" + ") : "Core city stops"
    return [
      "Assalam o Alaikum Al Ramlah Travels, I would like to book a private Ziyarat vehicle.",
      `Circuit Scope: ${scopeLabel} (${addonNote})`,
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
    { key: "all", label: "All Landmarks", count: counts.all },
    { key: "makkah", label: "Makkah & Mashair", count: counts.makkah },
    { key: "madinah", label: "Madinah Sunnah", count: counts.madinah },
  ]

  const scopeOptions: ReadonlyArray<{
    key: ZiyaratScopeKey
    label: string
  }> = [
    { key: "both", label: "Makkah & Madinah" },
    { key: "makkah_only", label: "Makkah Only" },
    { key: "madinah_only", label: "Madinah Only" },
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
      aria-label="Interactive Haramain Ziyarat Explorer and Private Fleet Recommender"
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
    >
      {/* Left Column: Interactive Sacred Circuit Explorer */}
      <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xs sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold tracking-[-0.02em] text-primary sm:text-xl">
              Sacred Landmarks Explorer
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/ziyarat/makkah"
                className="inline-flex min-h-8 items-center rounded-lg border border-border bg-secondary px-3 py-1 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                Makkah Dossier
              </Link>
              <Link
                href="/ziyarat/madinah"
                className="inline-flex min-h-8 items-center rounded-lg border border-border bg-secondary px-3 py-1 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                Madinah Dossier
              </Link>
            </div>
          </div>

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
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {visiblePlaces.map((place) => {
            const isMakkah = place.city === "makkah"
            const citySpokeHref = isMakkah
              ? "/ziyarat/makkah"
              : "/ziyarat/madinah"

            return (
              <article
                key={place.id}
                className="flex flex-col justify-between gap-3.5 rounded-2xl border border-border bg-card p-5 shadow-2xs transition-colors hover:border-gold-border motion-reduce:transition-none"
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-semibold",
                        isMakkah
                          ? "bg-accent text-primary"
                          : "bg-secondary text-primary"
                      )}
                    >
                      <MapPin
                        className="size-3 shrink-0 text-gold-text"
                        aria-hidden="true"
                      />
                      <span>{isMakkah ? "Makkah" : "Madinah"}</span>
                    </span>
                    <ArabicText className="text-base font-semibold text-gold-text">
                      {place.arabicName}
                    </ArabicText>
                  </div>

                  <h3 className="text-base leading-snug font-bold tracking-[-0.015em] text-primary">
                    {place.name}
                  </h3>

                  <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {place.description}
                  </p>
                </div>

                <div className="border-t border-border/70 pt-3">
                  <Link
                    href={citySpokeHref}
                    className="inline-flex min-h-8 items-center gap-1.5 text-xs font-bold text-primary underline decoration-gold-text/60 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                  >
                    <span>
                      {isMakkah
                        ? "Open Makkah & Taif Dossier"
                        : "Open Madinah & Badr Dossier"}
                    </span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      </div>

      {/* Right Column: Sticky Live Family Fleet Recommender Card */}
      <aside
        aria-label="Private Family Fleet Recommender"
        className="lg:sticky lg:top-24 lg:col-span-5"
      >
        <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-col gap-1 border-b border-border pb-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-[-0.02em] text-primary">
                <Car
                  className="size-5 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>Family Fleet Recommender</span>
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary tabular-nums">
                <Users className="size-3.5 text-gold-text" aria-hidden="true" />
                <span className="font-mono font-bold">{seatedPax}</span>{" "}
                {seatedPax === 1 ? "Seat" : "Seats"}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Size your private KSA vehicle from your party count and chosen
              Haramain circuit.
            </p>
          </div>

          {/* Ziyarat Scope Selector */}
          <div className="flex flex-col gap-2">
            <span
              id="ziyarat-scope-label"
              className="text-xs font-bold text-foreground"
            >
              Ziyarat Cities Scope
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
              className="grid w-full grid-cols-1 gap-1.5 sm:grid-cols-3"
            >
              {scopeOptions.map((opt) => (
                <ToggleGroupItem
                  key={opt.key}
                  value={opt.key}
                  className="min-h-10 w-full justify-center rounded-xl border border-border bg-secondary/50 px-2.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground motion-reduce:transition-none"
                >
                  {opt.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          {/* Optional Excursion Toggles */}
          <div className="flex flex-col gap-2.5 border-t border-border pt-4">
            <span className="text-xs font-bold text-foreground">
              Optional Intercity Heritage Excursions
            </span>

            <label
              htmlFor="ziyarat-addon-taif"
              className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-secondary/35 px-3 py-2.5 text-xs text-foreground transition-colors hover:border-gold-border motion-reduce:transition-none"
            >
              <Checkbox
                id="ziyarat-addon-taif"
                checked={includeTaif}
                onCheckedChange={(checked) => setIncludeTaif(checked === true)}
                className="mt-0.5"
              />
              <span className="flex flex-col gap-0.5">
                <span className="font-semibold text-primary">
                  Taif Mountain Excursion
                </span>
                <span className="text-muted-foreground">
                  180 km Makkah return via Al-Hada and Qarn al-Manazil Miqat
                </span>
              </span>
            </label>

            <label
              htmlFor="ziyarat-addon-badr"
              className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-secondary/35 px-3 py-2.5 text-xs text-foreground transition-colors hover:border-gold-border motion-reduce:transition-none"
            >
              <Checkbox
                id="ziyarat-addon-badr"
                checked={includeBadr}
                onCheckedChange={(checked) => setIncludeBadr(checked === true)}
                className="mt-0.5"
              />
              <span className="flex flex-col gap-0.5">
                <span className="font-semibold text-primary">
                  Battlefield of Badr Add-On
                </span>
                <span className="text-muted-foreground">
                  Shuhada of Badr and Masjid al-Arish from Madinah or en route
                </span>
              </span>
            </label>
          </div>

          {/* Travellers Steppers */}
          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <PaxStepperRow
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
            <PaxStepperRow
              label="Children (2 to 11 yrs)"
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
            <PaxStepperRow
              label="Infants (<2 yrs)"
              hint="Lap travel, 0 seats"
              value={infants}
              min={0}
              max={adults}
              decrementLabel="Decrease infants"
              incrementLabel="Increase infants"
              onDecrement={() => setInfants((n) => Math.max(0, n - 1))}
              onIncrement={() => setInfants((n) => Math.min(adults, n + 1))}
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Vehicle seats count Adults + Children; Infants occupy{" "}
              <span className="font-mono font-semibold text-primary tabular-nums">
                0
              </span>{" "}
              seats.
            </p>
          </div>

          {/* Auto-Matched KSA Vehicle Recommendation Box */}
          <div
            aria-live="polite"
            className="flex flex-col gap-3 rounded-xl bg-secondary/65 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                <CheckCircle2
                  className="size-4 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>Recommended KSA Vehicle</span>
              </span>
              <Badge
                variant="outline"
                className="h-auto rounded-md border-gold-border bg-card px-2.5 py-0.5 text-xs font-semibold text-gold-text tabular-nums"
              >
                {fleetMatch.rangeLabel}
              </Badge>
            </div>

            <div className="flex flex-col gap-1">
              <p className="text-base font-bold tracking-[-0.015em] text-primary">
                {fleetMatch.vehicleTitle}
              </p>
              <p className="text-xs leading-relaxed text-foreground">
                {fleetMatch.band.representativeModels}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {fleetMatch.band.luggageAndAccess}
              </p>
            </div>

            {matchingRoadVehicles.length > 0 ? (
              <div className="flex flex-col gap-1.5 border-t border-border/80 pt-2.5">
                <span className="text-xs font-semibold text-primary">
                  {requiresMultiVehicleFallback
                    ? "Closest active road fleet options (multi-vehicle group dispatch):"
                    : "Matching active road fleet in catalog:"}
                </span>
                <ul className="flex flex-col gap-1.5">
                  {matchingRoadVehicles.map((vehicle) => (
                    <li
                      key={vehicle.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-background px-3 py-1.5 text-xs"
                    >
                      <span className="font-semibold text-primary">
                        {vehicle.name}
                      </span>
                      <span className="shrink-0 text-muted-foreground tabular-nums">
                        <span className="font-mono font-bold text-foreground">
                          {vehicle.seatCapacity}
                        </span>{" "}
                        seats, {formatBookingModeLabel(vehicle.bookingMode)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="flex items-start gap-2 rounded-lg border border-border/70 bg-background px-3 py-2 text-xs text-muted-foreground">
              <TrainFront
                className="mt-0.5 size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>
                Haramain High-Speed Train = Shared Intercity Rail Only, never
                dispatched for landmark tours.
              </span>
            </div>

            <Badge
              variant="outline"
              className="h-auto w-fit max-w-full rounded-md border-gold-border bg-card px-2.5 py-1 text-left text-xs leading-snug font-semibold whitespace-normal text-gold-text"
            >
              {LIVE_RATE_CONFIRMATION_LABEL}
            </Badge>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2.5">
            <Link
              href={builderHref}
              rel="nofollow"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-2xs transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <span>Plan in Custom Builder</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              data-wa-surface="ziyarat_fleet_sidebar"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-transparent px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <MessageCircle
                className="size-4 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <span>Request Private Vehicle on WhatsApp</span>
            </a>
          </div>
        </div>
      </aside>
    </section>
  )
}
