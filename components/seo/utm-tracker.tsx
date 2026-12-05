"use client"

import { useEffect, useSyncExternalStore } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { toWaMeUrl } from "@/components/public/public-utils"
import {
  captureFirstTouchAttribution,
  formatWhatsAppAttributionSuffix,
  readStoredAttribution,
  UTM_STORAGE_KEY,
} from "@/lib/seo/utm"

export const UTM_UPDATED_EVENT = "art:utm-updated"

/**
 * Subscribes to first-touch attribution updates within the active tab (`art:utm-updated`)
 * and across browser storage events (`storage`).
 */
export function subscribeToStoredAttribution(
  onStoreChange: () => void
): () => void {
  if (typeof window === "undefined") {
    return () => {}
  }

  const handleStorage = (event: StorageEvent) => {
    if (!event.key || event.key === UTM_STORAGE_KEY) {
      onStoreChange()
    }
  }

  window.addEventListener(UTM_UPDATED_EVENT, onStoreChange)
  window.addEventListener("storage", handleStorage)
  return () => {
    window.removeEventListener(UTM_UPDATED_EVENT, onStoreChange)
    window.removeEventListener("storage", handleStorage)
  }
}

/**
 * React hook returning a canonical `wa.me` link enriched with first-touch attribution
 * (`formatWhatsAppAttributionSuffix`) as soon as `UtmTracker` commits `sessionStorage`.
 */
export function useTrackedWaMeUrl(
  basePhone: string | null | undefined,
  baseMessage: string,
  fallbackDigits?: string
): string {
  const pathname = usePathname()
  const attributionSuffix = useSyncExternalStore(
    subscribeToStoredAttribution,
    () => formatWhatsAppAttributionSuffix(readStoredAttribution(), pathname),
    () => ""
  )

  const composed = baseMessage
    ? `${baseMessage}${attributionSuffix}`
    : attributionSuffix.trim() || undefined

  return toWaMeUrl(basePhone, composed, fallbackDigits)
}

/**
 * First-touch UTM, landing-page, and external HTTP referrer listener (`SEO-004`, `S14-002`).
 * Must be mounted inside `<Suspense fallback={null}>` in `app/(public)/layout.tsx`
 * so public pages preserve full static / ISR rendering without dynamic searchParams bailout.
 */
export function UtmTracker(): null {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const searchString = searchParams.toString()

  useEffect(() => {
    captureFirstTouchAttribution({
      pathname: pathname || "/",
      search: searchString ? `?${searchString}` : "",
    })
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(UTM_UPDATED_EVENT))
    }
  }, [pathname, searchString])

  return null
}
