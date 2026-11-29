"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileJson,
  Loader2,
  RefreshCw,
  Server,
  ShieldAlert,
  Terminal,
} from "lucide-react"
import {
  importVendorSyncPayloadAction,
  updateSupplierMarkupAndRecalculateAction,
} from "@/app/actions/vendor-sync"
import {
  Alert,
  AlertAction,
  AlertDescription,
} from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"

export interface VendorSyncItemRecord {
  id: string
  supplierId: string
  itemKind: "umrah_package" | "group_ticket"
  vendorExternalRef: string
  flightGroupKey: string | null
  upstreamSource: string | null
  payloadJson: Record<string, unknown>
  totalHotelOptionsCount?: number
  status: "staged" | "published" | "dismissed"
  publishedPackageId: string | null
  publishedDepartureId: string | null
  publishedTicketId: string | null
  lastSyncedAt: Date | string
  supplier: {
    id: string
    name: string
    slug: string
    codePrefix: string
    vendorAdapter: "manual" | "upsky_mcp" | "saer_mcp" | "tfc_mcp"
    umrahMarkupMode: "fixed_pkr" | "percent"
    umrahMarkupValue: number
    ticketMarkupMode: "fixed_pkr" | "percent"
    ticketMarkupValue: number
  }
}

export interface SupplierStudioSummary {
  id: string
  name: string
  slug: string
  codePrefix: string
  vendorAdapter: "manual" | "upsky_mcp" | "saer_mcp" | "tfc_mcp"
  umrahMarkupMode: "fixed_pkr" | "percent"
  umrahMarkupValue: number
  ticketMarkupMode: "fixed_pkr" | "percent"
  ticketMarkupValue: number
  upskyCommissionDeductionPkr: number
  autoUpdatePublishedOnSync: boolean
  liveFlightsCount: number
  totalFlightsCount: number
  liveTicketsCount: number
  totalTicketsCount: number
  totalCombinationsCount: number
  lastSyncedAt: string | null
  updatedAt: string
}

export interface VendorSyncInboxClientProps {
  suppliers?: SupplierStudioSummary[]
  initialItems?: VendorSyncItemRecord[]
  isSuperAdmin: boolean
}

type MarkupModeValue = "fixed_pkr" | "percent"

interface SupplierDraftState {
  umrahMarkupMode: MarkupModeValue
  umrahMarkupValue: number
  ticketMarkupMode: MarkupModeValue
  ticketMarkupValue: number
  upskyCommissionDeductionPkr: number
}

const ADAPTER_BADGE_LABELS: Record<
  SupplierStudioSummary["vendorAdapter"],
  string
> = {
  saer_mcp: "SAER.PK MCP",
  upsky_mcp: "UpSky MCP",
  tfc_mcp: "TFC Tours MCP",
  manual: "Manual Feed",
}

