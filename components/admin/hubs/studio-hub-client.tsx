"use client"

import * as React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Package, Plane, Plus, Server } from "lucide-react"
import type { PackageWithRelations } from "@/components/admin/catalog/groups-client"
import {
  GroupTicketsWorkbenchClient,
  type GroupTicketRecord,
} from "@/components/admin/studio/group-tickets-workbench-client"
import type { StudioHotelOption } from "@/components/admin/studio/package-builder-sheet"
import { PackageWorkbenchClient } from "@/components/admin/studio/package-workbench-client"
import {
  VendorSyncInboxClient,
  type VendorSyncItemRecord,
} from "@/components/admin/studio/vendor-sync-inbox-client"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type StudioTabKey = "packages" | "tickets" | "sync"

export function resolveStudioTab(rawTab?: string | null): StudioTabKey {
  const normalized = (rawTab ?? "").trim().toLowerCase()
  switch (normalized) {
    case "tickets":
    case "group-tickets":
    case "group_tickets":
      return "tickets"
    case "sync":
    case "vendor-sync":
    case "vendor_sync":
    case "inbox":
      return "sync"
    default:
      return "packages"
  }
}

export interface StudioHubClientProps {
  initialTab?: string
  todayPktIso: string
  isSuperAdmin: boolean
  groupPackages: PackageWithRelations[]
  groupTickets: GroupTicketRecord[]
  vendorSyncItems: VendorSyncItemRecord[]
  airlines: { id: string; name: string; iataCode: string }[]
  hotels: StudioHotelOption[]
  departureCities: { id: string; cityName: string; airportCode: string }[]
}

const TAB_CONFIG: Array<{
  key: StudioTabKey
  label: string
  icon: React.ComponentType<{ className?: string }>
  description: string
  superAdminOnly?: boolean
}> = [
  {
    key: "packages",
    label: "Umrah Packages",
    icon: Package,
    description:
      "5-tier room matrices, With-Flight & Land-Only itineraries, hotel options, and departure batches",
  },
  {
    key: "tickets",
    label: "Group Tickets",
    icon: Plane,
    description:
      "Confirmed airline seat blocks across Umrah, KSA One-Way, UAE One-Way, Gulf & UK sectors",
  },
  {
    key: "sync",
    label: "Vendor Sync Inbox",
    icon: Server,
    description:
      "Stage, curate, and publish UpSky, SAER.PK & TFC Tours MCP inventory feeds",
    superAdminOnly: true,
  },
]

