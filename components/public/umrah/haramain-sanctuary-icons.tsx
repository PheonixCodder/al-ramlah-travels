import * as React from "react"
import Image from "next/image"
import { shouldBypassNextImageOptimization } from "@/components/seo/umrah-pricing-helpers"
import { cn } from "@/lib/utils"

export interface SanctuaryIconProps extends React.SVGProps<SVGSVGElement> {
  className?: string
}

/**
 * Crisp geometric Holy Kaaba SVG icon with Kiswah Hizam band.
 */
export function KaabaIcon({
  className,
  ...props
}: SanctuaryIconProps): React.ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("size-4 shrink-0", className)}
      {...props}
    >
      <path d="M4 6.5 12 3l8 3.5V18l-8 3-8-3V6.5Z" />
      <path d="M4 10.25 12 13l8-2.75" />
      <path d="M12 13v8" />
      <path d="M8.5 14.5v3.25" />
    </svg>
  )
}

/**
 * Crisp geometric Masjid an-Nabawi Dome & Minaret SVG icon.
 */
export function MadinahDomeIcon({
  className,
  ...props
}: SanctuaryIconProps): React.ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("size-4 shrink-0", className)}
      {...props}
    >
      <path d="M10.5 5.5v1.75" />
      <path d="M4.5 14.5c0-3.6 2.7-6.5 6-7.25 3.3.75 6 3.65 6 7.25" />
      <path d="M3.5 14.5h14V20h-14v-5.5Z" />
      <path d="M19.5 6v14" />
      <path d="M18 9h3" />
      <path d="M2.5 20h19" />
      <path d="M9 20v-2.75a1.5 1.5 0 0 1 3 0V20" />
    </svg>
  )
}

export function sanitizeSanctuaryHotelImageUrl(
  rawUrl: string | null | undefined
): string | null {
  if (typeof rawUrl !== "string") return null
  const trimmed = rawUrl.trim()
  if (
    !trimmed ||
    trimmed.includes("images.unsplash.com") ||
    trimmed.includes("/brand/og-share")
  ) {
    return null
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === "https:" ? trimmed : null
  } catch {
    return null
  }
}

export interface SanctuaryHotelThumbProps {
  city: "makkah" | "madinah"
  hotelName: string
  imageUrl?: string | null
  className?: string
}

/**
 * Compact 56x44 rounded hotel thumbnail for matrix rows & mobile cards.
 * Falls back to a refined Haramain Sanctuary emblem tile when no verified photo exists.
 */
export function SanctuaryHotelThumb({
  city,
  hotelName,
  imageUrl,
  className,
}: SanctuaryHotelThumbProps): React.ReactElement {
  const safeUrl = sanitizeSanctuaryHotelImageUrl(imageUrl)

  if (safeUrl) {
    return (
      <div
        className={cn(
          "relative h-11 w-14 shrink-0 overflow-hidden rounded-xl border border-border bg-secondary",
          className
        )}
      >
        <Image
          src={safeUrl}
          alt={hotelName}
          fill
          sizes="56px"
          unoptimized={shouldBypassNextImageOptimization(safeUrl)}
          className="object-cover"
        />
      </div>
    )
  }

  const isMakkah = city === "makkah"
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-11 w-14 shrink-0 items-center justify-center rounded-xl border",
        isMakkah
          ? "border-primary/20 bg-primary text-gold"
          : "border-gold-border/50 bg-accent/80 text-primary",
        className
      )}
    >
      {isMakkah ? (
        <KaabaIcon className="size-5" />
      ) : (
        <MadinahDomeIcon className="size-5" />
      )}
    </div>
  )
}

export interface SanctuaryHotelBannerProps {
  city: "makkah" | "madinah"
  hotelName: string
  nights: number
  imageUrl?: string | null
  stars?: number | null
  className?: string
}

/**
 * 16:10 Showcase Banner for the Package Detail Page's Makkah & Madinah Hotel Cards.
 * Renders verified hotel photography when available, or an authored Haramain Sanctuary
 * architectural panel when the hotel has no photo yet (zero fake stock photography).
 */
export function SanctuaryHotelBanner({
  city,
  hotelName,
  nights,
  imageUrl,
  stars,
  className,
}: SanctuaryHotelBannerProps): React.ReactElement {
  const safeUrl = sanitizeSanctuaryHotelImageUrl(imageUrl)
  const isMakkah = city === "makkah"
  const cityLabel = isMakkah ? "Makkah" : "Madinah"
  const fullSacredName = isMakkah
    ? "Makkah Al-Mukarramah"
    : "Al-Madinah Al-Munawwarah"

  return (
    <div
      className={cn(
        "relative aspect-[16/10] w-full overflow-hidden border-b border-border",
        isMakkah ? "bg-sidebar text-white" : "bg-secondary text-primary",
        className
      )}
    >
      {safeUrl ? (
        <>
          <Image
            src={safeUrl}
            alt={hotelName}
            fill
            sizes="(max-width: 768px) 100vw, 380px"
            unoptimized={shouldBypassNextImageOptimization(safeUrl)}
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/25"
          />
        </>
      ) : (
        <div
          className={cn(
            "relative flex h-full w-full flex-col items-center justify-center gap-2.5 p-6 text-center",
            isMakkah
              ? "bg-sidebar text-sidebar-foreground"
              : "bg-accent/55 text-primary"
          )}
        >
          <div
            aria-hidden="true"
            className={cn(
              "bg-haramain-dark-pattern pointer-events-none absolute inset-0",
              isMakkah ? "opacity-35" : "opacity-15"
            )}
          />
          <div
            className={cn(
              "relative z-10 flex size-12 items-center justify-center rounded-2xl border",
              isMakkah
                ? "border-gold/35 bg-sidebar-accent text-gold"
                : "border-gold-border/60 bg-card text-primary"
            )}
          >
            {isMakkah ? (
              <KaabaIcon className="size-6" />
            ) : (
              <MadinahDomeIcon className="size-6" />
            )}
          </div>
          <span
            className={cn(
              "relative z-10 text-xs font-semibold",
              isMakkah ? "text-gold" : "text-gold-text"
            )}
          >
            {fullSacredName}
          </span>
        </div>
      )}

      {/* Top Overlay Badges */}
      <div className="absolute top-3 right-3 left-3 z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/95 px-3 py-1 text-xs font-semibold text-primary-foreground shadow-sm">
          {isMakkah ? (
            <KaabaIcon className="size-3.5 text-gold" />
          ) : (
            <MadinahDomeIcon className="size-3.5 text-gold" />
          )}
          <span>
            {cityLabel} ({nights} {nights === 1 ? "Night" : "Nights"})
          </span>
        </span>

        {typeof stars === "number" && stars >= 1 ? (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-card/95 px-2.5 py-1 text-xs font-bold text-gold-text shadow-sm">
            <span className="font-mono tabular-nums">{stars}</span>
            <span>-Star</span>
          </span>
        ) : null}
      </div>
    </div>
  )
}
