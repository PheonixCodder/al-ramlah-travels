import * as Sentry from "@sentry/nextjs"
import {
  parseSentryDsn,
  scrubSentryEventPii,
} from "@/lib/observability/privacy"

/**
 * Next.js 16 Client-Side Sentry Instrumentation (`Spec 0037`).
 *
 * - Loaded automatically by Next.js 16 (`instrumentation-client.ts` convention).
 * - Stays cleanly dormant (`enabled: false`) when `NEXT_PUBLIC_SENTRY_DSN` is unset.
 * - Routes envelopes through our DSN-verified first-party `/api/monitoring` tunnel (`'self'` CSP).
 * - Keeps Replay OFF (PostHog owns masked public session replay) and scrubs all PII & URL tokens.
 */

const parsedClientDsn = parseSentryDsn(process.env.NEXT_PUBLIC_SENTRY_DSN)

if (parsedClientDsn) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN?.trim(),
    enabled: true,
    tunnel: "/api/monitoring",
    environment:
      process.env.NEXT_PUBLIC_VERCEL_ENV ||
      process.env.NODE_ENV ||
      "development",
    tracesSampleRate: 0.1,
    beforeSend(event) {
      return scrubSentryEventPii(
        event as unknown as Record<string, unknown>
      ) as unknown as typeof event
    },
  })
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
