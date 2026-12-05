import { eq } from "drizzle-orm"
import { toNextJsHandler } from "better-auth/next-js"
import { NextRequest, NextResponse } from "next/server"
import { db } from "@/db"
import { user as userTable } from "@/db/schema/auth"
import { recordAuditLog } from "@/lib/audit-log"
import { auth } from "@/lib/auth"
import { extractClientIp, getTrustedProxyIpHeaders } from "@/lib/rate-limit"

const handler = toNextJsHandler(auth)

function isPublicSignUpRoute(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, "").toLowerCase()
  return (
    normalized === "/api/auth/sign-up" ||
    normalized.startsWith("/api/auth/sign-up/")
  )
}

function prepareAuthRequest(request: NextRequest): {
  forwardedRequest: NextRequest
  sanitizedHeaders: Headers
  clientIp: string
} {
  const sanitizedHeaders = new Headers(request.headers)
  const hadClientTrustedIpHeader = sanitizedHeaders.has("x-trusted-client-ip")
  sanitizedHeaders.delete("x-trusted-client-ip")

  const clientIp = extractClientIp(sanitizedHeaders)
  const needsSynthesizedTrustedHeader = getTrustedProxyIpHeaders().length === 0

  if (needsSynthesizedTrustedHeader) {
    sanitizedHeaders.set("x-trusted-client-ip", clientIp)
  }

  const forwardedRequest =
    needsSynthesizedTrustedHeader || hadClientTrustedIpHeader
      ? new NextRequest(request, { headers: sanitizedHeaders })
      : request

  return { forwardedRequest, sanitizedHeaders, clientIp }
}

export async function GET(request: NextRequest): Promise<Response> {
  if (isPublicSignUpRoute(request.nextUrl.pathname)) {
    return NextResponse.json(
      {
        error: "Public account registration is disabled.",
        code: "SIGN_UP_DISABLED",
      },
      { status: 403 }
    )
  }
  const { forwardedRequest } = prepareAuthRequest(request)
  return handler.GET(forwardedRequest)
}

export async function POST(request: NextRequest): Promise<Response> {
  const pathname = request.nextUrl.pathname
  const { forwardedRequest, sanitizedHeaders, clientIp } =
    prepareAuthRequest(request)

  // Defense-in-depth route-level block on public sign-up (`T-004`)
  if (isPublicSignUpRoute(pathname)) {
    await recordAuditLog({
      action: "auth.public_signup_blocked",
      entityType: "auth_endpoint",
      entityId: pathname,
      ipAddress: clientIp,
    })

    return NextResponse.json(
      {
        error: "Public account registration is disabled.",
        code: "SIGN_UP_DISABLED",
      },
      { status: 403 }
    )
  }

  const normalizedPath = pathname.replace(/\/+$/, "").toLowerCase()
  const isChangePasswordRoute = normalizedPath === "/api/auth/change-password"

  // Capture session BEFORE Better Auth runs `/change-password` because
  // `revokeOtherSessions: true` invalidates/rotates the incoming cookie token.
  let preChangeSession: Awaited<ReturnType<typeof auth.api.getSession>> = null
  if (isChangePasswordRoute) {
    try {
      preChangeSession = await auth.api.getSession({
        headers: sanitizedHeaders,
      })
    } catch {
      preChangeSession = null
    }
  }

  const response = await handler.POST(forwardedRequest)

  // Clear forced bootstrap password rotation flag after successful `/change-password`
  if (response.ok && isChangePasswordRoute) {
    try {
      let targetUserId = preChangeSession?.user?.id ?? null
      let targetUserRole = preChangeSession?.user?.role ?? undefined

      if (!targetUserId) {
        const cloned = (await response
          .clone()
          .json()
          .catch(() => null)) as {
          user?: { id?: string; role?: string }
        } | null
        if (cloned?.user?.id) {
          targetUserId = cloned.user.id
          targetUserRole = cloned.user.role
        }
      }

      if (targetUserId) {
        await db
          .update(userTable)
          .set({ mustChangePassword: false, updatedAt: new Date() })
          .where(eq(userTable.id, targetUserId))

        await recordAuditLog({
          actorId: targetUserId,
          actorRole: targetUserRole,
          action: "auth.password_changed",
          entityType: "user",
          entityId: targetUserId,
          ipAddress: clientIp,
        })
      }
    } catch {
      // Non-blocking post-hook
    }
  }

  return response
}
