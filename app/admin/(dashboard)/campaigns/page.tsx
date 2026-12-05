import * as React from "react"
import { count, desc, eq, inArray, notLike } from "drizzle-orm"

import { db } from "@/db"
import {
  agencySettings,
  scheduledPosts,
  scheduledPostTargets,
  socialIntegrations,
} from "@/db/schema"
import { requireAdminPageSession } from "@/lib/auth-guard"
import { getCompanyInfo } from "@/lib/company-info"
import { logger } from "@/lib/logger"
import {
  isGbpApiApproved,
  isTikTokDirectPostApproved,
} from "@/lib/social/providers"
import { sanitizeSocialIntegrationMetadataForClient } from "@/components/admin/settings/safe-settings-dto"
import type { SafeSocialIntegration } from "@/app/actions/social-scheduler"
import type {
  SocialIntegrationStatus,
  SocialProviderId,
} from "@/lib/social/types"
import {
  CampaignsHubClient,
  type CampaignsSummaryCounts,
  type ScheduledPostItem,
} from "@/components/admin/hubs/campaigns-hub-client"

export const metadata = {
  title: "Social Scheduler | Al Ramlah Travels Admin",
  description:
    "Schedule and publish Core 5 campaigns across Instagram, Facebook Pages, TikTok, YouTube Shorts, and Google Business Profile in Asia/Karachi (PKT).",
}

interface AdminCampaignsPageProps {
  searchParams: Promise<{
    tab?: string
    postsPage?: string
  }>
}

function getServerNowMs(): number {
  return Date.now()
}

/**
 * Hub 2: Pure Core 5 Social Scheduler (`/admin/campaigns`) (`OD-12`)
 * - Queries solely `socialIntegrations`, `scheduledPosts`, `scheduledPostTargets`, and `agencySettings`
 * - Enforces bounded pagination + SQL `count()`
 * - Scrubs encrypted tokens & pending OAuth candidates from client props
 */
export default async function AdminCampaignsPage({
  searchParams,
}: AdminCampaignsPageProps) {
  const session = await requireAdminPageSession()
  if (session.user.mustChangePassword) {
    return null
  }

  const params = await searchParams
  const postsPage = Math.max(
    1,
    Number.parseInt(params.postsPage || "1", 10) || 1
  )
  const postsPageSize = 100

  const degradedWarnings: string[] = []

  async function safeQuery<T>(
    label: string,
    fn: () => Promise<T>,
    fallback: T
  ): Promise<T> {
    try {
      return await fn()
    } catch (err: unknown) {
      logger.warn("Campaigns Hub SSR query degraded", { label, error: err })
      degradedWarnings.push(label)
      return fallback
    }
  }

  const [
    agencySettingsRow,
    allSocialIntegrations,
    allScheduledPosts,
    totalScheduledPostsCount,
  ] = await Promise.all([
    safeQuery(
      "Agency Settings",
      async () => {
        const [row] = await db.select().from(agencySettings).limit(1)
        return row ?? null
      },
      null
    ),

    safeQuery(
      "Social Integrations",
      async () => {
        const rows = await db
          .select({
            id: socialIntegrations.id,
            provider: socialIntegrations.provider,
            name: socialIntegrations.name,
            handle: socialIntegrations.handle,
            avatarUrl: socialIntegrations.avatarUrl,
            internalAccountId: socialIntegrations.internalAccountId,
            status: socialIntegrations.status,
            isActive: socialIntegrations.isActive,
            tokenExpiresAt: socialIntegrations.tokenExpiresAt,
            scopes: socialIntegrations.scopes,
            metadata: socialIntegrations.metadata,
            lastSyncedAt: socialIntegrations.lastSyncedAt,
            createdAt: socialIntegrations.createdAt,
          })
          .from(socialIntegrations)
          .where(notLike(socialIntegrations.internalAccountId, "pending:%"))
          .orderBy(desc(socialIntegrations.createdAt))
          .limit(50)

        return rows.map((row) => ({
          ...row,
          provider: row.provider as SocialProviderId,
          status: (row.status as SocialIntegrationStatus) || "ACTIVE",
          metadata: sanitizeSocialIntegrationMetadataForClient(row.metadata),
        })) as SafeSocialIntegration[]
      },
      [] as SafeSocialIntegration[]
    ),

    safeQuery(
      "Scheduled Social Posts",
      async () => {
        const posts = await db
          .select()
          .from(scheduledPosts)
          .orderBy(desc(scheduledPosts.scheduledFor))
          .limit(postsPageSize)
          .offset((postsPage - 1) * postsPageSize)

        if (posts.length === 0) return []

        const postIds = posts.map((p) => p.id)

        const targets = await db
          .select({
            target: scheduledPostTargets,
            integration: {
              id: socialIntegrations.id,
              name: socialIntegrations.name,
              provider: socialIntegrations.provider,
              handle: socialIntegrations.handle,
              avatarUrl: socialIntegrations.avatarUrl,
            },
          })
          .from(scheduledPostTargets)
          .innerJoin(
            socialIntegrations,
            eq(scheduledPostTargets.integrationId, socialIntegrations.id)
          )
          .where(inArray(scheduledPostTargets.scheduledPostId, postIds))

        const targetsByPostId = new Map<string, typeof targets>()
        for (const t of targets) {
          const list = targetsByPostId.get(t.target.scheduledPostId) || []
          list.push(t)
          targetsByPostId.set(t.target.scheduledPostId, list)
        }

        return posts.map((p) => ({
          ...p,
          postAssetId: null,
          postAsset: null,
          targets: (targetsByPostId.get(p.id) || []).map((t) => ({
            ...t.target,
            integration: t.integration,
          })),
        })) as ScheduledPostItem[]
      },
      [] as ScheduledPostItem[]
    ),

    safeQuery(
      "Scheduled Posts Count",
      async () => {
        const [res] = await db.select({ value: count() }).from(scheduledPosts)
        return Number(res?.value ?? 0)
      },
      0
    ),
  ])

  const companyInfo = getCompanyInfo(agencySettingsRow)
  const summaryCounts: CampaignsSummaryCounts = {
    totalScheduledPosts: totalScheduledPostsCount,
    postsPage,
    postsPageSize,
  }

  return (
    <CampaignsHubClient
      initialNowMs={getServerNowMs()}
      userRole={session.user.role === "super_admin" ? "super_admin" : "staff"}
      companyInfo={{
        officeAddress: companyInfo.officeAddress,
        primaryWhatsapp: companyInfo.primaryWhatsapp,
        normalizedWhatsapp: companyInfo.normalizedWhatsapp,
        hotlineDisplay: companyInfo.hotlineDisplay,
      }}
      tiktokDirectPostApproved={isTikTokDirectPostApproved()}
      gbpApiApproved={isGbpApiApproved()}
      summaryCounts={summaryCounts}
      degradedWarnings={degradedWarnings}
      socialIntegrations={allSocialIntegrations}
      scheduledPosts={allScheduledPosts}
    />
  )
}
