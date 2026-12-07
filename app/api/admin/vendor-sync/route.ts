import crypto from "node:crypto"
import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import { withTransaction } from "@/db"
import { recordAuditLog } from "@/lib/audit-log"
import { getAuthenticatedAdminOrNull } from "@/lib/auth-guard"
import { ingestVendorSyncPayloadTx } from "@/lib/domain/vendor-sync"
import { enforceRateLimit, extractClientIp } from "@/lib/rate-limit"
import { notifyIndexNow } from "@/lib/seo/indexnow"
import { revalidatePublicSeoPaths } from "@/lib/seo/revalidate-public"
import { alRamlahVendorSyncPayloadV2Schema } from "@/lib/validations/vendor-sync"

export const dynamic = "force-dynamic"

const MAX_VENDOR_SYNC_BODY_BYTES = 10 * 1024 * 1024 // 10 MB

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

  if (!bearerValid) {
    const adminSession = await getAuthenticatedAdminOrNull(request.headers)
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
    if (adminSession.user.role !== "super_admin") {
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

  const clientIp = extractClientIp(request.headers)
  const rateLimit = await enforceRateLimit("admin:vendor-sync", clientIp, {
    max: 30,
    windowSec: 60,
  })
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

  const rawContentLength = request.headers.get("content-length")
  if (rawContentLength) {
    const declaredBytes = Number.parseInt(rawContentLength, 10)
    if (
      Number.isFinite(declaredBytes) &&
      declaredBytes > MAX_VENDOR_SYNC_BODY_BYTES
    ) {
      return NextResponse.json(
        { success: false, error: "Payload too large (max 10MB)." },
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
      { success: false, error: "Payload too large (max 10MB)." },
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

  try {
    const summary = await withTransaction(async (tx) => {
      const ingestionSummary = await ingestVendorSyncPayloadTx(tx, parsed.data)

      await recordAuditLog(
        {
          actorId,
          actorRole,
          action: "vendor_sync.api_ingested",
          entityType: "vendor_sync",
          entityId: ingestionSummary.supplierId,
          after: { ...ingestionSummary },
          ipAddress: clientIp,
        },
        tx
      )

      return ingestionSummary
    })

    const skipRevalidate = request.headers.get("x-skip-revalidate") === "1"
    if (!skipRevalidate) {
      try {
        revalidatePath("/admin/studio")
        revalidatePath("/admin/catalog")
        revalidatePath("/group-tickets")
      } catch {
        // Safe no-op outside Next.js incremental cache runtime
      }
      revalidatePublicSeoPaths()

      const indexNowPaths: string[] = []
      if (
        summary.autoPublishedPackages > 0 ||
        summary.autoUpdatedPackages > 0
      ) {
        indexNowPaths.push("/umrah-packages")
      }
      if (summary.autoPublishedTickets > 0 || summary.autoUpdatedTickets > 0) {
        indexNowPaths.push("/group-tickets")
      }
      if (indexNowPaths.length > 0) {
        void notifyIndexNow(indexNowPaths).catch(() => undefined)
      }
    }

    return NextResponse.json(
      { success: true, ...summary },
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
