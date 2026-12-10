"use client"

import * as React from "react"
import { useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  Building2,
  Bus,
  Filter,
  Footprints,
  Images,
  MapPin,
  MessageCircle,
  RotateCcw,
  Search,
  Star,
  X,
} from "lucide-react"
import { collectSafeHotelGalleryUrls } from "@/components/public/hotel-gallery-lightbox"
import { toWaMeUrl } from "@/components/public/public-utils"
import {
  formatMealPlansSummary,
  formatRoomTypesSummary,
  type HotelSpokeCity,
} from "@/components/seo/guides-hotels-data"
import { shouldBypassNextImageOptimization } from "@/components/seo/umrah-pricing-helpers"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { LIVE_RATE_CONFIRMATION_LABEL } from "@/lib/constants/brand"
import { sanitizeGoogleMapsUrl } from "@/lib/domain/hotel-canonical"
import type { PublicHotelDto } from "@/lib/seo/public-queries"
import { formatHotelDisplayName } from "@/lib/umrah/display-formatters"
import { cn } from "@/lib/utils"

const PAGE_BATCH_SIZE = 18

type AccessFilterKey = "all" | "courtyard" | "walking" | "shuttle"
type StarFilterKey = "all" | "5" | "4" | "3_or_less"
type SortKey = "closest" | "star_desc" | "featured"

const SORT_OPTIONS: ReadonlyArray<{ value: SortKey; label: string }> = [
  { value: "closest", label: "Closest to Haram" },
  { value: "star_desc", label: "Star Class (5 to 3)" },
  { value: "featured", label: "Curated Picks First" },
]

function isCourtyardHotel(hotel: PublicHotelDto): boolean {
  return (
    hotel.accessType === "walking" &&
    typeof hotel.distanceMeters === "number" &&
    hotel.distanceMeters <= 250
  )
}

function distanceSortKey(distanceMeters: number | null): number {
  return typeof distanceMeters === "number"
    ? distanceMeters
    : Number.MAX_SAFE_INTEGER
}

function starSortKey(starRating: number | null): number {
  return typeof starRating === "number" ? starRating : -1
}

function hasCustomHotelPhoto(
  imageUrl: string | null | undefined
): string | null {
  const trimmed = typeof imageUrl === "string" ? imageUrl.trim() : ""
  if (!trimmed || trimmed.includes("images.unsplash.com")) {
    return null
  }
  return trimmed
}

export interface HotelsCityExplorerProps {
  city: HotelSpokeCity
  hotels: ReadonlyArray<PublicHotelDto>
  whatsappNumber: string
}

