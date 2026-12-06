"use client"

import { Analytics } from "@vercel/analytics/react"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { sanitizeVercelAnalyticsEvent } from "@/lib/observability/privacy"

/**
 * Client-side Vercel Web Analytics & Speed Insights boundary (`Spec 0037`).
 *
 * Wraps `<Analytics />` and `<SpeedInsights />` inside a Client Component so
 * `beforeSend={sanitizeVercelAnalyticsEvent}` executes in the browser without
 * crossing the Next.js RSC serialization boundary:
 * - Drops `/admin/*`, `/documents/[token]`, `/voucher/[token]`, and `/quote/*` beacons (`null`).
 * - Strips sensitive query parameters (`?trackRef=`, `?token=`, `?phone=`, `?email=`) on public pages.
 */
export function VercelTelemetry() {
  return (
    <>
      <Analytics beforeSend={sanitizeVercelAnalyticsEvent} />
      <SpeedInsights beforeSend={sanitizeVercelAnalyticsEvent} />
    </>
  )
}
