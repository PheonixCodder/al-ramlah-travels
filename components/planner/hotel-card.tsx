"use client"

import React, { useState } from "react"
import NextImage, { type ImageProps } from "next/image"
import {
  Star,
  Footprints,
  Bus,
  Check,
  Sparkles,
  ArrowRight,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { LIVE_RATE_CONFIRMATION_LABEL } from "@/lib/constants/brand"
import { sanitizeSafeHotelPhotoUrl } from "@/lib/domain/hotel-canonical"
import { formatHotelDisplayName } from "@/lib/umrah/display-formatters"
import { cn } from "@/lib/utils"
import type { PlannerHotelItem } from "./planner-context"

const Image = (
  typeof NextImage === "object" &&
  NextImage !== null &&
  "default" in NextImage &&
  (NextImage as { default?: React.ComponentType<ImageProps> }).default
    ? (NextImage as { default: React.ComponentType<ImageProps> }).default
    : NextImage
) as React.ComponentType<ImageProps>

interface HotelCardProps {
  hotel: PlannerHotelItem
  isSelected: boolean
  onSelect: () => void
  headingLevel?: "h4" | "span"
}

function isConfiguredImageHost(src: string): boolean {
  if (src.startsWith("/")) return true
  try {
    const parsed = new URL(src)
    if (parsed.protocol !== "https:") return false
    const host = parsed.hostname.toLowerCase()
    return (
      host === "r2.alramlahtravels.com" ||
      host === "assets.alramlahtravels.com" ||
      host.endsWith(".r2.dev") ||
      host.endsWith(".r2.cloudflarestorage.com") ||
      host.endsWith(".public.blob.vercel-storage.com")
    )
  } catch {
    return false
  }
}

function formatStarTierLabel(starRating: number): string {
  if (starRating === 5) return "5-Star Luxury"
  if (starRating === 4) return "4-Star Premium"
  if (starRating === 3) return "3-Star Comfort"
  if (starRating === 2) return "2-Star Standard"
  return `${starRating}-Star`
}

export function HotelCard({
  hotel,
  isSelected,
  onSelect,
  headingLevel = "h4",
}: HotelCardProps) {
  const isWalking = hotel.accessType === "walking"
  const displayHotelName = formatHotelDisplayName(hotel.name)
  const safePhotoUrl = sanitizeSafeHotelPhotoUrl(hotel.imageUrl)
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null)
  const showPhoto = Boolean(safePhotoUrl && failedPhotoUrl !== safePhotoUrl)

  const verifiedStarRating =
    typeof hotel.starRating === "number" &&
    Number.isFinite(hotel.starRating) &&
    hotel.starRating >= 1
      ? Math.min(7, Math.floor(hotel.starRating))
      : null

  const HeadingTag = headingLevel

  return (
    <Card
      onClick={onSelect}
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onSelect()
        }
      }}
      className={cn(
        "group relative flex cursor-pointer flex-col gap-0 overflow-hidden rounded-2xl border py-0 text-left ring-0 transition-colors focus-visible:ring-2 focus-visible:ring-ring active:opacity-95 motion-reduce:transition-none",
        isSelected
          ? "border-primary bg-card ring-2 ring-primary"
          : "border-border bg-secondary/40 hover:border-gold-border hover:bg-card"
      )}
    >
      {/* Top Image Banner (strictly rendered when a safe, non-errored hotel photo URL exists) */}
      {showPhoto && safePhotoUrl && (
        <div className="relative h-44 w-full shrink-0 overflow-hidden bg-primary">
          <Image
            src={safePhotoUrl}
            alt={displayHotelName}
            fill
            sizes="(max-width: 640px) 100vw, 50vw"
            unoptimized={!isConfiguredImageHost(safePhotoUrl)}
            className="object-cover"
            onError={() => setFailedPhotoUrl(safePhotoUrl)}
          />

          {/* Gradient Overlay for Top and Bottom readability */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/35" />

          {/* Top-Left Access Type Badge (Walking / Shuttle) */}
          <Badge className="absolute top-2.5 left-2.5 rounded-md border border-white/15 bg-sidebar px-2.5 py-1 text-xs font-semibold text-sidebar-foreground">
            {isWalking ? (
              <>
                <Footprints
                  className="size-3.5 text-status-success-bg"
                  aria-hidden="true"
                />
                <span>Walking Distance</span>
              </>
            ) : (
              <>
                <Bus className="size-3.5 text-gold" aria-hidden="true" />
                <span>24/7 Free Shuttle</span>
              </>
            )}
          </Badge>

          {/* Top-Right Badge: Selected or Featured */}
          {isSelected ? (
            <Badge className="absolute top-2.5 right-2.5 rounded-md border border-gold-border bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">
              <Check
                className="size-3 stroke-[3] text-gold"
                aria-hidden="true"
              />
              <span>Selected Property</span>
            </Badge>
          ) : hotel.isFeatured ? (
            <Badge className="absolute top-2.5 right-2.5 rounded-md bg-gold px-2.5 py-1 text-xs font-bold text-gold-foreground">
              <Sparkles className="size-3" aria-hidden="true" />
              <span>Courtyard Pick</span>
            </Badge>
          ) : null}

          {/* Bottom-Left: Verified Star Rating Pill */}
          {verifiedStarRating !== null && (
            <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 rounded-md border border-white/15 bg-sidebar/95 px-2.5 py-1">
              <div className="flex items-center gap-0.5" aria-hidden="true">
                {Array.from({ length: verifiedStarRating }).map((_, i) => (
                  <Star key={i} className="size-3 fill-gold text-gold" />
                ))}
              </div>
              <span className="ml-0.5 text-xs font-bold text-sidebar-foreground">
                {formatStarTierLabel(verifiedStarRating)}
              </span>
            </div>
          )}

          {/* Bottom-Right: Invariant #2 — Never expose raw hotel rates; display Live Rate badge */}
          <Badge
            variant="outline"
            className="absolute right-2.5 bottom-2.5 rounded-md border-gold-border/60 bg-sidebar/95 px-2 py-0.5 text-xs font-semibold text-sidebar-foreground"
          >
            {LIVE_RATE_CONFIRMATION_LABEL}
          </Badge>
        </div>
      )}

      {/* Full-Width Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="flex flex-col gap-2.5">
          {/* Compact Photo-Optional Header Row when no photo banner is rendered */}
          {!showPhoto && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  variant="outline"
                  className="rounded-md border-border bg-card px-2 py-0.5 text-xs font-semibold text-primary"
                >
                  {isWalking ? (
                    <>
                      <Footprints
                        className="size-3.5 text-gold-text"
                        aria-hidden="true"
                      />
                      <span>Walking Distance</span>
                    </>
                  ) : (
                    <>
                      <Bus
                        className="size-3.5 text-gold-text"
                        aria-hidden="true"
                      />
                      <span>24/7 Free Shuttle</span>
                    </>
                  )}
                </Badge>

                {verifiedStarRating !== null && (
                  <Badge
                    variant="outline"
                    className="rounded-md border-gold-border/60 bg-secondary px-2 py-0.5 text-xs font-bold text-gold-text"
                  >
                    <Star
                      className="size-3 fill-gold text-gold"
                      aria-hidden="true"
                    />
                    <span>{formatStarTierLabel(verifiedStarRating)}</span>
                  </Badge>
                )}
              </div>

              {isSelected ? (
                <Badge className="rounded-md bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground">
                  <Check
                    className="size-3 stroke-[3] text-gold"
                    aria-hidden="true"
                  />
                  <span>Selected Property</span>
                </Badge>
              ) : hotel.isFeatured ? (
                <Badge className="rounded-md bg-gold px-2.5 py-0.5 text-xs font-bold text-gold-foreground">
                  <Sparkles className="size-3" aria-hidden="true" />
                  <span>Courtyard Pick</span>
                </Badge>
              ) : null}
            </div>
          )}

          {/* Hotel Name */}
          <HeadingTag className="block text-base leading-snug font-bold text-primary transition-colors group-hover:text-gold-text motion-reduce:transition-none">
            {displayHotelName}
          </HeadingTag>

          {/* Distance & Live Rate Row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant="outline"
              className="rounded-md border-border bg-secondary px-2.5 py-1 text-xs font-semibold text-primary"
            >
              <Footprints
                className="size-3.5 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <span>{hotel.distanceLabel}</span>
            </Badge>

            {!showPhoto && (
              <Badge
                variant="outline"
                className="rounded-md border-gold-border/60 bg-secondary px-2 py-1 text-xs font-semibold text-gold-text"
              >
                {LIVE_RATE_CONFIRMATION_LABEL}
              </Badge>
            )}
          </div>

          {/* Location Note (if present) */}
          {hotel.locationNotes && (
            <p className="line-clamp-2 text-xs leading-snug text-muted-foreground">
              {hotel.locationNotes}
            </p>
          )}

          {/* Key Amenities */}
          {hotel.amenities && hotel.amenities.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {hotel.amenities.slice(0, 4).map((amenity, idx) => (
                <Badge
                  key={idx}
                  variant="secondary"
                  className="rounded-md border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground"
                >
                  {amenity}
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Card Footer */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
          <span className="text-xs font-medium text-muted-foreground">
            {hotel.city === "makkah"
              ? "Makkah Holy City"
              : "Madinah Al-Munawwarah"}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors motion-reduce:transition-none",
              isSelected
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-secondary text-primary group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground"
            )}
          >
            {isSelected ? (
              <>
                <Check
                  className="size-3.5 stroke-[3] text-gold"
                  aria-hidden="true"
                />
                <span>Selected Property</span>
              </>
            ) : (
              <>
                <span>Select Hotel</span>
                <ArrowRight
                  className="size-3.5 text-gold-text group-hover:text-gold"
                  aria-hidden="true"
                />
              </>
            )}
          </span>
        </div>
      </div>
    </Card>
  )
}
