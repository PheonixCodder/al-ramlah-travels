import * as Sentry from "@sentry/nextjs"
import {
  parseSentryDsn,
  scrubSentryEventPii,
} from "@/lib/observability/privacy"

/**
 * Sentry Node.js Server Runtime Configuration (`Spec 0037`).
 */

const rawServerDsn =
  process.env.SENTRY_DSN?.trim() || process.env.NEXT_PUBLIC_SENTRY_DSN?.trim()
const parsedServerDsn = parseSentryDsn(rawServerDsn)

if (parsedServerDsn) {
  Sentry.init({
    dsn: rawServerDsn,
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
