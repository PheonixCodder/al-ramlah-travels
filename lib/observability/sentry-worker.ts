import * as Sentry from "@sentry/node"
import { redactPii } from "@/lib/logger"
import {
  parseSentryDsn,
  scrubSentryEventPii,
} from "@/lib/observability/privacy"

/**
 * Pure Node.js Sentry Reporter for Trigger.dev v4 Durable Workers (`Spec 0037`).
 *
 * Intentionally imports `@sentry/node` (zero `next/*` dependencies per `trigger/AGENTS.md`)
 * and remains a safe no-op whenever `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` is unset.
 */

let workerSentryInitialized = false

function ensureWorkerSentryInitialized(): boolean {
  const rawDsn =
    process.env.SENTRY_DSN?.trim() || process.env.NEXT_PUBLIC_SENTRY_DSN?.trim()
  if (!parseSentryDsn(rawDsn)) {
    return false
  }

  if (!workerSentryInitialized) {
    Sentry.init({
      dsn: rawDsn,
      enabled: true,
      environment: process.env.NODE_ENV || "production",
      tracesSampleRate: 0.1,
      beforeSend(event) {
        return scrubSentryEventPii(
          event as unknown as Record<string, unknown>
        ) as unknown as typeof event
      },
    })
    workerSentryInitialized = true
  }
  return true
}

export async function captureWorkerException(
  error: unknown,
  context: {
    taskId?: string
    runId?: string
    attemptNumber?: number
    environmentType?: string
  }
): Promise<boolean> {
  if (!ensureWorkerSentryInitialized()) {
    return false
  }

  try {
    Sentry.withScope((scope) => {
      scope.setTag("runtime", "trigger.dev")
      if (context.taskId) scope.setTag("trigger.task_id", context.taskId)
      if (context.environmentType) {
        scope.setTag("trigger.env", context.environmentType)
      }
      scope.setExtras(
        redactPii({
          runId: context.runId ?? null,
          attemptNumber: context.attemptNumber ?? null,
        }) as Record<string, unknown>
      )
      Sentry.captureException(
        error instanceof Error ? error : new Error(String(error))
      )
    })
    await Sentry.flush(2_000)
    return true
  } catch {
    return false
  }
}