export function StudioHubClient({
  initialTab = "packages",
  todayPktIso,
  isSuperAdmin,
  groupPackages,
  groupTickets,
  vendorSyncItems,
  airlines,
  hotels,
  departureCities,
}: StudioHubClientProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const activeTab = React.useMemo(() => {
    const urlTab = searchParams.get("tab")
    return resolveStudioTab(urlTab || initialTab)
  }, [searchParams, initialTab])

  const [builderOpen, setBuilderOpen] = React.useState(false)
  const [editingPackage, setEditingPackage] =
    React.useState<PackageWithRelations | null>(null)

  const stagedSyncCount = React.useMemo(
    () => vendorSyncItems.filter((item) => item.status === "staged").length,
    [vendorSyncItems]
  )

  function handleTabChange(nextTab: StudioTabKey) {
    const params = new URLSearchParams(searchParams.toString())
    params.set("tab", nextTab)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  const visibleTabs = React.useMemo(
    () => TAB_CONFIG.filter((t) => !t.superAdminOnly || isSuperAdmin),
    [isSuperAdmin]
  )

  const tabCounts: Record<StudioTabKey, number> = {
    packages: groupPackages.length,
    tickets: groupTickets.length,
    sync: stagedSyncCount,
  }

  const activeMeta =
    TAB_CONFIG.find((t) => t.key === activeTab) ?? TAB_CONFIG[0]!

  return (
    <div className="flex flex-col gap-6">
      {/* Operate Hub Header */}
      <div className="flex flex-col gap-3 border-b border-border/80 pb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Inventory &amp; Vendor Sync Studio
            </h1>
            <p className="mt-1 max-w-3xl text-xs text-muted-foreground sm:text-sm">
              Manage fixed-departure and land-only Umrah packages, standalone
              group airline ticket blocks, and automated MCP supplier feeds.
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="border-gold-border bg-accent/40 text-[11px] font-medium text-gold-text"
              >
                Hub 1: Packages, Tickets &amp; Sync
              </Badge>
              <Badge
                variant="outline"
                className="border-primary/25 bg-primary/5 text-[11px] text-primary"
              >
                <span className="font-mono font-semibold tabular-nums">
                  {groupPackages.length}
                </span>{" "}
                Umrah Packages
              </Badge>
              <Badge
                variant="outline"
                className="border-primary/25 bg-primary/5 text-[11px] text-primary"
              >
                <span className="font-mono font-semibold tabular-nums">
                  {groupTickets.length}
                </span>{" "}
                Group Tickets
              </Badge>
              {isSuperAdmin && (
                <Badge
                  variant="outline"
                  className="border-gold-border bg-accent/40 text-[11px] text-gold-text"
                >
                  <span className="font-mono font-semibold tabular-nums">
                    {stagedSyncCount}
                  </span>{" "}
                  Staged Vendor Items
                </Badge>
              )}
            </div>
          </div>

          {activeTab === "packages" && (
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setEditingPackage(null)
                setBuilderOpen(true)
              }}
              className="h-9 shrink-0 cursor-pointer gap-1.5 bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Plus className="size-4 text-gold" aria-hidden="true" />
              <span>New Umrah Package</span>
            </Button>
          )}
        </div>

        {/* Navigation Pill Bar */}
        <div
          tabIndex={0}
          className="mt-2 no-scrollbar flex gap-1.5 overflow-x-auto rounded-xl border border-border/80 bg-muted/40 p-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {visibleTabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.key
            const count = tabCounts[tab.key]

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTabChange(tab.key)}
                className={cn(
                  "flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:bg-card/80 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
                  isActive
                    ? "border border-gold-border bg-card text-primary shadow-xs"
                    : "text-muted-foreground hover:bg-card/60 hover:text-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "size-4 shrink-0 transition-colors motion-reduce:transition-none",
                    isActive ? "text-gold-text" : "text-muted-foreground"
                  )}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "ml-0.5 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : tab.key === "sync" && stagedSyncCount > 0
                        ? "bg-gold text-gold-foreground"
                        : "bg-muted text-muted-foreground"
                  )}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Tab Context Banner */}
      <div className="flex items-center justify-between rounded-lg border border-border/60 bg-card px-4 py-2.5 shadow-2xs">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-foreground">
            {activeMeta.label}:
          </span>
          <span className="hidden text-muted-foreground sm:inline">
            {activeMeta.description}
          </span>
        </div>
        <Badge
          variant="outline"
          className="font-mono text-[11px] text-muted-foreground"
        >
          ?tab={activeTab}
        </Badge>
      </div>

      {/* Active View */}
      {activeTab === "packages" && (
        <PackageWorkbenchClient
          initialPackages={groupPackages}
          airlines={airlines}
          hotels={hotels}
          departureCities={departureCities}
          todayPktIso={todayPktIso}
          isSuperAdmin={isSuperAdmin}
          onSwitchToSync={
            isSuperAdmin ? () => handleTabChange("sync") : undefined
          }
          builderOpen={builderOpen}
          onBuilderOpenChange={setBuilderOpen}
          editingPackage={editingPackage}
          onEditingPackageChange={setEditingPackage}
        />
      )}

      {activeTab === "tickets" && (
        <GroupTicketsWorkbenchClient
          initialTickets={groupTickets}
          airlines={airlines}
          departureCities={departureCities}
          todayPktIso={todayPktIso}
          isSuperAdmin={isSuperAdmin}
        />
      )}

      {activeTab === "sync" && (
        <VendorSyncInboxClient
          initialItems={vendorSyncItems}
          isSuperAdmin={isSuperAdmin}
        />
      )}
    </div>
  )
}
