import crypto from "node:crypto"
import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import { withTransaction } from "@/db"
import { recordAuditLog } from "@/lib/audit-log"
import { getAuthenticatedAdminOrNull } from "@/lib/auth-guard"
import { ingestVendorSyncPayloadTx } from "@/lib/domain/vendor-sync"
import { extractClientIp } from "@/lib/rate-limit"
import { revalidatePublicSeoPaths } from "@/lib/seo/revalidate-public"
import { alRamlahVendorSyncPayloadV2Schema } from "@/lib/validations/vendor-sync"

export const dynamic = "force-dynamic"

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

  let body: unknown
  try {
    body = (await request.json()) as unknown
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

  const clientIp = extractClientIp(request.headers)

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
