import { additionalFiles } from "@trigger.dev/build/extensions/core"
import { defineConfig } from "@trigger.dev/sdk"
import { captureWorkerException } from "./lib/observability/sentry-worker"
import { assertTriggerWorkerEnv } from "./lib/trigger/env"

/**
 * Trigger.dev Cloud v4 configuration for Al Ramlah Travels (`T-072`).
 *
 * - Bundles `public/logo*` via `additionalFiles` for scheduled social & email assets inside Cloud containers.
 * - Verifies required worker environment variables on Cloud run initialization (`A18-004`).
 */
export default defineConfig({
  project:
    process.env.TRIGGER_PROJECT_ID?.trim() || "proj_wceqpgjdgrgramynogwe",
  runtime: "node",
  logLevel: "info",
  dirs: ["./trigger"],
  maxDuration: 300,
  machine: "medium-1x",
  build: {
    external: ["sharp"],
    extensions: [additionalFiles({ files: ["public/logo*"] })],
  },
  retries: {
    enabledInDev: false,
    default: {
      maxAttempts: 3,
      minTimeoutInMs: 1_000,
      maxTimeoutInMs: 15_000,
      factor: 2,
      randomize: true,
    },
  },
  init: async ({ ctx }) => {
    if (ctx.environment.type !== "DEVELOPMENT") {
      assertTriggerWorkerEnv(process.env)
    }
  },
  onFailure: async ({ ctx, error }) => {
    await captureWorkerException(error, {
      taskId: ctx.task.id,
      runId: ctx.run.id,
      attemptNumber: ctx.attempt.number,
      environmentType: ctx.environment.type,
    })
  },
})