function formatPktTimestamp(raw: string | null | undefined): string {
  if (!raw) return "Never synced"
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return "Recently synced"
  return new Intl.DateTimeFormat("en-PK", {
    timeZone: "Asia/Karachi",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}

function SupplierMarkupCard({
  supplier,
  busyId,
  onSave,
}: {
  supplier: SupplierStudioSummary
  busyId: string | null
  onSave: (supplier: SupplierStudioSummary, draft: SupplierDraftState) => void
}) {
  const [umrahMarkupMode, setUmrahMarkupMode] = React.useState<MarkupModeValue>(
    supplier.umrahMarkupMode
  )
  const [umrahMarkupValue, setUmrahMarkupValue] = React.useState<number>(
    supplier.umrahMarkupValue
  )
  const [ticketMarkupMode, setTicketMarkupMode] =
    React.useState<MarkupModeValue>(supplier.ticketMarkupMode)
  const [ticketMarkupValue, setTicketMarkupValue] = React.useState<number>(
    supplier.ticketMarkupValue
  )
  const [upskyCommissionDeductionPkr, setUpskyCommissionDeductionPkr] =
    React.useState<number>(supplier.upskyCommissionDeductionPkr)

  const [prevSupplier, setPrevSupplier] = React.useState(supplier)
  if (prevSupplier !== supplier) {
    setPrevSupplier(supplier)
    setUmrahMarkupMode(supplier.umrahMarkupMode)
    setUmrahMarkupValue(supplier.umrahMarkupValue)
    setTicketMarkupMode(supplier.ticketMarkupMode)
    setTicketMarkupValue(supplier.ticketMarkupValue)
    setUpskyCommissionDeductionPkr(supplier.upskyCommissionDeductionPkr)
  }

  const isUpsky =
    supplier.vendorAdapter === "upsky_mcp" ||
    supplier.slug.toLowerCase() === "upsky"
  const isBusy = busyId === `save-${supplier.id}`

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSave(supplier, {
      umrahMarkupMode,
      umrahMarkupValue,
      ticketMarkupMode,
      ticketMarkupValue,
      upskyCommissionDeductionPkr,
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-2xs"
    >
      <div className="flex flex-col gap-4">
        {/* Card Header */}
        <div className="flex items-start justify-between gap-2 border-b border-border/80 pb-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge className="bg-primary font-mono text-[11px] font-bold text-primary-foreground">
                {supplier.codePrefix}
              </Badge>
              <Badge
                variant="outline"
                className="border-gold-border bg-accent/40 text-[11px] font-medium text-gold-text"
              >
                {ADAPTER_BADGE_LABELS[supplier.vendorAdapter]}
              </Badge>
            </div>
            <h3 className="mt-2 truncate font-sans text-base font-bold text-foreground">
              {supplier.name}
            </h3>
          </div>

          <Badge
            variant="outline"
            className="shrink-0 border-status-success-border bg-status-success-bg text-[11px] font-semibold text-status-success"
          >
            Auto-Publish Live
          </Badge>
        </div>

        {/* Telemetry Grid */}
        <div className="grid grid-cols-3 gap-2 rounded-lg border border-border/70 bg-secondary/40 p-2.5">
          <div>
            <span className="block text-[11px] font-medium text-muted-foreground">
              Last Synced
            </span>
            <span className="mt-0.5 block font-mono text-xs font-semibold text-foreground tabular-nums">
              {formatPktTimestamp(supplier.lastSyncedAt)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] font-medium text-muted-foreground">
              Live Flights
            </span>
            <span className="mt-0.5 block font-mono text-xs font-bold text-primary tabular-nums">
              {supplier.liveFlightsCount.toLocaleString("en-PK")}
              {supplier.totalFlightsCount > supplier.liveFlightsCount && (
                <span className="font-normal text-muted-foreground">
                  /{supplier.totalFlightsCount}
                </span>
              )}
            </span>
          </div>
          <div>
            <span className="block text-[11px] font-medium text-muted-foreground">
              Live Tickets
            </span>
            <span className="mt-0.5 block font-mono text-xs font-bold text-foreground tabular-nums">
              {supplier.liveTicketsCount.toLocaleString("en-PK")}
              {supplier.totalTicketsCount > supplier.liveTicketsCount && (
                <span className="font-normal text-muted-foreground">
                  /{supplier.totalTicketsCount}
                </span>
              )}
            </span>
          </div>
        </div>

        {/* Umrah Markup Controls */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1">
            <Label
              htmlFor={`umrah-mode-${supplier.id}`}
              className="text-xs font-semibold text-foreground"
            >
              Umrah Markup Mode
            </Label>
            <NativeSelect
              id={`umrah-mode-${supplier.id}`}
              value={umrahMarkupMode}
              onChange={(e) =>
                setUmrahMarkupMode(e.target.value as MarkupModeValue)
              }
              className="w-full [&_select]:h-9 [&_select]:cursor-pointer [&_select]:bg-background [&_select]:text-xs [&_select]:font-medium"
            >
              <NativeSelectOption value="fixed_pkr">
                Fixed PKR (+PKR)
              </NativeSelectOption>
              <NativeSelectOption value="percent">
                Percent (+%)
              </NativeSelectOption>
            </NativeSelect>
          </div>
          <div className="flex flex-col gap-1">
            <Label
              htmlFor={`umrah-val-${supplier.id}`}
              className="text-xs font-semibold text-foreground"
            >
              Umrah Markup Value
            </Label>
            <Input
              id={`umrah-val-${supplier.id}`}
              type="number"
              min={0}
              value={umrahMarkupValue}
              onChange={(e) =>
                setUmrahMarkupValue(
                  Math.max(0, Number.parseInt(e.target.value, 10) || 0)
                )
              }
              className="h-9 bg-card font-mono text-xs font-bold tabular-nums"
              required
            />
          </div>
        </div>

        {/* Ticket Markup Controls */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1">
            <Label
              htmlFor={`tkt-mode-${supplier.id}`}
              className="text-xs font-semibold text-foreground"
            >
              Ticket Markup Mode
            </Label>
            <NativeSelect
              id={`tkt-mode-${supplier.id}`}
              value={ticketMarkupMode}
              onChange={(e) =>
                setTicketMarkupMode(e.target.value as MarkupModeValue)
              }
              className="w-full [&_select]:h-9 [&_select]:cursor-pointer [&_select]:bg-background [&_select]:text-xs [&_select]:font-medium"
            >
              <NativeSelectOption value="fixed_pkr">
                Fixed PKR (+PKR)
              </NativeSelectOption>
              <NativeSelectOption value="percent">
                Percent (+%)
              </NativeSelectOption>
            </NativeSelect>
          </div>
          <div className="flex flex-col gap-1">
            <Label
              htmlFor={`tkt-val-${supplier.id}`}
              className="text-xs font-semibold text-foreground"
            >
              Ticket Markup Value
            </Label>
            <Input
              id={`tkt-val-${supplier.id}`}
              type="number"
              min={0}
              value={ticketMarkupValue}
              onChange={(e) =>
                setTicketMarkupValue(
                  Math.max(0, Number.parseInt(e.target.value, 10) || 0)
                )
              }
              className="h-9 bg-card font-mono text-xs font-bold tabular-nums"
              required
            />
          </div>
        </div>

        {/* UpSky Commission Deduction */}
        {isUpsky && (
          <div className="flex flex-col gap-1 rounded-lg border border-gold-border/70 bg-accent/25 p-3">
            <Label
              htmlFor={`upsky-ded-${supplier.id}`}
              className="text-xs font-semibold text-gold-text"
            >
              UpSky Commission Deduction (PKR)
            </Label>
            <Input
              id={`upsky-ded-${supplier.id}`}
              type="number"
              min={0}
              value={upskyCommissionDeductionPkr}
              onChange={(e) =>
                setUpskyCommissionDeductionPkr(
                  Math.max(0, Number.parseInt(e.target.value, 10) || 0)
                )
              }
              className="h-9 bg-card font-mono text-xs font-bold tabular-nums"
              required
            />
            <span className="text-[11px] text-muted-foreground">
              Stripped from UpSky portal rate to isolate wholesale net cost.
            </span>
          </div>
        )}
      </div>

      {/* Save & Recalculate */}
      <Button
        type="submit"
        size="sm"
        disabled={Boolean(busyId)}
        className="h-10 w-full cursor-pointer gap-2 bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {isBusy ? (
          <Loader2
            className="size-4 animate-spin text-gold motion-reduce:animate-none"
            aria-hidden="true"
          />
        ) : (
          <RefreshCw className="size-4 text-gold" aria-hidden="true" />
        )}
        <span>Save &amp; Recalculate All Live Prices</span>
      </Button>
    </form>
  )
}

export function VendorSyncInboxClient({
  suppliers = [],
  isSuperAdmin,
}: VendorSyncInboxClientProps) {
  const router = useRouter()
  const [notice, setNotice] = React.useState<{
    type: "success" | "info" | "error"
    text: string
  } | null>(null)
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [importExpanded, setImportExpanded] = React.useState(false)
  const [importJsonText, setImportJsonText] = React.useState("")

  async function handleSaveMarkup(
    supplier: SupplierStudioSummary,
    draft: SupplierDraftState
  ) {
    setBusyId(`save-${supplier.id}`)
    setNotice(null)
    try {
      const isUpsky =
        supplier.vendorAdapter === "upsky_mcp" ||
        supplier.slug.toLowerCase() === "upsky"

      const res = await updateSupplierMarkupAndRecalculateAction({
        supplierId: supplier.id,
        umrahMarkupMode: draft.umrahMarkupMode,
        umrahMarkupValue: draft.umrahMarkupValue,
        ticketMarkupMode: draft.ticketMarkupMode,
        ticketMarkupValue: draft.ticketMarkupValue,
        ...(isUpsky
          ? { upskyCommissionDeductionPkr: draft.upskyCommissionDeductionPkr }
          : {}),
      })

      if (!res.success) {
        const errMsg = res.error || `Failed to recalculate ${supplier.name} prices.`
        setNotice({
          type: "error",
          text: errMsg,
        })
        toast.add({
          title: "Markup update failed",
          description: errMsg,
          type: "error",
        })
        return
      }

      const okMsg = `Saved markup rules for ${supplier.name} and recalculated ${res.updatedPackagesCount.toLocaleString("en-PK")} Umrah package(s) and ${res.updatedTicketsCount.toLocaleString("en-PK")} group ticket block(s).`
      setNotice({
        type: "success",
        text: okMsg,
      })
      toast.add({
        title: `${supplier.name} prices recalculated`,
        description: okMsg,
        type: "success",
      })
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  async function handleImportJson(e: React.FormEvent) {
    e.preventDefault()
    if (!importJsonText.trim()) return
    setBusyId("import-json")
    setNotice(null)
    try {
      const res = await importVendorSyncPayloadAction(importJsonText.trim())
      if (!res.success || !res.summary) {
        const errMsg = res.error || "Failed to import vendor sync JSON payload."
        setNotice({
          type: "error",
          text: errMsg,
        })
        toast.add({
          title: "Vendor payload import failed",
          description: errMsg,
          type: "error",
        })
        return
      }

      setImportJsonText("")
      setImportExpanded(false)
      const okMsg = `Synced ${res.summary.supplierName}: ${res.summary.autoPublishedPackages} new flight(s), ${res.summary.autoUpdatedPackages} updated flight(s), ${res.summary.autoPublishedTickets} new ticket(s), ${res.summary.autoUpdatedTickets} updated ticket(s), ${res.summary.syncedHotels} new hotel(s).`
      setNotice({
        type: "success",
        text: okMsg,
      })
      toast.add({
        title: "Vendor inventory imported",
        description: okMsg,
        type: "success",
      })
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  if (!isSuperAdmin) {
    return (
      <Empty className="border border-border bg-card p-12 shadow-2xs">
        <EmptyHeader>
          <EmptyMedia variant="icon" className="size-12 rounded-xl bg-status-warning-bg text-status-warning">
            <ShieldAlert className="size-6" aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle className="text-base font-bold text-foreground">
            Super Administrator Access Required
          </EmptyTitle>
          <EmptyDescription className="text-xs">
            Supplier markup controls, wholesale net costs, and MCP feed ingestion are restricted to Super Administrators.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <Alert
          variant={notice.type === "error" ? "destructive" : "default"}
          className={cn(
            "px-4 py-2.5 text-xs font-medium",
            notice.type === "error"
              ? "border-status-danger-border bg-status-danger-bg text-status-danger"
              : notice.type === "info"
                ? "border-status-info-border bg-status-info-bg text-status-info"
                : "border-status-success-border bg-status-success-bg text-status-success"
          )}
        >
          {notice.type === "error" ? (
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          )}
          <AlertDescription className="text-xs text-current">
            {notice.text}
          </AlertDescription>
          <AlertAction>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="cursor-pointer text-xs font-semibold underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Dismiss
            </button>
          </AlertAction>
        </Alert>
      )}

      {/* Supplier Cards Grid */}
      {suppliers.length === 0 ? (
        <Empty className="border border-dashed border-border bg-card p-10">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="size-11 rounded-xl bg-accent/50 text-gold-text">
              <Server className="size-6" aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle className="text-sm font-bold text-foreground">
              No active B2B suppliers loaded
            </EmptyTitle>
            <EmptyDescription className="text-xs">
              Run <code className="font-mono">npm run vendor:sync</code> or import
              a JSON payload below to register SAER.PK, UpSky, or TFC Tours.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {suppliers.map((supplier) => (
            <SupplierMarkupCard
              key={supplier.id}
              supplier={supplier}
              busyId={busyId}
              onSave={handleSaveMarkup}
            />
          ))}
        </div>
      )}

      {/* How Live Sync Works + Collapsible Manual Payload Import */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-2xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <Terminal className="size-4 text-gold-text" aria-hidden="true" />
              <h2 className="font-sans text-sm font-bold text-foreground">
                How Live Vendor Auto-Sync Works
              </h2>
            </div>
            <ol className="flex flex-col gap-1 text-xs text-muted-foreground">
              <li>
                1. Run{" "}
                <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-foreground">
                  npm run vendor:sync
                </code>{" "}
                from the operator station (or push{" "}
                <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-foreground">
                  al-ramlah-vendor-sync/v2
                </code>{" "}
                to{" "}
                <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-foreground">
                  /api/admin/vendor-sync
                </code>
                ).
              </li>
              <li>
                2. Synced Umrah flights, hotel matrices, and group ticket blocks
                auto-publish live with each supplier&apos;s markup rules applied
                server-side (0-priced tiers stay &ldquo;On Request&rdquo;).
              </li>
              <li>
                3. Editing any supplier&apos;s markup above and clicking{" "}
                <strong className="font-semibold text-foreground">
                  Save &amp; Recalculate All Live Prices
                </strong>{" "}
                updates every linked package, hotel matrix tier, and ticket
                block immediately.
              </li>
            </ol>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-expanded={importExpanded}
            onClick={() => setImportExpanded((prev) => !prev)}
            className="shrink-0 cursor-pointer gap-1.5 border-gold-border bg-background text-xs font-semibold text-foreground hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <FileJson className="size-3.5 text-gold-text" aria-hidden="true" />
            <span>Manual Payload Import (JSON)</span>
            {importExpanded ? (
              <ChevronUp className="size-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="size-3.5" aria-hidden="true" />
            )}
          </Button>
        </div>

        {importExpanded && (
          <form
            onSubmit={handleImportJson}
            className="flex flex-col gap-3 border-t border-border pt-4"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <Label
                htmlFor="manual-sync-json-input"
                className="text-xs font-semibold text-foreground"
              >
                Paste or upload{" "}
                <code className="font-mono">al-ramlah-vendor-sync/v2</code> JSON
              </Label>
              <Input
                type="file"
                accept="application/json,.json"
                aria-label="Upload vendor sync JSON file"
                className="h-8 w-full cursor-pointer text-xs sm:w-64"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  const text = await file.text()
                  setImportJsonText(text)
                }}
              />
            </div>

            <Textarea
              id="manual-sync-json-input"
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              placeholder='{"schemaVersion": "al-ramlah-vendor-sync/v2", "vendor": "saer", ...}'
              className="min-h-[180px] bg-background font-mono text-xs"
              required
            />

            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setImportExpanded(false)}
                className="cursor-pointer text-xs"
              >
                Close
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={busyId === "import-json" || !importJsonText.trim()}
                className="cursor-pointer gap-1.5 bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {busyId === "import-json" && (
                  <Loader2
                    className="size-3.5 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                )}
                <span>Ingest &amp; Auto-Publish Payload</span>
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
