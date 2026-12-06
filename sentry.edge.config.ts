import * as Sentry from "@sentry/nextjs"
import {
  parseSentryDsn,
  scrubSentryEventPii,
} from "@/lib/observability/privacy"

/**
 * Sentry Edge Runtime Configuration (`Spec 0037`).
 */

const rawEdgeDsn =
  process.env.SENTRY_DSN?.trim() || process.env.NEXT_PUBLIC_SENTRY_DSN?.trim()
const parsedEdgeDsn = parseSentryDsn(rawEdgeDsn)

if (parsedEdgeDsn) {
  Sentry.init({
    dsn: rawEdgeDsn,
    enabled: true,
    environment:
      process.env.VERCEL_ENV || process.env.NODE_ENV || "development",
    tracesSampleRate: 0.1,
    beforeSend(event) {
      return scrubSentryEventPii(
        event as unknown as Record<string, unknown>
      ) as unknown as typeof event
    },
  })
}
