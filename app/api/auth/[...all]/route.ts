import { eq } from "drizzle-orm"
import { toNextJsHandler } from "better-auth/next-js"
import { NextResponse, type NextRequest } from "next/server"
import { db } from "@/db"
import { user as userTable } from "@/db/schema/auth"
import { recordAuditLog } from "@/lib/audit-log"
import { auth } from "@/lib/auth"
import { extractClientIp } from "@/lib/rate-limit"

const handler = toNextJsHandler(auth)

function isPublicSignUpRoute(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, "").toLowerCase()
  return (
    normalized === "/api/auth/sign-up" ||
    normalized.startsWith("/api/auth/sign-up/")
  )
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
  return handler.GET(request)
}

export async function POST(request: NextRequest): Promise<Response> {
  const pathname = request.nextUrl.pathname

  // Defense-in-depth route-level block on public sign-up (`T-004`)
  if (isPublicSignUpRoute(pathname)) {
    await recordAuditLog({
      action: "auth.public_signup_blocked",
      entityType: "auth_endpoint",
      entityId: pathname,
      ipAddress: extractClientIp(request.headers),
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
      preChangeSession = await auth.api.getSession({ headers: request.headers })
    } catch {
      preChangeSession = null
    }
  }

  const response = await handler.POST(request)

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
          ipAddress: extractClientIp(request.headers),
        })
      }
    } catch {
      // Non-blocking post-hook
    }
  }

  return response
}
