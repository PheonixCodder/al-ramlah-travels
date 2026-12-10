import crypto from "node:crypto"
import { asc, ne } from "drizzle-orm"
import { NextResponse } from "next/server"
import { db } from "@/db"
import * as schema from "@/db/schema"
import { getAuthenticatedAdminOrNull } from "@/lib/auth-guard"
import { adapterToVendorKey } from "@/lib/domain/vendor-sync"
import { enforceRateLimit, extractClientIp } from "@/lib/rate-limit"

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
 * Live Vendor Sync Configuration Endpoint (`GET /api/admin/vendor-sync/config`, `Spec 0046`, `E-010`, `E-038`):
 * Returns active/configured supplier commission & markup settings from PostgreSQL so
 * remote runners stay in sync without reading `.env` files or direct DB sockets.
 */
export async function GET(request: Request) {
  const configuredToken = process.env.VENDOR_SYNC_TOKEN?.trim() ?? ""
  const bearerToken = extractBearerToken(request.headers.get("authorization"))
  const clientIp = extractClientIp(request.headers)

  let actorId: string | null = null

  const bearerValid =
    configuredToken.length >= 24 &&
    bearerToken !== null &&
    constantTimeTokenMatch(bearerToken, configuredToken)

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
            "Forbidden: Super Administrator privilege required for vendor sync config.",
        },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      )
    }
    actorId = adminSession.user.id
  }

  const rateLimit = await enforceRateLimit(
    "admin:vendor-sync-config",
    actorId ?? `bearer:${clientIp}`,
    {
      max: 60,
      windowSec: 60,
    }
  )
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: `Rate limit exceeded for vendor sync config. Retry in ${rateLimit.retryAfterSec}s.`,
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
    const rows = await db
      .select({
        id: schema.suppliers.id,
        slug: schema.suppliers.slug,
        vendorAdapter: schema.suppliers.vendorAdapter,
        commissionDeductionPkr: schema.suppliers.commissionDeductionPkr,
        umrahMarkupMode: schema.suppliers.umrahMarkupMode,
        umrahMarkupValue: schema.suppliers.umrahMarkupValue,
        ticketMarkupMode: schema.suppliers.ticketMarkupMode,
        ticketMarkupValue: schema.suppliers.ticketMarkupValue,
        autoUpdatePublishedOnSync: schema.suppliers.autoUpdatePublishedOnSync,
        isActive: schema.suppliers.isActive,
      })
      .from(schema.suppliers)
      .where(ne(schema.suppliers.vendorAdapter, "manual"))
      .orderBy(asc(schema.suppliers.slug))

    const vendors = rows
      .map((r) => {
        const vendor = adapterToVendorKey(r.vendorAdapter)
        if (!vendor) return null
        return {
          vendor,
          supplierId: r.id,
          slug: r.slug,
          vendorAdapter: r.vendorAdapter,
          commissionDeductionPkr: r.commissionDeductionPkr,
          umrahMarkupMode: r.umrahMarkupMode,
          umrahMarkupValue: r.umrahMarkupValue,
          ticketMarkupMode: r.ticketMarkupMode,
          ticketMarkupValue: r.ticketMarkupValue,
          autoUpdatePublishedOnSync: r.autoUpdatePublishedOnSync,
          isActive: r.isActive,
        }
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null)

    return NextResponse.json(
      { success: true, vendors },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    )
  } catch (err: unknown) {
    return NextResponse.json(
      {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : "Failed to load vendor sync configuration.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    )
  }
}
