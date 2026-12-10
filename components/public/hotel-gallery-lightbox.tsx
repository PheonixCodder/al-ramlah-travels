"use client"

import * as React from "react"
import { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Images,
  MapPin,
  X,
} from "lucide-react"
import { shouldBypassNextImageOptimization } from "@/components/seo/umrah-pricing-helpers"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { sanitizeGoogleMapsUrl } from "@/lib/domain/hotel-canonical"
import { cn } from "@/lib/utils"

export interface HotelGalleryLightboxProps {
  hotelName: string
  cityLabel: "Makkah" | "Madinah"
  imageUrl?: string | null
  galleryUrls?: string[]
  googleMapsUrl?: string | null
}

function sanitizeSafePhotoUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed
  }
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === "https:" ? trimmed : null
  } catch {
    return null
  }
}

/**
 * Deduplicates safe HTTPS or root-relative hotel image URLs (`imageUrl` first, then `galleryUrls`).
 */
export function collectSafeHotelGalleryUrls(
  imageUrl?: string | null,
  galleryUrls?: ReadonlyArray<string> | null
): string[] {
  const seen = new Set<string>()
  const result: string[] = []

  const pushCandidate = (candidate: string | null | undefined) => {
    const safe = sanitizeSafePhotoUrl(candidate)
    if (!safe || seen.has(safe)) return
    seen.add(safe)
    result.push(safe)
  }

  pushCandidate(imageUrl)
  if (Array.isArray(galleryUrls)) {
    for (const url of galleryUrls) {
      pushCandidate(url)
    }
  }

  return result
}

