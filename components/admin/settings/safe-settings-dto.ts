import type {
  SocialIntegrationStatus,
  SocialProviderId,
} from "@/lib/social/types"

export type SettingsTabKey =
  | "connections"
  | "agency"
  | "staff"
  | "health"
  | "audit-logs"

const SETTINGS_TAB_ALIAS_MAP: Record<string, SettingsTabKey> = {
  connections: "connections",
  social: "connections",
  agency: "agency",
  staff: "staff",
  users: "staff",
  health: "health",
  "audit-logs": "audit-logs",
  "audit-log": "audit-logs",
  audit: "audit-logs",
  audit_logs: "audit-logs",
}

export function resolveSettingsTab(
  rawTab?: string | null,
  fallbackTab?: string | null
): SettingsTabKey {
  const normalizedPrimary = rawTab?.trim().toLowerCase() ?? ""
  if (normalizedPrimary && SETTINGS_TAB_ALIAS_MAP[normalizedPrimary]) {
    return SETTINGS_TAB_ALIAS_MAP[normalizedPrimary]!
  }

  const normalizedFallback = fallbackTab?.trim().toLowerCase() ?? ""
  if (normalizedFallback && SETTINGS_TAB_ALIAS_MAP[normalizedFallback]) {
    return SETTINGS_TAB_ALIAS_MAP[normalizedFallback]!
  }

  return "connections"
}

const SECRET_KEY_PATTERN =
  /(encrypt|token|secret|password|cred|auth[_-]?key|private[_-]?key|api[_-]?key)/i

export function maskSecretLast4(
  rawValue: string | null | undefined
): string | null {
  if (typeof rawValue !== "string") {
    return null
  }
  const trimmed = rawValue.trim()
  if (!trimmed) {
    return null
  }
  if (trimmed.length < 8) {
    return "••••••••"
  }
  return `••••••••${trimmed.slice(-4)}`
}

export interface SafeMetadataCandidatePreview {
  provider?: string
  internalAccountId?: string
  name?: string
  handle?: string | null
  avatarUrl?: string | null
}

function sanitizeMetadataValue(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || value === undefined) {
    return value ?? null
  }
  if (
    typeof value === "boolean" ||
    typeof value === "number" ||
    typeof value === "string"
  ) {
    return value
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeMetadataValue(item, depth + 1))
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SECRET_KEY_PATTERN.test(k)) {
        out[`has_${k.replace(/[^a-zA-Z0-9]/g, "_")}`] = Boolean(
          typeof v === "string" ? v.trim().length > 0 : v
        )
        continue
      }
      out[k] = sanitizeMetadataValue(v, depth + 1)
    }
    return out
  }
  return null
}

export function sanitizeSocialIntegrationMetadataForClient(
  rawMeta: Record<string, unknown> | null | undefined
): Record<string, unknown> {
  if (!rawMeta || typeof rawMeta !== "object" || Array.isArray(rawMeta)) {
    return {}
  }

  const sanitized: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(rawMeta)) {
    if (key === "pendingCandidates" && Array.isArray(value)) {
      const safeCandidates: SafeMetadataCandidatePreview[] = value
        .filter(
          (item): item is Record<string, unknown> =>
            Boolean(item) && typeof item === "object" && !Array.isArray(item)
        )
        .map((cand) => ({
          provider:
            typeof cand.provider === "string" ? cand.provider : undefined,
          internalAccountId:
            typeof cand.internalAccountId === "string"
              ? cand.internalAccountId
              : undefined,
          name: typeof cand.name === "string" ? cand.name : undefined,
          handle:
            typeof cand.handle === "string" || cand.handle === null
              ? cand.handle
              : undefined,
          avatarUrl:
            typeof cand.avatarUrl === "string" || cand.avatarUrl === null
              ? cand.avatarUrl
              : undefined,
        }))
      sanitized.pendingCandidates = safeCandidates
      sanitized.pendingCandidatesCount = safeCandidates.length
      continue
    }

    if (key === "encryptedPageAccessToken") {
      sanitized.hasPageAccessToken =
        typeof value === "string" && value.trim().length > 0
      continue
    }

    if (SECRET_KEY_PATTERN.test(key)) {
      sanitized[`has_${key.replace(/[^a-zA-Z0-9]/g, "_")}`] = Boolean(
        typeof value === "string" ? value.trim().length > 0 : value
      )
      continue
    }

    sanitized[key] = sanitizeMetadataValue(value, 1)
  }

  return sanitized
}

export interface RawSocialIntegrationLike {
  id: string
  provider: SocialProviderId
  name: string
  handle: string | null
  avatarUrl: string | null
  internalAccountId: string
  status: SocialIntegrationStatus
  isActive: boolean
  tokenExpiresAt: Date | null
  scopes: string[] | null
  metadata: Record<string, unknown> | null
  lastSyncedAt: Date | null
  createdAt: Date
  encryptedAccessToken?: string | null
  accessTokenEncrypted?: string | null
  encryptedRefreshToken?: string | null
  refreshTokenEncrypted?: string | null
  hasAccessToken?: boolean
  hasRefreshToken?: boolean
}

export interface SafeSocialIntegrationDto {
  id: string
  provider: SocialProviderId
  name: string
  handle: string | null
  avatarUrl: string | null
  internalAccountId: string
  status: SocialIntegrationStatus
  isActive: boolean
  hasAccessToken: boolean
  hasRefreshToken: boolean
  tokenExpiresAt: Date | null
  scopes: string[]
  metadata: Record<string, unknown>
  lastSyncedAt: Date | null
  createdAt: Date
}

export function projectSafeSocialIntegrationDto(
  row: RawSocialIntegrationLike
): SafeSocialIntegrationDto {
  const accessToken = row.encryptedAccessToken ?? row.accessTokenEncrypted
  const refreshToken = row.encryptedRefreshToken ?? row.refreshTokenEncrypted

  return {
    id: row.id,
    provider: row.provider,
    name: row.name,
    handle: row.handle,
    avatarUrl: row.avatarUrl,
    internalAccountId: row.internalAccountId,
    status: row.status,
    isActive: row.isActive,
    hasAccessToken:
      typeof row.hasAccessToken === "boolean"
        ? row.hasAccessToken
        : typeof accessToken === "string"
          ? accessToken.trim().length > 0
          : false,
    hasRefreshToken:
      typeof row.hasRefreshToken === "boolean"
        ? row.hasRefreshToken
        : typeof refreshToken === "string" && refreshToken.trim().length > 0,
    tokenExpiresAt: row.tokenExpiresAt,
    scopes: Array.isArray(row.scopes) ? [...row.scopes] : [],
    metadata: sanitizeSocialIntegrationMetadataForClient(row.metadata),
    lastSyncedAt: row.lastSyncedAt,
    createdAt: row.createdAt,
  }
}
