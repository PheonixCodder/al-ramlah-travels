"use server"

import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { eq } from "drizzle-orm"
import { z } from "zod"

import { db } from "@/db"
import * as schema from "@/db/schema"
import { requireAdmin } from "@/lib/auth-guard"
import { getCachedCompanyInfo, getCompanyInfo } from "@/lib/company-info"
import { BRAND_GOOGLE_REVIEW_URL } from "@/lib/constants/brand"
import { logger } from "@/lib/logger"
import { enforceRateLimit, extractClientIp, hashIp } from "@/lib/rate-limit"
import { sendPostTripGoogleReviewEmail } from "@/lib/security/mailer"
import { GOOGLE_REVIEW_AUDIT_ACTION } from "@/lib/seo/google-review-qr"

const googleReviewOutreachSchema = z.object({
  applicationId: z.string().uuid("Invalid application ID"),
})

export type GoogleReviewOutreachActionResult =
  | { success: true; sentAt: string }
  | { success: false; error: string }

async function resolveClientIp(): Promise<string> {
  try {
    const reqHeaders = await headers()
    return extractClientIp(reqHeaders)
  } catch {
    return "127.0.0.1"
  }
}

function safeRevalidateApplicationPath(applicationId: string): void {
  try {
    revalidatePath(`/admin/applications/${applicationId}`)
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : ""
    if (
      !msg.includes("static generation store missing") &&
      !msg.includes("incrementalCache")
    ) {
      throw err
    }
  }
}

/**
 * Dispatches a policy-compliant post-trip Google review invitation email (`OD-02`, `OD-10`)
 * for an `approved` dossier and logs `GOOGLE_REVIEW_AUDIT_ACTION` in `audit_logs`.
 */
export async function sendGoogleReviewRequestEmailAction(
  rawInput: unknown
): Promise<GoogleReviewOutreachActionResult> {
  const session = await requireAdmin()

  const parsed = googleReviewOutreachSchema.safeParse(rawInput)
  if (!parsed.success) {
    return {
      success: false as const,
      error:
        parsed.error.issues[0]?.message || "Invalid Google review request.",
    }
  }

  const clientIp = await resolveClientIp()
  const rl = await enforceRateLimit(
    "admin:google-review-outreach",
    `${session.user.id}:${clientIp}`,
    {
      max: 20,
      windowSec: 600,
    }
  )
  if (!rl.allowed) {
    return {
      success: false as const,
      error: `Too many review outreach requests. Please wait ${rl.retryAfterSec} seconds and try again.`,
    }
  }

  const [app] = await db
    .select({
      id: schema.applications.id,
      referenceNumber: schema.applications.referenceNumber,
      status: schema.applications.status,
      customerName: schema.applications.customerName,
      customerEmail: schema.applications.customerEmail,
    })
    .from(schema.applications)
    .where(eq(schema.applications.id, parsed.data.applicationId))
    .limit(1)

  if (!app) {
    return {
      success: false as const,
      error: "Application not found.",
    }
  }

  if (app.status !== "approved") {
    return {
      success: false as const,
      error:
        "Post-trip Google review invitations are only available for approved bookings.",
    }
  }

  const targetEmail = (app.customerEmail ?? "").trim()
  if (!targetEmail || targetEmail.toUpperCase() === "[REDACTED]") {
    return {
      success: false as const,
      error: "No pilgrim email address is recorded on this booking.",
    }
  }

  let companyInfo = getCompanyInfo(null)
  try {
    companyInfo = await getCachedCompanyInfo()
  } catch {
    companyInfo = getCompanyInfo(null)
  }

  try {
    const mailRes = await sendPostTripGoogleReviewEmail({
      to: targetEmail,
      customerName: app.customerName,
      referenceNumber: app.referenceNumber,
      reviewUrl: BRAND_GOOGLE_REVIEW_URL,
      companyInfo,
    })

    if (!mailRes.delivered) {
      return {
        success: false as const,
        error: "Post-trip Google review email could not be delivered.",
      }
    }
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to deliver post-trip Google review email."
    logger.warn("sendGoogleReviewRequestEmailAction delivery failed", {
      applicationId: app.id,
      error: message,
    })
    return {
      success: false as const,
      error: message,
    }
  }

  const now = new Date()
  await db.insert(schema.auditLogs).values({
    actorId: session.user.id,
    actorRole: session.user.role,
    action: GOOGLE_REVIEW_AUDIT_ACTION,
    entityType: "application",
    entityId: app.id,
    afterJson: {
      channel: "email",
      referenceNumber: app.referenceNumber,
    },
    ipHash: hashIp(clientIp),
    createdAt: now,
  })

  safeRevalidateApplicationPath(app.id)

  return {
    success: true as const,
    sentAt: now.toISOString(),
  }
}

/**
 * Records a 1-click WhatsApp post-trip Google review invitation launch (`OD-10`, `OD-12`)
 * in `audit_logs` so staff and automated cron outreach stay coordinated.
 */
export async function recordGoogleReviewWhatsappClickAction(
  rawInput: unknown
): Promise<GoogleReviewOutreachActionResult> {
  const session = await requireAdmin()

  const parsed = googleReviewOutreachSchema.safeParse(rawInput)
  if (!parsed.success) {
    return {
      success: false as const,
      error:
        parsed.error.issues[0]?.message || "Invalid Google review request.",
    }
  }

  const clientIp = await resolveClientIp()
  const rl = await enforceRateLimit(
    "admin:google-review-outreach",
    `${session.user.id}:${clientIp}`,
    {
      max: 20,
      windowSec: 600,
    }
  )
  if (!rl.allowed) {
    return {
      success: false as const,
      error: `Too many review outreach requests. Please wait ${rl.retryAfterSec} seconds and try again.`,
    }
  }

  const [app] = await db
    .select({
      id: schema.applications.id,
      referenceNumber: schema.applications.referenceNumber,
      status: schema.applications.status,
    })
    .from(schema.applications)
    .where(eq(schema.applications.id, parsed.data.applicationId))
    .limit(1)

  if (!app) {
    return {
      success: false as const,
      error: "Application not found.",
    }
  }

  if (app.status !== "approved") {
    return {
      success: false as const,
      error:
        "Post-trip Google review invitations are only available for approved bookings.",
    }
  }

  const now = new Date()
  await db.insert(schema.auditLogs).values({
    actorId: session.user.id,
    actorRole: session.user.role,
    action: GOOGLE_REVIEW_AUDIT_ACTION,
    entityType: "application",
    entityId: app.id,
    afterJson: {
      channel: "whatsapp",
      referenceNumber: app.referenceNumber,
    },
    ipHash: hashIp(clientIp),
    createdAt: now,
  })

  safeRevalidateApplicationPath(app.id)

  return {
    success: true as const,
    sentAt: now.toISOString(),
  }
}
