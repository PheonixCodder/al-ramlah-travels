import { AbortTaskRunError } from "@trigger.dev/sdk"

/**
 * Environment variable keys required inside Trigger.dev Cloud worker containers (`T-072`).
 * At least one of `DATABASE_URL` or `DATABASE_URL_POOLED` must also be present.
 */
export const TRIGGER_WORKER_REQUIRED_ENV_KEYS = [
  "ENCRYPTION_KEY",
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
  "R2_PUBLIC_URL",
] as const

export const TRIGGER_WORKER_OPTIONAL_ENV_KEYS = [
  "R2_PRIVATE_BUCKET_NAME",
  "RESEND_API_KEY",
] as const

export type TriggerWorkerEnvValidationResult =
  | { ok: true; missing: [] }
  | { ok: false; missing: string[] }

const TRIGGER_PLACEHOLDER_PATTERNS = [
  /^replace[-_]me$/i,
  /^replace-with-/i,
  /^build_placeholder/i,
  /^audit_local_dummy/i,
  /^changeme/i,
  /^your[-_]/i,
  /^placeholder/i,
  /^re_audit_/i,
  /^re_test_placeholder/i,
  /^re_your_/i,
]

function isPlaceholderSecretValue(value: string): boolean {
  const trimmed = value.trim()
  if (TRIGGER_PLACEHOLDER_PATTERNS.some((re) => re.test(trimmed))) {
    return true
  }
  return trimmed.length >= 8 && new Set(trimmed.split("")).size <= 2
}

function isNonEmptySecret(value: string | undefined): boolean {
  if (!value) return false
  const trimmed = value.trim()
  if (trimmed.length === 0) return false
  return !isPlaceholderSecretValue(trimmed)
}

/**
 * Validates that a Trigger.dev Cloud worker container has all required database,
 * AES-256-GCM vault, and Cloudflare R2 environment variables populated.
 */
export function validateTriggerWorkerEnv(
  env: NodeJS.ProcessEnv = process.env
): TriggerWorkerEnvValidationResult {
  const missing: string[] = []

  const hasDatabaseUrl =
    isNonEmptySecret(env.DATABASE_URL) ||
    isNonEmptySecret(env.DATABASE_URL_POOLED)

  if (!hasDatabaseUrl) {
    missing.push("DATABASE_URL")
  }

  for (const key of TRIGGER_WORKER_REQUIRED_ENV_KEYS) {
    if (!isNonEmptySecret(env[key])) {
      missing.push(key)
    }
  }

  for (const key of TRIGGER_WORKER_OPTIONAL_ENV_KEYS) {
    const raw = env[key]
    if (typeof raw === "string" && raw.trim().length > 0) {
      if (isPlaceholderSecretValue(raw)) {
        missing.push(key)
      }
    }
  }

  if (missing.length > 0) {
    return { ok: false, missing }
  }

  return { ok: true, missing: [] }
}

/**
 * Fails fast with `AbortTaskRunError` (non-retryable configuration error) when
 * required worker environment variables are missing in Trigger.dev Cloud.
 */
export function assertTriggerWorkerEnv(
  env: NodeJS.ProcessEnv = process.env
): void {
  const validation = validateTriggerWorkerEnv(env)
  if (!validation.ok) {
    throw new AbortTaskRunError(
      `Trigger.dev worker missing required environment variables: ${validation.missing.join(", ")}`
    )
  }
}
