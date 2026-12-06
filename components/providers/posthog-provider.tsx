"use client"

import * as React from "react"
import { usePathname, useSearchParams } from "next/navigation"
import posthog from "posthog-js"
import { registerPublicAnalyticsCaptureHandler } from "@/lib/observability/analytics-events"
import {
  isAnalyticsExcludedPath,
  redactSensitiveUrl,
} from "@/lib/observability/privacy"

/**
 * Public-Only PostHog Product Analytics & Masked Session Replay Provider (`Spec 0037`).
 *
 * - Mounted inside `<Suspense fallback={null}>` in `app/(public)/layout.tsx` so SSG/ISR
 *   public routes never bail out to dynamic SSR (`CONST-SEO-05`).
 * - Proxies all script and event traffic through first-party `/ingest` (`connect-src 'self'`).
 * - Hard-disables PostHog and stops session recording whenever the visitor enters
 *   `/documents/[token]`, `/voucher/[token]`, `/quote/*`, or `/admin/*` (`CONST-SEC-06`).
 * - Enforces `maskAllInputs: true` and `person_profiles: "identified_only"`.
 */

let posthogInitialized = false

function resolvePostHogUiHost(): string {
  const region = process.env.NEXT_PUBLIC_POSTHOG_REGION?.trim().toLowerCase()
  return region === "eu" ? "https://eu.posthog.com" : "https://us.posthog.com"
}

function PostHogRouteObserver(): null {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const searchString = searchParams.toString()

  React.useEffect(() => {
    const apiKey = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim()
    if (!apiKey || /^(replace-with-|placeholder|your[-_])/i.test(apiKey)) {
      registerPublicAnalyticsCaptureHandler(null)
      return
    }

    const currentPath = pathname || "/"
    if (isAnalyticsExcludedPath(currentPath)) {
      registerPublicAnalyticsCaptureHandler(null)
      if (posthogInitialized) {
        posthog.stopSessionRecording()
        posthog.opt_out_capturing()
      }
      return
    }

    if (!posthogInitialized) {
      posthog.init(apiKey, {
        api_host: "/ingest",
        ui_host: resolvePostHogUiHost(),
        person_profiles: "identified_only",
        capture_pageview: false,
        capture_pageleave: true,
        autocapture: true,
        disable_session_recording: false,
        session_recording: {
          maskAllInputs: true,
          maskTextSelector: "[data-ph-mask]",
        },
        sanitize_properties: (properties) => {
          if (typeof properties["$current_url"] === "string") {
            properties["$current_url"] = redactSensitiveUrl(
              properties["$current_url"]
            )
          }
          if (typeof properties["$pathname"] === "string") {
            properties["$pathname"] = redactSensitiveUrl(
              properties["$pathname"]
            )
          }
          return properties
        },
      })
      posthogInitialized = true
    } else if (posthog.has_opted_out_capturing()) {
      posthog.opt_in_capturing()
      posthog.startSessionRecording()
    }

    registerPublicAnalyticsCaptureHandler((eventName, props) => {
      posthog.capture(eventName, props)
    })

    const rawUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${currentPath}${searchString ? `?${searchString}` : ""}`
        : currentPath
    posthog.capture("$pageview", {
      $current_url: redactSensitiveUrl(rawUrl),
    })

    return () => {
      registerPublicAnalyticsCaptureHandler(null)
    }
  }, [pathname, searchString])

  return null
}

export function PostHogPublicProvider(): React.ReactElement {
  return (
    <React.Suspense fallback={null}>
      <PostHogRouteObserver />
    </React.Suspense>
  )
}
