import * as React from "react"
import { and, desc, eq, ne, sql } from "drizzle-orm"

import { db } from "@/db"
import {
  agencySettings,
  auditLogs,
  socialIntegrations,
  suppliers,
  user,
} from "@/db/schema"
import { requireAdmin } from "@/lib/auth-guard"
import { ConnectionsSettingsClient } from "@/components/admin/hubs/connections-settings-client"
import type { SafeSocialIntegration } from "@/app/actions/social-scheduler"
import type { AgencySettingsData } from "@/components/admin/catalog/settings-client"
import type { UserAccountData } from "@/components/admin/catalog/users-client"
import type { AuditLogRow } from "@/components/admin/settings/audit-logs-client"
import { projectSafeSocialIntegrationDto } from "@/components/admin/settings/safe-settings-dto"
import { evaluateSystemConfigHealth } from "@/components/admin/settings/config-health"
import type {
  SocialIntegrationStatus,
  SocialProviderId,
} from "@/lib/social/types"

export const metadata = {
  title: "Settings & Access | Al Ramlah Travels Admin",
  description:
    "Manage Core 5 Social OAuth integrations, agency branding and banking parameters, 8-subsystem config readiness, and staff RBAC.",
}

interface AdminSettingsPageProps {
  searchParams: Promise<{
    tab?: string
    connected?: string
    error?: string
    oauth_select?: string
    selectAccount?: string
    integrationId?: string
  }>
}

function getServerNowMs(): number {
  return Date.now()
}

export default async function AdminSettingsPage({
  searchParams,
}: AdminSettingsPageProps) {
  const session = await requireAdmin()
  const currentUser = session.user as {
    id: string
    role?: string
    name?: string
    email?: string
  }
  const currentUserRole = currentUser.role ?? "staff"
  const isSuperAdmin = currentUserRole === "super_admin"

  const resolvedSearchParams = await searchParams

  // 1. Fetch Agency Settings
  const [settings] = await db
    .select()
    .from(agencySettings)
    .where(eq(agencySettings.id, "default"))
    .limit(1)

  // 2. Fetch Connected Social Publishing Integrations & project strict secret-free DTOs (`T-038`)
  const socialRows = await db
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
      hasAccessToken: sql<boolean>`length(trim(${socialIntegrations.encryptedAccessToken})) > 0`,
      hasRefreshToken: sql<boolean>`coalesce(length(trim(${socialIntegrations.encryptedRefreshToken})), 0) > 0`,
      lastSyncedAt: socialIntegrations.lastSyncedAt,
      createdAt: socialIntegrations.createdAt,
    })
    .from(socialIntegrations)
    .orderBy(desc(socialIntegrations.createdAt))

  const safeSocialIntegrations: SafeSocialIntegration[] = socialRows.map(
    (row) =>
      projectSafeSocialIntegrationDto({
        ...row,
        provider: row.provider as SocialProviderId,
        status: (row.status as SocialIntegrationStatus) || "ACTIVE",
      })
  )

  // 3. Count Active Non-Manual Vendor MCP Sync Suppliers
  const [vendorCountRow] = await db
    .select({
      count: sql<number>`COUNT(*)::int`,
    })
    .from(suppliers)
    .where(
      and(
        eq(suppliers.isActive, true),
        ne(suppliers.vendorAdapter, "manual")
      )
    )

  const activeVendorAdaptersCount = Number(vendorCountRow?.count ?? 0)

  // 4. Fetch Staff Accounts strictly for Super Admin (`T-061`)
  let staffUsers: UserAccountData[] = []
  if (isSuperAdmin) {
    const allUsers = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
      })
      .from(user)
      .orderBy(desc(user.createdAt))

    staffUsers = allUsers.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role === "super_admin" ? "super_admin" : "staff",
      isActive: u.isActive,
      createdAt: u.createdAt,
    }))
  }

  // 4b. Fetch Latest 200 Immutable Audit Log Entries strictly for Super Admin
  let auditLogRows: AuditLogRow[] = []
  if (isSuperAdmin) {
    try {
      const rows = await db
        .select({
          id: auditLogs.id,
          actorId: auditLogs.actorId,
          actorRole: auditLogs.actorRole,
          action: auditLogs.action,
          entityType: auditLogs.entityType,
          entityId: auditLogs.entityId,
          beforeJson: auditLogs.beforeJson,
          afterJson: auditLogs.afterJson,
          ipHash: auditLogs.ipHash,
          requestId: auditLogs.requestId,
          createdAt: auditLogs.createdAt,
        })
        .from(auditLogs)
        .orderBy(desc(auditLogs.createdAt))
        .limit(200)

      auditLogRows = rows.map((row) => ({
        id: row.id,
        actorId: row.actorId,
        actorRole: row.actorRole,
        action: row.action,
        entityType: row.entityType,
        entityId: row.entityId,
        beforeJson: row.beforeJson ?? null,
        afterJson: row.afterJson ?? null,
        ipHash: row.ipHash,
        requestId: row.requestId,
        createdAt: row.createdAt.toISOString(),
      }))
    } catch {
      auditLogRows = []
    }
  }

  // 5. Evaluate 8-Subsystem Config Health (`OD-12`, zero secrets transmitted)
  const configHealth = evaluateSystemConfigHealth(process.env, {
    activeSocialCount: safeSocialIntegrations.filter((s) => s.isActive).length,
    ibanVerified: settings?.ibanVerified ?? false,
    activeVendorAdaptersCount,
  })

  const safeAgencySettings: AgencySettingsData | null = settings
    ? {
        agencyName: settings.agencyName,
        legalEntityName: settings.legalEntityName,
        tagline: settings.tagline,
        primaryWhatsapp: settings.primaryWhatsapp,
        secondaryPhone: settings.secondaryPhone,
        supportEmail: settings.supportEmail,
        officeAddress: settings.officeAddress,
        mapsEmbedUrl: settings.mapsEmbedUrl,
        facebookUrl: settings.facebookUrl,
        instagramUrl: settings.instagramUrl,
        youtubeUrl: settings.youtubeUrl,
        tiktokUrl: settings.tiktokUrl,
        workingHours: settings.workingHours,
        slaOverdueHours: settings.slaOverdueHours,
        sarToPkrRate: settings.sarToPkrRate,
        dtsLicense: settings.dtsLicense,
        moraLicense: settings.moraLicense,
        iataCode: settings.iataCode,
        ntnNumber: settings.ntnNumber,
        bankName: settings.bankName,
        accountTitle: settings.accountTitle,
        officialIban: settings.officialIban,
        ibanVerified: settings.ibanVerified,
      }
    : null

  return (
    <ConnectionsSettingsClient
      initialTab={resolvedSearchParams.tab}
      connectedProvider={resolvedSearchParams.connected}
      urlError={resolvedSearchParams.error}
      oauthSelectProvider={
        resolvedSearchParams.oauth_select || resolvedSearchParams.selectAccount
      }
      pendingIntegrationId={resolvedSearchParams.integrationId}
      agencySettings={safeAgencySettings}
      socialIntegrations={safeSocialIntegrations}
      configHealth={configHealth}
      staffUsers={staffUsers}
      auditLogs={auditLogRows}
      currentUserId={currentUser.id}
      currentUserRole={currentUserRole}
      initialNowMs={getServerNowMs()}
    />
  )
}
