"use client"

import * as React from "react"
import { usePathname, useSearchParams } from "next/navigation"
import posthog from "posthog-js"
import {
  registerPublicAnalyticsCaptureHandler,
  trackPublicEvent,
} from "@/lib/observability/analytics-events"
import {
  isAnalyticsAllowedHost,
  isAnalyticsExcludedPath,
  redactSensitiveUrl,
} from "@/lib/observability/privacy"

/**
 * Public-Only PostHog Product Analytics & Masked Session Replay Provider (`Spec 0037`, `Spec 0053`).
 *
 * - Mounted inside `<Suspense fallback={null}>` in `app/(public)/layout.tsx` so SSG/ISR
 *   public routes never bail out to dynamic SSR (`CONST-SEO-05`).
 * - Gates initialization and capture strictly on canonical production hosts (`isAnalyticsAllowedHost`).
 * - Proxies all script and event traffic through first-party `/ingest` (`connect-src 'self'`).
 * - Hard-disables PostHog and stops session recording whenever the visitor enters
 *   `/documents/[token]`, `/voucher/[token]`, `/quote/*`, or `/admin/*` (`CONST-SEC-06`).
 * - Enforces `maskAllInputs: true` and `person_profiles: "identified_only"`.
 */

let posthogInitialized = false
let lastCapturedPageviewUrl: string | null = null
let activeObserverRefCount = 0

export interface WhatsAppClickTelemetryPayload {
  surface: string
  city_code: string | null
  package_slug: string | null
}

const WHATSAPP_HREF_REGEX = /^https:\/\/(?:wa\.me|api\.whatsapp\.com)\//i

/**
 * Pure extractor for delegated WhatsApp CTA anchor click telemetry (`Spec 0053`).
 * Returns `null` when the anchor is not a WhatsApp deep link or opts out via `data-wa-self-tracked="true"`.
 */
export function extractWhatsAppClickTelemetry(
  anchor: Pick<Element, "getAttribute">,
  fallbackPathname: string
): WhatsAppClickTelemetryPayload | null {
  const href = anchor.getAttribute("href")?.trim() ?? ""
  if (!WHATSAPP_HREF_REGEX.test(href)) {
    return null
  }
  if (anchor.getAttribute("data-wa-self-tracked") === "true") {
    return null
  }
  const surface =
    anchor.getAttribute("data-wa-surface")?.trim() ||
    fallbackPathname.trim() ||
    "/"
  const city_code = anchor.getAttribute("data-wa-city")?.trim() || null
  const package_slug = anchor.getAttribute("data-wa-package")?.trim() || null
  return {
    surface,
    city_code,
    package_slug,
  }
}

function handleDelegatedWhatsAppClick(event: MouseEvent): void {
  if (typeof window === "undefined") return
  const targetEl =
    event.target instanceof Element
      ? event.target
      : event.target instanceof Node
        ? event.target.parentElement
        : null
  const anchor = targetEl?.closest("a[href]")
  if (!anchor) return

  const payload = extractWhatsAppClickTelemetry(
    anchor,
    window.location.pathname || "/"
  )
  if (!payload) return
  trackPublicEvent("whatsapp_cta_clicked", payload)
}

function captureWithPostHog(
  eventName: string,
  props?: Record<string, unknown>
): void {
  posthog.capture(eventName, props)
}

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
    const allowLocal = process.env.NEXT_PUBLIC_POSTHOG_ALLOW_LOCAL === "1"
    const currentHost =
      typeof window !== "undefined" ? window.location.hostname : ""
    const currentPath = pathname || "/"

    if (
      !apiKey ||
      /^(replace-with-|placeholder|your[-_])/i.test(apiKey) ||
      !isAnalyticsAllowedHost(currentHost, allowLocal) ||
      isAnalyticsExcludedPath(currentPath)
    ) {
      lastCapturedPageviewUrl = null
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

    if (activeObserverRefCount === 0 && typeof document !== "undefined") {
      document.addEventListener("click", handleDelegatedWhatsAppClick, {
        capture: true,
        passive: true,
      })
    }
    activeObserverRefCount += 1

    registerPublicAnalyticsCaptureHandler(captureWithPostHog)

    const rawUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${currentPath}${searchString ? `?${searchString}` : ""}`
        : currentPath
    const redactedUrl = redactSensitiveUrl(rawUrl)
    if (lastCapturedPageviewUrl !== redactedUrl) {
      lastCapturedPageviewUrl = redactedUrl
      posthog.capture("$pageview", {
        $current_url: redactedUrl,
      })
    }

    return () => {
      activeObserverRefCount = Math.max(0, activeObserverRefCount - 1)
      if (activeObserverRefCount === 0) {
        registerPublicAnalyticsCaptureHandler(null)
        if (typeof document !== "undefined") {
          document.removeEventListener("click", handleDelegatedWhatsAppClick, {
            capture: true,
          })
        }
      }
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
