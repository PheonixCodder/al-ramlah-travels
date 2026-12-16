"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { trackPublicEvent } from "@/lib/observability/analytics-events"

/**
 * Client tracker mounted on `app/not-found.tsx` to record non-PII 404 hits
 * (`not_found_viewed`) once per distinct pathname when public analytics is active (`Spec 0053`).
 */
export function NotFoundTracker(): null {
  const pathname = usePathname()
  const trackedPathRef = React.useRef<string | null>(null)

  React.useEffect(() => {
    const currentPath =
      pathname ||
      (typeof window !== "undefined" ? window.location.pathname : "/") ||
      "/"
    if (trackedPathRef.current === currentPath) {
      return
    }

    const hasReferrer =
      typeof document !== "undefined" && Boolean(document.referrer)

    const emit = (): boolean =>
      trackPublicEvent("not_found_viewed", {
        pathname: currentPath,
        has_referrer: hasReferrer,
      })

    if (emit()) {
      trackedPathRef.current = currentPath
      return
    }

    let cancelled = false
    const retryTimer = setTimeout(() => {
      if (cancelled || trackedPathRef.current === currentPath) {
        return
      }
      if (emit()) {
        trackedPathRef.current = currentPath
      }
    }, 250)

    return () => {
      cancelled = true
      clearTimeout(retryTimer)
    }
  }, [pathname])

  return null
}