export function HotelsCityExplorer({
  city,
  hotels,
  whatsappNumber,
}: HotelsCityExplorerProps): React.ReactElement {
  const cityLabel = city === "makkah" ? "Makkah" : "Madinah"
  const mosqueTarget =
    city === "makkah" ? "Masjid al-Haram" : "Masjid an-Nabawi"

  const [searchQuery, setSearchQuery] = useState("")
  const [accessFilter, setAccessFilter] = useState<AccessFilterKey>("all")
  const [starFilter, setStarFilter] = useState<StarFilterKey>("all")
  const [sharedOnly, setSharedOnly] = useState(false)
  const [diningOnly, setDiningOnly] = useState(false)
  const [sortBy, setSortBy] = useState<SortKey>("closest")
  const [visibleLimit, setVisibleLimit] = useState(PAGE_BATCH_SIZE)

  const facetCounts = useMemo(() => {
    let courtyard = 0
    let walking = 0
    let shuttle = 0
    let fiveStar = 0
    let fourStar = 0
    let economyStar = 0
    let shared = 0
    let dining = 0

    for (const hotel of hotels) {
      if (isCourtyardHotel(hotel)) courtyard += 1
      if (hotel.accessType === "walking") walking += 1
      if (hotel.accessType === "shuttle") shuttle += 1

      if (hotel.starRating !== null) {
        if (hotel.starRating >= 5) fiveStar += 1
        else if (hotel.starRating === 4) fourStar += 1
        else economyStar += 1
      }

      if (hotel.allowsSharedRooms) shared += 1
      if (hotel.offersDining) dining += 1
    }

    return {
      access: {
        all: hotels.length,
        courtyard,
        walking,
        shuttle,
      },
      stars: {
        all: hotels.length,
        5: fiveStar,
        4: fourStar,
        "3_or_less": economyStar,
      },
      shared,
      dining,
    }
  }, [hotels])

  const filteredHotels = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    const matches = hotels.filter((hotel) => {
      if (accessFilter === "courtyard" && !isCourtyardHotel(hotel)) {
        return false
      }
      if (accessFilter === "walking" && hotel.accessType !== "walking") {
        return false
      }
      if (accessFilter === "shuttle" && hotel.accessType !== "shuttle") {
        return false
      }

      if (
        starFilter === "5" &&
        (hotel.starRating === null || hotel.starRating < 5)
      ) {
        return false
      }
      if (starFilter === "4" && hotel.starRating !== 4) {
        return false
      }
      if (
        starFilter === "3_or_less" &&
        (hotel.starRating === null || hotel.starRating > 3)
      ) {
        return false
      }

      if (sharedOnly && !hotel.allowsSharedRooms) {
        return false
      }
      if (diningOnly && !hotel.offersDining) {
        return false
      }

      if (query) {
        const displayName = formatHotelDisplayName(hotel.name)
        const haystack = [
          displayName,
          hotel.name,
          hotel.distanceLabel,
          hotel.locationNotes ?? "",
          hotel.amenities.join(" "),
        ]
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(query)) {
          return false
        }
      }

      return true
    })

    const sorted = [...matches]
    if (sortBy === "star_desc") {
      sorted.sort(
        (a, b) =>
          starSortKey(b.starRating) - starSortKey(a.starRating) ||
          distanceSortKey(a.distanceMeters) -
            distanceSortKey(b.distanceMeters) ||
          Number(b.isFeatured) - Number(a.isFeatured) ||
          a.sortOrder - b.sortOrder
      )
    } else if (sortBy === "featured") {
      sorted.sort(
        (a, b) =>
          Number(b.isFeatured) - Number(a.isFeatured) ||
          distanceSortKey(a.distanceMeters) -
            distanceSortKey(b.distanceMeters) ||
          starSortKey(b.starRating) - starSortKey(a.starRating) ||
          a.sortOrder - b.sortOrder
      )
    } else {
      sorted.sort(
        (a, b) =>
          distanceSortKey(a.distanceMeters) -
            distanceSortKey(b.distanceMeters) ||
          Number(b.isFeatured) - Number(a.isFeatured) ||
          starSortKey(b.starRating) - starSortKey(a.starRating) ||
          a.sortOrder - b.sortOrder
      )
    }

    return sorted
  }, [
    hotels,
    searchQuery,
    accessFilter,
    starFilter,
    sharedOnly,
    diningOnly,
    sortBy,
  ])

  const visibleHotels = useMemo(
    () => filteredHotels.slice(0, visibleLimit),
    [filteredHotels, visibleLimit]
  )

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    accessFilter !== "all" ||
    starFilter !== "all" ||
    sharedOnly ||
    diningOnly ||
    sortBy !== "closest"

  const resetFilters = () => {
    setSearchQuery("")
    setAccessFilter("all")
    setStarFilter("all")
    setSharedOnly(false)
    setDiningOnly(false)
    setSortBy("closest")
    setVisibleLimit(PAGE_BATCH_SIZE)
  }

  const remainingCount = Math.max(
    0,
    filteredHotels.length - visibleHotels.length
  )

  const whatsappInquiryHref = toWaMeUrl(
    whatsappNumber,
    `Assalam o Alaikum Al Ramlah Travels, please share Live Rate options for ${cityLabel} hotels near ${mosqueTarget}.`
  )

  const accessOptions: ReadonlyArray<{
    key: AccessFilterKey
    label: string
    count: number
    title: string
  }> = [
    {
      key: "all",
      label: "All Properties",
      count: facetCounts.access.all,
      title: `All verified ${cityLabel} hotels`,
    },
    {
      key: "courtyard",
      label: "Courtyard & Steps",
      count: facetCounts.access.courtyard,
      title: "Walking distance within 0 to 250 m",
    },
    {
      key: "walking",
      label: "Pedestrian Walk",
      count: facetCounts.access.walking,
      title: "Direct pedestrian walking access",
    },
    {
      key: "shuttle",
      label: "24/7 Haram Shuttle",
      count: facetCounts.access.shuttle,
      title: "Dedicated 24/7 shuttle bus service",
    },
  ]

  const starOptions: ReadonlyArray<{
    key: StarFilterKey
    label: string
    count: number
  }> = [
    { key: "all", label: "All Stars", count: facetCounts.stars.all },
    { key: "5", label: "5-Star", count: facetCounts.stars[5] },
    { key: "4", label: "4-Star", count: facetCounts.stars[4] },
    {
      key: "3_or_less",
      label: "3-Star & Economy",
      count: facetCounts.stars["3_or_less"],
    },
  ]

  return (
    <section
      aria-label={`${cityLabel} hotel directory and filters`}
      className="flex flex-col gap-5"
    >
      {/* Top Control Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <nav
            aria-label="Switch Haramain hotel city"
            className="inline-flex w-fit items-center gap-1 rounded-xl border border-border bg-secondary p-1"
          >
            <Link
              href="/hotels/makkah"
              aria-current={city === "makkah" ? "page" : undefined}
              className={cn(
                "inline-flex min-h-9 items-center rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none",
                city === "makkah"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-foreground hover:text-primary"
              )}
            >
              Makkah Hotels
            </Link>
            <Link
              href="/hotels/madinah"
              aria-current={city === "madinah" ? "page" : undefined}
              className={cn(
                "inline-flex min-h-9 items-center rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none",
                city === "madinah"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-foreground hover:text-primary"
              )}
            >
              Madinah Hotels
            </Link>
          </nav>

          <span
            aria-live="polite"
            className="text-xs font-semibold text-muted-foreground tabular-nums"
          >
            Showing{" "}
            <span className="font-mono font-bold text-primary">
              {filteredHotels.length}
            </span>{" "}
            of{" "}
            <span className="font-mono font-bold text-foreground">
              {hotels.length}
            </span>{" "}
            verified {cityLabel} properties
          </span>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Select
            items={SORT_OPTIONS}
            value={sortBy}
            onValueChange={(value) => {
              if (value !== null) {
                setSortBy(value as SortKey)
                setVisibleLimit(PAGE_BATCH_SIZE)
              }
            }}
          >
            <SelectTrigger
              aria-label={`Sort ${cityLabel} hotels`}
              className="min-h-10 rounded-xl border-input bg-card px-3 py-1.5 text-xs font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-[size=default]:h-10"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectGroup>
                {SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* 2-Column Explorer Layout */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Sidebar Filters */}
        <aside
          aria-label={`Filter ${cityLabel} hotels`}
          className="lg:sticky lg:top-24 lg:col-span-3"
        >
          <Card className="gap-4 rounded-2xl border border-border bg-card p-4 shadow-2xs ring-0">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-primary">
                <Filter className="size-4 text-gold-text" aria-hidden="true" />
                <span>Filter {cityLabel}</span>
              </span>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex min-h-7 items-center rounded-md px-1.5 text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Reset
                </button>
              ) : null}
            </div>

            {/* Instant Search */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="hotel-explorer-search"
                className="text-xs font-bold text-foreground"
              >
                Search {cityLabel} Hotels
              </label>
              <InputGroup className="h-10 bg-background">
                <InputGroupAddon align="inline-start">
                  <Search aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  id="hotel-explorer-search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setVisibleLimit(PAGE_BATCH_SIZE)
                  }}
                  placeholder={
                    city === "makkah"
                      ? "Clock Tower, Ajyad, Swissotel…"
                      : "Markaziyah, Gate 25, Hilton…"
                  }
                  className="text-xs"
                />
                {searchQuery ? (
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      aria-label="Clear search"
                      onClick={() => {
                        setSearchQuery("")
                        setVisibleLimit(PAGE_BATCH_SIZE)
                      }}
                    >
                      <X aria-hidden="true" />
                    </InputGroupButton>
                  </InputGroupAddon>
                ) : null}
              </InputGroup>
            </div>

            {/* Haram Access & Proximity */}
            <div className="flex flex-col gap-2 border-t border-border pt-3.5">
              <span
                id="hotel-access-heading"
                className="text-xs font-bold text-foreground"
              >
                {mosqueTarget} Access
              </span>
              <ToggleGroup
                multiple={false}
                orientation="vertical"
                spacing={1}
                value={[accessFilter]}
                onValueChange={(vals) => {
                  const next = vals[0] as AccessFilterKey | undefined
                  if (next) {
                    setAccessFilter(next)
                    setVisibleLimit(PAGE_BATCH_SIZE)
                  }
                }}
                aria-labelledby="hotel-access-heading"
                className="w-full"
              >
                {accessOptions.map((option) => (
                  <ToggleGroupItem
                    key={option.key}
                    value={option.key}
                    title={option.title}
                    className="flex min-h-9 w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-primary-foreground data-pressed:bg-primary data-pressed:font-semibold data-pressed:text-primary-foreground motion-reduce:transition-none"
                  >
                    <span>{option.label}</span>
                    <span className="font-mono text-xs font-bold tabular-nums opacity-85">
                      {option.count}
                    </span>
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            {/* Star Rating */}
            <div className="flex flex-col gap-2 border-t border-border pt-3.5">
              <span
                id="hotel-star-heading"
                className="text-xs font-bold text-foreground"
              >
                Star Rating
              </span>
              <ToggleGroup
                multiple={false}
                orientation="vertical"
                spacing={1}
                value={[starFilter]}
                onValueChange={(vals) => {
                  const next = vals[0] as StarFilterKey | undefined
                  if (next) {
                    setStarFilter(next)
                    setVisibleLimit(PAGE_BATCH_SIZE)
                  }
                }}
                aria-labelledby="hotel-star-heading"
                className="w-full"
              >
                {starOptions.map((option) => (
                  <ToggleGroupItem
                    key={option.key}
                    value={option.key}
                    className="flex min-h-9 w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-primary-foreground data-pressed:bg-primary data-pressed:font-semibold data-pressed:text-primary-foreground motion-reduce:transition-none"
                  >
                    <span>{option.label}</span>
                    <span className="font-mono text-xs font-bold tabular-nums opacity-85">
                      {option.count}
                    </span>
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            {/* Room & Dining Checkboxes */}
            <div className="flex flex-col gap-2.5 border-t border-border pt-3.5">
              <span className="text-xs font-bold text-foreground">
                Room &amp; Dining Options
              </span>
              <label
                htmlFor="hotel-filter-shared"
                className="flex cursor-pointer items-center justify-between gap-2 text-xs text-foreground"
              >
                <span className="flex items-center gap-2">
                  <Checkbox
                    id="hotel-filter-shared"
                    checked={sharedOnly}
                    onCheckedChange={(checked) => {
                      setSharedOnly(checked === true)
                      setVisibleLimit(PAGE_BATCH_SIZE)
                    }}
                  />
                  <span className="font-medium">Shared Bed Available</span>
                </span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {facetCounts.shared}
                </span>
              </label>

              <label
                htmlFor="hotel-filter-dining"
                className="flex cursor-pointer items-center justify-between gap-2 text-xs text-foreground"
              >
                <span className="flex items-center gap-2">
                  <Checkbox
                    id="hotel-filter-dining"
                    checked={diningOnly}
                    onCheckedChange={(checked) => {
                      setDiningOnly(checked === true)
                      setVisibleLimit(PAGE_BATCH_SIZE)
                    }}
                  />
                  <span className="font-medium">Buffet / Dining Offered</span>
                </span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {facetCounts.dining}
                </span>
              </label>
            </div>

            {hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={resetFilters}
                className="min-h-10 w-full rounded-xl border-border bg-secondary text-xs font-semibold text-primary hover:border-primary"
              >
                <RotateCcw data-icon="inline-start" aria-hidden="true" />
                <span>Reset Filters</span>
              </Button>
            ) : null}
          </Card>
        </aside>

        {/* Right Property Cards List */}
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-9">
          {visibleHotels.length > 0 ? (
            <>
              {visibleHotels.map((hotel, idx) => {
                const displayName = formatHotelDisplayName(hotel.name)
                const realPhotoUrl = hasCustomHotelPhoto(hotel.imageUrl)
                const sanitizedGallery = collectSafeHotelGalleryUrls(
                  realPhotoUrl,
                  hotel.galleryUrls.filter(
                    (url) => !url.includes("images.unsplash.com")
                  )
                )
                const cardPhotoUrl = realPhotoUrl ?? sanitizedGallery[0] ?? null
                const photoCount = sanitizedGallery.length
                const showPhotoBadge =
                  hotel.galleryUrls.length > 0 && photoCount > 1
                const safeMapsUrl = sanitizeGoogleMapsUrl(hotel.googleMapsUrl)
                const walkMinutes =
                  typeof hotel.distanceMeters === "number"
                    ? Math.max(1, Math.round(hotel.distanceMeters / 80))
                    : null
                const hasVerifiedStars =
                  typeof hotel.starRating === "number" && hotel.starRating > 0
                const plannerHref = `/custom-umrah?preset=hotels_only&hotelId=${encodeURIComponent(
                  hotel.id
                )}`
                const packagesHref = `/umrah-packages?q=${encodeURIComponent(
                  displayName
                )}`

                return (
                  <article
                    key={hotel.id}
                    className="rounded-2xl border border-border bg-card p-4 shadow-2xs transition-colors hover:border-gold-border motion-reduce:transition-none sm:p-5"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-stretch sm:justify-between">
                      {/* Visual / Distance Anchor */}
                      {cardPhotoUrl ? (
                        <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl border border-border bg-secondary sm:h-auto sm:min-h-36 sm:w-44">
                          <Image
                            src={cardPhotoUrl}
                            alt={`${displayName} in ${cityLabel}`}
                            fill
                            sizes="(max-width: 640px) 100vw, 176px"
                            preload={idx === 0}
                            className="object-cover"
                            unoptimized={shouldBypassNextImageOptimization(
                              cardPhotoUrl
                            )}
                          />
                          {showPhotoBadge ? (
                            <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-primary/90 px-2 py-0.5 text-[11px] font-semibold text-primary-foreground shadow-sm tabular-nums">
                              <Images className="size-3" aria-hidden="true" />
                              <span>{photoCount} photos</span>
                            </span>
                          ) : null}
                        </div>
                      ) : (
                        <div className="flex w-full shrink-0 flex-col justify-between gap-2.5 rounded-xl border border-border bg-secondary/65 p-3.5 sm:w-40">
                          <div className="flex flex-col gap-2">
                            <span
                              className={cn(
                                "font-bold tracking-tight text-primary tabular-nums",
                                hotel.distanceMeters === null
                                  ? "text-sm leading-snug"
                                  : "text-xl leading-none"
                              )}
                            >
                              {hotel.distanceMeters === null
                                ? hotel.distanceLabel || "Distance on request"
                                : hotel.distanceMeters === 0
                                  ? "Courtyard"
                                  : `${hotel.distanceMeters} m`}
                            </span>
                            <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-border/80 bg-background px-2 py-1 text-xs font-semibold text-foreground tabular-nums">
                              {hotel.accessType === "shuttle" ? (
                                <>
                                  <Bus
                                    className="size-3.5 shrink-0 text-gold-text"
                                    aria-hidden="true"
                                  />
                                  <span>24/7 Shuttle</span>
                                </>
                              ) : walkMinutes !== null ? (
                                <>
                                  <Footprints
                                    className="size-3.5 shrink-0 text-primary"
                                    aria-hidden="true"
                                  />
                                  <span>~{walkMinutes} min walk</span>
                                </>
                              ) : (
                                <>
                                  <Footprints
                                    className="size-3.5 shrink-0 text-primary"
                                    aria-hidden="true"
                                  />
                                  <span>Distance on request</span>
                                </>
                              )}
                            </span>
                          </div>
                          <span className="text-xs font-medium text-muted-foreground">
                            {mosqueTarget}
                          </span>
                        </div>
                      )}

                      {/* Center Property Details */}
                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5">
                        <div className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base leading-snug font-bold tracking-[-0.015em] text-primary sm:text-lg">
                              {displayName}
                            </h3>
                            {hotel.isFeatured ? (
                              <Badge
                                variant="secondary"
                                className="h-auto rounded-md px-2 py-0.5 text-xs font-semibold text-gold-text"
                              >
                                Curated Pick
                              </Badge>
                            ) : null}
                          </div>

                          {hasVerifiedStars && hotel.starRating !== null ? (
                            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-gold-text">
                              <span
                                className="inline-flex items-center gap-0.5"
                                aria-hidden="true"
                              >
                                {Array.from({
                                  length: Math.min(
                                    5,
                                    Math.max(1, hotel.starRating)
                                  ),
                                }).map((_, starIdx) => (
                                  <Star
                                    key={starIdx}
                                    className="size-3.5 fill-current"
                                    aria-hidden="true"
                                  />
                                ))}
                              </span>
                              <span>
                                <span className="font-mono font-bold tabular-nums">
                                  {hotel.starRating}
                                </span>
                                -Star {cityLabel} Hotel
                              </span>
                            </div>
                          ) : null}
                        </div>

                        <div className="flex flex-col gap-1 text-xs leading-relaxed text-muted-foreground">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium text-foreground">
                              {hotel.distanceLabel}
                            </p>
                            {safeMapsUrl ? (
                              <a
                                href={safeMapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Open ${displayName} on Google Maps`}
                                className="inline-flex min-h-6 items-center gap-1 rounded-md border border-border bg-secondary/70 px-2 py-0.5 text-xs font-semibold text-primary transition-colors hover:border-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                              >
                                <MapPin
                                  className="size-3 shrink-0 text-gold-text"
                                  aria-hidden="true"
                                />
                                <span>Map</span>
                              </a>
                            ) : null}
                          </div>
                          {hotel.locationNotes ? (
                            <p>{hotel.locationNotes}</p>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="rounded-md bg-secondary px-2 py-1 font-medium text-foreground">
                            <strong className="font-semibold text-primary">
                              Occupancy:
                            </strong>{" "}
                            {formatRoomTypesSummary(
                              hotel.availableRoomTypes,
                              hotel.allowsSharedRooms
                            )}
                          </span>
                          <span className="rounded-md bg-secondary px-2 py-1 font-medium text-foreground">
                            <strong className="font-semibold text-primary">
                              Dining:
                            </strong>{" "}
                            {formatMealPlansSummary(hotel.availableMealPlans)}
                          </span>
                          {hotel.amenities.slice(0, 3).map((amenity) => (
                            <span
                              key={amenity}
                              className="rounded-md border border-border/80 bg-background px-2 py-1 text-muted-foreground"
                            >
                              {amenity}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Right Action & Tariff Column */}
                      <div className="flex flex-col justify-between gap-3 border-t border-border/70 pt-3 sm:w-52 sm:shrink-0 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
                        <div className="flex flex-col gap-1">
                          <Badge
                            variant="outline"
                            className="h-auto w-fit max-w-full rounded-md border-gold-border bg-background px-2.5 py-1 text-left text-xs leading-snug font-semibold whitespace-normal text-gold-text"
                          >
                            {LIVE_RATE_CONFIRMATION_LABEL}
                          </Badge>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            Adults + Children beds (Infants ={" "}
                            <span className="font-mono font-semibold">0</span>{" "}
                            beds)
                          </p>
                        </div>

                        <div className="flex flex-col gap-2">
                          <Link
                            href={plannerHref}
                            rel="nofollow"
                            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                          >
                            <span>Select in Planner</span>
                            <ArrowRight
                              className="size-3.5 shrink-0"
                              aria-hidden="true"
                            />
                          </Link>
                          <Link
                            href={packagesHref}
                            className="inline-flex min-h-9 items-center justify-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                          >
                            View Packages
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}

              {remainingCount > 0 ? (
                <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-4 shadow-2xs sm:flex-row">
                  <span className="text-xs font-medium text-muted-foreground tabular-nums">
                    Showing{" "}
                    <span className="font-mono font-bold text-primary">
                      {visibleHotels.length}
                    </span>{" "}
                    of{" "}
                    <span className="font-mono font-bold text-foreground">
                      {filteredHotels.length}
                    </span>{" "}
                    matching {cityLabel} hotels ({remainingCount} more)
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setVisibleLimit((prev) => prev + PAGE_BATCH_SIZE)
                    }
                    className="min-h-10 rounded-xl border-border bg-secondary px-4 text-xs font-semibold text-primary hover:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Show More Properties
                  </Button>
                </div>
              ) : null}
            </>
          ) : (
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-card p-6 shadow-2xs sm:p-8">
              <div className="flex flex-col gap-2">
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-secondary text-gold-text">
                  <Building2 className="size-5" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-bold tracking-[-0.015em] text-primary">
                  No {cityLabel} Properties Match These Filters
                </h3>
                <p className="max-w-xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Clear one or more proximity, star rating, or dining filters to
                  compare all verified {cityLabel} hotels near {mosqueTarget}.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {hasActiveFilters ? (
                  <Button
                    type="button"
                    onClick={resetFilters}
                    className="min-h-10 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground hover:bg-primary/90"
                  >
                    <RotateCcw data-icon="inline-start" aria-hidden="true" />
                    <span>Reset Filters</span>
                  </Button>
                ) : null}
                <a
                  href={whatsappInquiryHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-gold-border bg-secondary px-4 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <MessageCircle className="size-3.5" aria-hidden="true" />
                  <span>WhatsApp Hotel Desk</span>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
