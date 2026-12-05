import { and, eq, inArray, sql } from "drizzle-orm"
import { db } from "@/db"
import {
  scheduledPosts,
  scheduledPostTargets,
  socialIntegrations,
  type ScheduledPost,
} from "@/db/schema/social-scheduler"
import {
  buildTargetSocialPostPayload,
  dispatchPostToIntegration,
  tryPublishFirstCommentForTarget,
} from "@/lib/social/publish-executor"
import type {
  SocialPostPayload,
  SocialProviderId,
  SocialPublishResult,
} from "@/lib/social/types"
import { classifyTaskError } from "@/trigger/errors"

export interface WorkerPublishScheduledPostResult {
  success: boolean
  claimed: boolean
  skipped: boolean
  postStatus: string
  completedTargets: number
  failedTargets: number
  transientErrors: unknown[]
  permanentErrors: unknown[]
  error?: string
}

/**
 * Atomic compare-and-set PostgreSQL claim lock (`T-037`, `AUD-24`):
 *
 * `UPDATE scheduled_posts SET status = 'publishing', claimed_at = NOW(), updated_at = NOW()
 *  WHERE id = $1 AND status = 'scheduled' RETURNING *`
 *
 * Guarantees that if `wait.until()` and the overdue sweeper cron (or duplicate runs) wake up
 * simultaneously for the same `scheduledPostId`, strictly ONE worker transitions the row from
 * `'scheduled'` to `'publishing'` and receives the claimed row; every concurrent contender gets
 * `null` and exits with zero external API calls.
 */
export async function claimScheduledPostForPublishing(
  scheduledPostId: string
): Promise<ScheduledPost | null> {
  const now = new Date()
  const claimed = await db
    .update(scheduledPosts)
    .set({
      status: "publishing",
      claimedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(scheduledPosts.id, scheduledPostId),
        eq(scheduledPosts.status, "scheduled")
      )
    )
    .returning()

  return claimed[0] ?? null
}

export interface TargetPublisherFn {
  (params: {
    integration: typeof socialIntegrations.$inferSelect
    postPayload: SocialPostPayload
    idempotencyKey: string
  }): Promise<{ publishResult: SocialPublishResult; activeAccessToken: string }>
}

/**
 * Pure worker-safe scheduled post publisher (`T-037`, `T-090`, `AUD-12`, `AUD-24`).
 *
 * - Contains ZERO `next/cache` (`revalidatePath`) or `"use server"` imports (`A18-013`).
 * - Delegates payload reconstruction, token refresh, and first-comment plugs directly to
 *   the unified `@/lib/social/publish-executor` helpers (`AUD-12`).
 * - Acquires an atomic compare-and-set lock (`status = 'scheduled' -> 'publishing'`) with
 *   `claimedAt` before publishing so concurrent `wait.until()` and sweeper runs never double-publish.
 * - Enforces `integration.isActive === true && integration.status !== "EXPIRED"` before dispatching.
 * - Separates transient (`429/5xx`/network) vs permanent (`400/401/403/422`) target failures:
 *   when transient errors occur on `attemptNumber < maxAttempts`, increments `retryCount` and
 *   resets `scheduled_posts.status` back to `'scheduled'` (`claimedAt: null`) so Trigger.dev
 *   retries cleanly; when `attemptNumber >= maxAttempts`, finalizes `status` as `'failed'` or
 *   `'partially_failed'` (`claimedAt: null`) so dead posts never stay `'scheduled'` forever.
 */