export function HotelGalleryLightbox({
  hotelName,
  cityLabel,
  imageUrl,
  galleryUrls,
  googleMapsUrl,
}: HotelGalleryLightboxProps): React.ReactElement | null {
  const images = useMemo(
    () => collectSafeHotelGalleryUrls(imageUrl, galleryUrls),
    [imageUrl, galleryUrls]
  )
  const safeMapsUrl = useMemo(
    () => sanitizeGoogleMapsUrl(googleMapsUrl),
    [googleMapsUrl]
  )

  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  const safeActiveIndex =
    images.length > 0 ? Math.min(activeIndex, images.length - 1) : 0

  const goPrev = useCallback(() => {
    if (images.length <= 1) return
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length)
  }, [images.length])

  const goNext = useCallback(() => {
    if (images.length <= 1) return
    setActiveIndex((prev) => (prev + 1) % images.length)
  }, [images.length])

  const openAt = useCallback((index: number) => {
    setActiveIndex(index)
    setOpen(true)
  }, [])

  useEffect(() => {
    if (!open || images.length === 0) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === "ArrowLeft") {
        event.preventDefault()
        goPrev()
      } else if (event.key === "ArrowRight") {
        event.preventDefault()
        goNext()
      } else if (event.key === "Escape") {
        setOpen(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open, images.length, goPrev, goNext])

  if (images.length === 0) {
    return null
  }

  const primaryUrl = images[0]!
  const visibleThumbnails = images.slice(0, 6)
  const extraPhotosCount = Math.max(0, images.length - visibleThumbnails.length)
  const currentLightboxUrl = images[safeActiveIndex] ?? primaryUrl

  return (
    <div className="flex flex-col gap-2.5">
      <button
        type="button"
        onClick={() => openAt(0)}
        aria-label={`Open ${hotelName} photo gallery (${images.length} ${images.length === 1 ? "photo" : "photos"})`}
        className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border bg-secondary text-left transition-colors hover:border-gold-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
      >
        <Image
          src={primaryUrl}
          alt={`${hotelName} in ${cityLabel}`}
          fill
          preload
          sizes="(max-width: 1024px) 100vw, 480px"
          unoptimized={shouldBypassNextImageOptimization(primaryUrl)}
          className="object-cover"
        />
        <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1.5 rounded-lg bg-primary/90 px-2.5 py-1 text-xs font-semibold text-primary-foreground shadow-sm">
          <Images className="size-3.5" aria-hidden="true" />
          <span className="tabular-nums">
            {images.length === 1 ? "View photo" : `${images.length} photos`}
          </span>
        </span>
      </button>

      {images.length > 1 ? (
        <div
          role="group"
          aria-label={`${hotelName} gallery thumbnails`}
          className="grid grid-cols-3 gap-2 sm:grid-cols-6"
        >
          {visibleThumbnails.map((thumbUrl, idx) => {
            const isOverflowTile = idx === 5 && extraPhotosCount > 0
            return (
              <button
                key={thumbUrl}
                type="button"
                onClick={() => openAt(idx)}
                aria-label={
                  isOverflowTile
                    ? `View all ${images.length} photos of ${hotelName}`
                    : `View ${hotelName} photo ${idx + 1} of ${images.length}`
                }
                className="relative aspect-[16/10] overflow-hidden rounded-xl border border-border bg-secondary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                <Image
                  src={thumbUrl}
                  alt={`${hotelName} preview ${idx + 1}`}
                  fill
                  sizes="96px"
                  unoptimized={shouldBypassNextImageOptimization(thumbUrl)}
                  className="object-cover"
                />
                {isOverflowTile ? (
                  <span className="absolute inset-0 flex items-center justify-center bg-primary/80 px-1 text-center text-[11px] font-bold text-primary-foreground tabular-nums">
                    +{extraPhotosCount} photos
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      ) : null}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="flex max-h-[92vh] w-full max-w-[calc(100%-2rem)] flex-col gap-3 overflow-hidden rounded-2xl border border-border bg-card p-3 sm:max-w-4xl sm:p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
            <div className="min-w-0 flex-1">
              <DialogTitle className="truncate text-sm font-bold text-primary sm:text-base">
                {hotelName} ({cityLabel})
              </DialogTitle>
              <DialogDescription className="sr-only">
                Keyboard accessible photo gallery for {hotelName} in{" "}
                {cityLabel}. Use Left and Right arrow keys to switch photos and
                Escape to close.
              </DialogDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                aria-live="polite"
                className="rounded-lg bg-secondary px-2.5 py-1 font-mono text-xs font-semibold text-foreground tabular-nums"
              >
                {safeActiveIndex + 1} / {images.length}
              </span>

              {safeMapsUrl ? (
                <a
                  href={safeMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                >
                  <MapPin
                    className="size-3.5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>Open in Google Maps</span>
                  <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                </a>
              ) : null}

              <DialogClose
                render={
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    aria-label="Close photo gallery"
                    className="min-h-9 bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  />
                }
              >
                <X data-icon="inline-start" aria-hidden="true" />
                <span>Close</span>
              </DialogClose>
            </div>
          </div>

          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-secondary">
            <Image
              src={currentLightboxUrl}
              alt={`${hotelName} in ${cityLabel} photo ${safeActiveIndex + 1} of ${images.length}`}
              fill
              sizes="(max-width: 1024px) 100vw, 896px"
              unoptimized={shouldBypassNextImageOptimization(currentLightboxUrl)}
              className="object-contain"
            />

            {images.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous photo"
                  className="absolute top-1/2 left-2.5 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-primary/90 text-primary-foreground shadow-md transition-colors hover:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold motion-reduce:transition-none"
                >
                  <ChevronLeft className="size-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next photo"
                  className="absolute top-1/2 right-2.5 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-primary/90 text-primary-foreground shadow-md transition-colors hover:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold motion-reduce:transition-none"
                >
                  <ChevronRight className="size-5" aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>

          {images.length > 1 ? (
            <div
              role="group"
              aria-label="Select hotel photo"
              className="flex items-center gap-2 overflow-x-auto pb-1"
            >
              {images.map((url, idx) => {
                const isSelected = idx === safeActiveIndex
                return (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Show photo ${idx + 1} of ${images.length}`}
                    aria-pressed={isSelected}
                    className={cn(
                      "relative h-12 w-20 shrink-0 overflow-hidden rounded-lg border bg-secondary transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none",
                      isSelected
                        ? "border-primary ring-2 ring-primary"
                        : "border-border opacity-75 hover:opacity-100"
                    )}
                  >
                    <Image
                      src={url}
                      alt={`${hotelName} thumbnail ${idx + 1}`}
                      fill
                      sizes="80px"
                      unoptimized={shouldBypassNextImageOptimization(url)}
                      className="object-cover"
                    />
                  </button>
                )
              })}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
