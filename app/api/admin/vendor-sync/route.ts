import crypto from "node:crypto"
import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import { withTransaction } from "@/db"
import { recordAuditLog } from "@/lib/audit-log"
import { getAuthenticatedAdminOrNull } from "@/lib/auth-guard"
import { ingestVendorSyncPayloadTx } from "@/lib/domain/vendor-sync"
import { enforceRateLimit, extractClientIp } from "@/lib/rate-limit"
import { revalidateInventorySeoPaths } from "@/lib/seo/revalidate-public"
import { alRamlahVendorSyncPayloadV2Schema } from "@/lib/validations/vendor-sync"

export const dynamic = "force-dynamic"

const MAX_VENDOR_SYNC_BODY_BYTES = Math.floor(3.5 * 1024 * 1024) // 3.5 MB (under Vercel 4.5 MB limit)

function resolveAutoPublishFlag(request: Request): boolean {
  const urlFlag = new URL(request.url, "http://localhost").searchParams.get(
    "autoPublish"
  )
  const headerFlag = request.headers.get("x-auto-publish")
  const isDisabled = (raw: string | null): boolean => {
    if (!raw) return false
    const normalized = raw.trim().toLowerCase()
    return normalized === "false" || normalized === "0"
  }
  if (isDisabled(urlFlag) || isDisabled(headerFlag)) {
    return false
  }
  return true
}

function constantTimeTokenMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8")
  const b = Buffer.from(expected, "utf8")
  if (a.length === 0 || a.length !== b.length) {
    return false
  }
  return crypto.timingSafeEqual(a, b)
}

function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader) return null
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim())
  return match?.[1]?.trim() || null
}

/**
 * Vendor MCP Sync Ingestion Endpoint (`POST /api/admin/vendor-sync`, `Spec 0032`):
 * Authorizes either:
 * 1. `Authorization: Bearer <VENDOR_SYNC_TOKEN>` (length >= 24, constant-time compared), or
 * 2. Active Better Auth `super_admin` session (`staff` receives `403`).
 */
export async function POST(request: Request) {
  const configuredToken = process.env.VENDOR_SYNC_TOKEN?.trim() ?? ""
  const bearerToken = extractBearerToken(request.headers.get("authorization"))

  let actorId: string | null = null
  let actorRole = "vendor_sync_token"

  const bearerValid =
    configuredToken.length >= 24 &&
    bearerToken !== null &&
    constantTimeTokenMatch(bearerToken, configuredToken)

  const clientIp = extractClientIp(request.headers)
  const autoPublish = resolveAutoPublishFlag(request)

  if (!bearerValid) {
    let adminSession: Awaited<ReturnType<typeof getAuthenticatedAdminOrNull>> =
      null
    let forbiddenErrorMessage: string | null = null

    try {
      adminSession = await getAuthenticatedAdminOrNull(request.headers)
    } catch (authErr: unknown) {
      forbiddenErrorMessage =
        authErr instanceof Error ? authErr.message : "Forbidden"
    }

    if (
      forbiddenErrorMessage ||
      !adminSession ||
      adminSession.user.role !== "super_admin"
    ) {
      const unauthRateLimit = await enforceRateLimit(
        "admin:vendor-sync-unauth",
        clientIp,
        {
          max: 15,
          windowSec: 60,
        }
      )
      if (!unauthRateLimit.allowed) {
        return NextResponse.json(
          {
            success: false,
            error: `Too many failed authentication attempts. Retry in ${unauthRateLimit.retryAfterSec}s.`,
          },
          {
            status: 429,
            headers: {
              "Cache-Control": "no-store",
              "Retry-After": String(unauthRateLimit.retryAfterSec),
            },
          }
        )
      }

      if (forbiddenErrorMessage) {
        return NextResponse.json(
          { success: false, error: forbiddenErrorMessage },
          { status: 403, headers: { "Cache-Control": "no-store" } }
        )
      }
      if (!adminSession) {
        return NextResponse.json(
          {
            success: false,
            error:
              "Unauthorized: super_admin session or valid bearer token required.",
          },
          { status: 401, headers: { "Cache-Control": "no-store" } }
        )
      }
      return NextResponse.json(
        {
          success: false,
          error:
            "Forbidden: Super Administrator privilege required for vendor sync.",
        },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      )
    }
    actorId = adminSession.user.id
    actorRole = adminSession.user.role
  }

  const rawContentLength = request.headers.get("content-length")
  if (rawContentLength) {
    const declaredBytes = Number.parseInt(rawContentLength, 10)
    if (
      Number.isFinite(declaredBytes) &&
      declaredBytes > MAX_VENDOR_SYNC_BODY_BYTES
    ) {
      return NextResponse.json(
        { success: false, error: "Payload too large (max 3.5MB)." },
        { status: 413, headers: { "Cache-Control": "no-store" } }
      )
    }
  }

  let rawText: string
  try {
    rawText = await request.text()
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    )
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_VENDOR_SYNC_BODY_BYTES) {
    return NextResponse.json(
      { success: false, error: "Payload too large (max 3.5MB)." },
      { status: 413, headers: { "Cache-Control": "no-store" } }
    )
  }

  let body: unknown
  try {
    body = JSON.parse(rawText) as unknown
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON request body." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    )
  }

  const parsed = alRamlahVendorSyncPayloadV2Schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error:
          parsed.error.issues[0]?.message ||
          "Payload does not conform to al-ramlah-vendor-sync/v2.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    )
  }

  const rateLimit = await enforceRateLimit(
    "admin:vendor-sync",
    `${actorId ?? "bearer"}:${parsed.data.vendor}`,
    {
      max: 60,
      windowSec: 60,
    }
  )
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: `Rate limit exceeded for vendor sync. Retry in ${rateLimit.retryAfterSec}s.`,
      },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(rateLimit.retryAfterSec),
        },
      }
    )
  }

  try {
    const summary = await withTransaction(async (tx) => {
      const ingestionSummary = await ingestVendorSyncPayloadTx(
        tx,
        parsed.data,
        { autoPublish }
      )

      await recordAuditLog(
        {
          actorId,
          actorRole,
          action: "vendor_sync.api_ingested",
          entityType: "vendor_sync",
          entityId: ingestionSummary.supplierId,
          after: { ...ingestionSummary, autoPublish },
          ipAddress: clientIp,
        },
        tx
      )

      return ingestionSummary
    })

    const skipRevalidate = request.headers.get("x-skip-revalidate") === "1"
    const forceRevalidate = request.headers.get("x-force-revalidate") === "1"
    if (!skipRevalidate) {
      try {
        revalidatePath("/admin/studio")
        revalidatePath("/admin/catalog")
      } catch {
        // Safe no-op outside Next.js incremental cache runtime
      }
      revalidateInventorySeoPaths({
        packagesMutated:
          forceRevalidate ||
          summary.autoPublishedPackages > 0 ||
          summary.autoUpdatedPackages > 0 ||
          (summary.closedMissingPackages ?? 0) > 0,
        ticketsMutated:
          forceRevalidate ||
          summary.autoPublishedTickets > 0 ||
          summary.autoUpdatedTickets > 0 ||
          (summary.closedMissingTickets ?? 0) > 0,
        hotelsMutated: forceRevalidate || summary.syncedHotels > 0,
      })
    }

    return NextResponse.json(
      { success: true, ...summary, autoPublish },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    )
  } catch (err: unknown) {
    return NextResponse.json(
      {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : "Failed to ingest vendor sync payload.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    )
  }
}