export async function executeClaimedScheduledPostPublish(params: {
  scheduledPostId: string
  publisherOverride?: TargetPublisherFn
  attemptNumber?: number
  maxAttempts?: number
}): Promise<WorkerPublishScheduledPostResult> {
  const { scheduledPostId, publisherOverride } = params
  const attemptNumber = Math.max(1, Math.trunc(params.attemptNumber ?? 1))
  const maxAttempts = Math.max(1, Math.trunc(params.maxAttempts ?? 3))

  const post = await claimScheduledPostForPublishing(scheduledPostId)
  if (!post) {
    const [existing] = await db
      .select({ status: scheduledPosts.status })
      .from(scheduledPosts)
      .where(eq(scheduledPosts.id, scheduledPostId))
      .limit(1)

    if (!existing) {
      const notFoundErr = Object.assign(
        new Error(`Scheduled post ${scheduledPostId} not found`),
        { statusCode: 404 }
      )
      return {
        success: false,
        claimed: false,
        skipped: false,
        postStatus: "not_found",
        completedTargets: 0,
        failedTargets: 0,
        transientErrors: [],
        permanentErrors: [notFoundErr],
        error: notFoundErr.message,
      }
    }

    return {
      success: true,
      claimed: false,
      skipped: true,
      postStatus: existing.status,
      completedTargets: 0,
      failedTargets: 0,
      transientErrors: [],
      permanentErrors: [],
    }
  }

  const targets = await db
    .select({
      target: scheduledPostTargets,
      integration: socialIntegrations,
    })
    .from(scheduledPostTargets)
    .innerJoin(
      socialIntegrations,
      eq(scheduledPostTargets.integrationId, socialIntegrations.id)
    )
    .where(eq(scheduledPostTargets.scheduledPostId, scheduledPostId))

  let completedTargets = 0
  let failedTargets = 0
  const transientErrors: unknown[] = []
  const permanentErrors: unknown[] = []

  const publishFn = publisherOverride ?? dispatchPostToIntegration

  for (const item of targets) {
    const { target, integration } = item

    if (target.status === "published") {
      completedTargets++
      continue
    }

    if (target.status === "skipped") {
      continue
    }

    if (integration.isActive !== true || integration.status === "EXPIRED") {
      const inactiveErr = Object.assign(
        new Error(
          `Social integration "${integration.name}" (${integration.provider}) is inactive or expired; reconnect this channel before publishing.`
        ),
        { statusCode: 403 }
      )
      permanentErrors.push(inactiveErr)

      await db
        .update(scheduledPostTargets)
        .set({
          status: "failed",
          errorMessage: inactiveErr.message,
          updatedAt: new Date(),
        })
        .where(eq(scheduledPostTargets.id, target.id))

      failedTargets++
      continue
    }

    const nextAttempt = target.attemptCount + 1
    await db
      .update(scheduledPostTargets)
      .set({
        status: "publishing",
        attemptCount: nextAttempt,
        updatedAt: new Date(),
      })
      .where(eq(scheduledPostTargets.id, target.id))

    const provider = integration.provider as SocialProviderId
    const { payload: targetPostPayload, effectiveFirstComment } =
      buildTargetSocialPostPayload(post, provider)

    try {
      const { publishResult, activeAccessToken } = await publishFn({
        integration,
        postPayload: targetPostPayload,
        idempotencyKey: target.idempotencyKey,
      })

      const commentOutcome = publisherOverride
        ? {
            firstCommentExternalId: target.firstCommentExternalId ?? null,
            firstCommentPostedAt: target.firstCommentPostedAt ?? null,
            analyticsData: target.analyticsData ?? null,
          }
        : await tryPublishFirstCommentForTarget({
            post,
            target,
            integration,
            externalPostId: publishResult.externalPostId,
            accessToken: activeAccessToken,
            customFirstComment: effectiveFirstComment,
          })

      await db
        .update(scheduledPostTargets)
        .set({
          status: "published",
          publishedUrl: publishResult.publishedUrl,
          externalPostId: publishResult.externalPostId,
          firstCommentExternalId: commentOutcome.firstCommentExternalId,
          firstCommentPostedAt: commentOutcome.firstCommentPostedAt,
          analyticsData: commentOutcome.analyticsData,
          publishedAt: new Date(),
          errorMessage: null,
          updatedAt: new Date(),
        })
        .where(eq(scheduledPostTargets.id, target.id))

      completedTargets++
    } catch (pubErr: unknown) {
      const errMsg =
        pubErr instanceof Error
          ? pubErr.message
          : "Unknown social provider publishing error"

      const classification = classifyTaskError(pubErr)
      if (classification.retryable) {
        transientErrors.push(pubErr)
      } else {
        permanentErrors.push(pubErr)
      }

      await db
        .update(scheduledPostTargets)
        .set({
          status: "failed",
          errorMessage: errMsg,
          updatedAt: new Date(),
        })
        .where(eq(scheduledPostTargets.id, target.id))

      failedTargets++
    }
  }

  // If transient errors occurred on any target:
  // - On attempts before maxAttempts, increment retryCount and release back to 'scheduled' so Trigger retries.
  // - On attempt >= maxAttempts, finalize as 'failed' / 'partially_failed' so dead posts never stay 'scheduled'.
  if (transientErrors.length > 0) {
    const now = new Date()
    if (attemptNumber < maxAttempts) {
      await db
        .update(scheduledPosts)
        .set({
          status: "scheduled",
          claimedAt: null,
          retryCount: sql`${scheduledPosts.retryCount} + 1`,
          updatedAt: now,
        })
        .where(eq(scheduledPosts.id, scheduledPostId))

      return {
        success: false,
        claimed: true,
        skipped: false,
        postStatus: "scheduled",
        completedTargets,
        failedTargets,
        transientErrors,
        permanentErrors,
        error:
          transientErrors[0] instanceof Error
            ? transientErrors[0].message
            : "Transient provider error during social post publication",
      }
    }

    const exhaustedStatus: "partially_failed" | "failed" =
      completedTargets > 0 ? "partially_failed" : "failed"
    const exhaustedErrMsg =
      transientErrors[0] instanceof Error
        ? transientErrors[0].message
        : "Social post publication failed after maximum retry attempts"

    await db
      .update(scheduledPostTargets)
      .set({
        status: "failed",
        errorMessage: exhaustedErrMsg,
        updatedAt: now,
      })
      .where(
        and(
          eq(scheduledPostTargets.scheduledPostId, scheduledPostId),
          inArray(scheduledPostTargets.status, ["pending", "publishing"])
        )
      )

    await db
      .update(scheduledPosts)
      .set({
        status: exhaustedStatus,
        claimedAt: null,
        retryCount: sql`${scheduledPosts.retryCount} + 1`,
        updatedAt: now,
      })
      .where(eq(scheduledPosts.id, scheduledPostId))

    return {
      success: false,
      claimed: true,
      skipped: false,
      postStatus: exhaustedStatus,
      completedTargets,
      failedTargets,
      transientErrors,
      permanentErrors,
      error: exhaustedErrMsg,
    }
  }

  let finalStatus: "completed" | "partially_failed" | "failed" = "completed"
  if (failedTargets > 0 && completedTargets > 0) {
    finalStatus = "partially_failed"
  } else if (failedTargets > 0 && completedTargets === 0) {
    finalStatus = "failed"
  } else if (completedTargets === 0 && targets.length > 0) {
    finalStatus = "failed"
  }

  await db
    .update(scheduledPosts)
    .set({
      status: finalStatus,
      claimedAt: null,
      updatedAt: new Date(),
    })
    .where(eq(scheduledPosts.id, scheduledPostId))

  return {
    success: finalStatus === "completed",
    claimed: true,
    skipped: false,
    postStatus: finalStatus,
    completedTargets,
    failedTargets,
    transientErrors,
    permanentErrors,
    error:
      permanentErrors[0] instanceof Error
        ? permanentErrors[0].message
        : finalStatus !== "completed"
          ? `Social publication finished with status ${finalStatus}`
          : undefined,
  }
}
