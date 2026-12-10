"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FileJson,
  Inbox,
  Loader2,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  Terminal,
  Trash2,
  Upload,
  X,
} from "lucide-react"
import {
  queryStagedVendorSyncItemsAction,
  type StagedVendorSyncItemSummary,
  type StudioPaginationMeta,
} from "@/app/actions/studio-queries"
import {
  curateAndPublishStagedFlightGroupAction,
  dismissVendorSyncItemsAction,
  importVendorSyncPayloadAction,
  publishStagedGroupTicketsAction,
  updateSupplierMarkupAndRecalculateAction,
} from "@/app/actions/vendor-sync"
import {
  Alert,
  AlertAction,
  AlertDescription,
} from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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
    vendorAdapter:
      | "manual"
      | "upsky_mcp"
      | "saer_mcp"
      | "tfc_mcp"
      | "jinnah_mcp"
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
  vendorAdapter:
    | "manual"
    | "upsky_mcp"
    | "saer_mcp"
    | "tfc_mcp"
    | "jinnah_mcp"
  umrahMarkupMode: "fixed_pkr" | "percent"
  umrahMarkupValue: number
  ticketMarkupMode: "fixed_pkr" | "percent"
  ticketMarkupValue: number
  commissionDeductionPkr?: number
  upskyCommissionDeductionPkr?: number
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
  initialStagedItems?: StagedVendorSyncItemSummary[]
  initialStagedPagination?: StudioPaginationMeta
  isSuperAdmin: boolean
}

type MarkupModeValue = "fixed_pkr" | "percent"
type StagedKindFilter = "all" | "umrah_package" | "group_ticket"

interface SupplierDraftState {
  umrahMarkupMode: MarkupModeValue
  umrahMarkupValue: number
  ticketMarkupMode: MarkupModeValue
  ticketMarkupValue: number
  commissionDeductionPkr: number
  overwriteCustomMarkups: boolean
}

const STAGED_QUEUE_PAGE_SIZE = 50

const ADAPTER_BADGE_LABELS: Record<
  SupplierStudioSummary["vendorAdapter"],
  string
> = {
  saer_mcp: "SAER.PK MCP",
  upsky_mcp: "UpSky MCP",
  tfc_mcp: "TFC Tours MCP",
  jinnah_mcp: "Jinnah Travels MCP",
  manual: "Manual Feed",
}

const STAGED_KIND_PILLS: Array<{ value: StagedKindFilter; label: string }> = [
  { value: "all", label: "All Types" },
  { value: "umrah_package", label: "Umrah Packages" },
  { value: "group_ticket", label: "Group Tickets" },
]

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

function formatUpstreamSourceBadge(
  upstreamSource: string | null | undefined,
  vendorAdapter: SupplierStudioSummary["vendorAdapter"]
): string | null {
  const clean = (upstreamSource ?? "").trim()
  if (!clean) return null
  if (/upsky/i.test(clean) && vendorAdapter !== "upsky_mcp") {
    return "Resold via UpSky"
  }
  if (/saer/i.test(clean) && vendorAdapter !== "saer_mcp") {
    return "Resold via SAER.PK"
  }
  if (/tfc/i.test(clean) && vendorAdapter !== "tfc_mcp") {
    return "Resold via TFC"
  }
  if (/jinnah/i.test(clean) && vendorAdapter !== "jinnah_mcp") {
    return "Resold via Jinnah"
  }
  return `Source: ${clean}`
}

function adaptLegacyItemsToStagedSummaries(
  items: VendorSyncItemRecord[]
): StagedVendorSyncItemSummary[] {
  return items
    .filter((item) => item.status === "staged")
    .map((item) => {
      const payload = item.payloadJson ?? {}
      const isTicket = item.itemKind === "group_ticket"
      const outboundObj =
        payload.outboundFlight && typeof payload.outboundFlight === "object"
          ? (payload.outboundFlight as Record<string, unknown>)
          : null
      const returnObj =
        payload.returnFlight && typeof payload.returnFlight === "object"
          ? (payload.returnFlight as Record<string, unknown>)
          : null
      const makkahObj =
        payload.makkahHotel && typeof payload.makkahHotel === "object"
          ? (payload.makkahHotel as Record<string, unknown>)
          : null
      const madinahObj =
        payload.madinahHotel && typeof payload.madinahHotel === "object"
          ? (payload.madinahHotel as Record<string, unknown>)
          : null
      const netObj =
        payload.trueNetPkr && typeof payload.trueNetPkr === "object"
          ? (payload.trueNetPkr as Record<string, unknown>)
          : null

      let leadNetPkr: number | null = null
      if (netObj) {
        const keys = isTicket
          ? ["adult"]
          : ["sharing", "quint", "quad", "triple", "double"]
        for (const k of keys) {
          const val = netObj[k]
          if (typeof val === "number" && Number.isFinite(val) && val > 0) {
            const rounded = Math.round(val)
            if (leadNetPkr === null || rounded < leadNetPkr) {
              leadNetPkr = rounded
            }
          }
        }
      }

      const rawOptions = Array.isArray(payload.hotelOptions)
        ? payload.hotelOptions.length
        : Array.isArray(payload.compactOptions)
          ? payload.compactOptions.length
          : 1
      const optionCount = isTicket
        ? 1
        : Math.max(1, item.totalHotelOptionsCount ?? rawOptions)

      return {
        id: item.id,
        supplierId: item.supplierId,
        supplierName: item.supplier.name,
        supplierCodePrefix: item.supplier.codePrefix,
        vendorAdapter: item.supplier.vendorAdapter,
        itemKind: item.itemKind,
        vendorExternalRef: item.vendorExternalRef,
        flightGroupKey: item.flightGroupKey,
        upstreamSource: item.upstreamSource,
        title:
          typeof payload.title === "string" && payload.title.trim()
            ? payload.title.trim()
            : typeof payload.sector === "string" && payload.sector.trim()
              ? payload.sector.trim()
              : item.vendorExternalRef,
        packageMode:
          payload.packageMode === "land_only" ||
          payload.packageMode === "with_flight"
            ? payload.packageMode
            : null,
        gatewayCode: isTicket
          ? typeof payload.originCode === "string"
            ? payload.originCode.toUpperCase()
            : null
          : typeof payload.gatewayCode === "string"
            ? payload.gatewayCode.toUpperCase()
            : null,
        sectorSummary: isTicket
          ? typeof payload.sector === "string"
            ? payload.sector
            : null
          : typeof payload.sectorSummary === "string"
            ? payload.sectorSummary
            : null,
        airlineName:
          typeof payload.airlineName === "string" ? payload.airlineName : null,
        airlineIataCode:
          typeof payload.airlineIataCode === "string"
            ? payload.airlineIataCode
            : null,
        outboundFlightNumber: isTicket
          ? typeof payload.outboundFlightNumber === "string"
            ? payload.outboundFlightNumber
            : null
          : outboundObj && typeof outboundObj.flightNumber === "string"
            ? outboundObj.flightNumber
            : null,
        returnFlightNumber: isTicket
          ? typeof payload.returnFlightNumber === "string"
            ? payload.returnFlightNumber
            : null
          : returnObj && typeof returnObj.flightNumber === "string"
            ? returnObj.flightNumber
            : null,
        departureDate: isTicket
          ? typeof payload.outboundDate === "string"
            ? payload.outboundDate
            : null
          : outboundObj && typeof outboundObj.departureDate === "string"
            ? outboundObj.departureDate
            : null,
        returnDate: isTicket
          ? typeof payload.returnDate === "string"
            ? payload.returnDate
            : null
          : returnObj && typeof returnObj.departureDate === "string"
            ? returnObj.departureDate
            : null,
        seatsAvailable:
          typeof payload.seatsAvailable === "number"
            ? payload.seatsAvailable
            : null,
        optionCount,
        leadNetPkr,
        makkahHotelName:
          !isTicket && makkahObj && typeof makkahObj.name === "string"
            ? makkahObj.name
            : null,
        madinahHotelName:
          !isTicket && madinahObj && typeof madinahObj.name === "string"
            ? madinahObj.name
            : null,
        lastSyncedAt:
          item.lastSyncedAt instanceof Date
            ? item.lastSyncedAt.toISOString()
            : String(item.lastSyncedAt),
      }
    })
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
  const resolvedInitialCommission =
    supplier.commissionDeductionPkr ??
    supplier.upskyCommissionDeductionPkr ??
    0
  const [commissionDeductionPkr, setCommissionDeductionPkr] =
    React.useState<number>(resolvedInitialCommission)
  const [overwriteCustomMarkups, setOverwriteCustomMarkups] =
    React.useState(false)

  const [prevSupplier, setPrevSupplier] = React.useState(supplier)
  if (prevSupplier !== supplier) {
    setPrevSupplier(supplier)
    setUmrahMarkupMode(supplier.umrahMarkupMode)
    setUmrahMarkupValue(supplier.umrahMarkupValue)
    setTicketMarkupMode(supplier.ticketMarkupMode)
    setTicketMarkupValue(supplier.ticketMarkupValue)
    setCommissionDeductionPkr(resolvedInitialCommission)
  }

  const isUpsky =
    supplier.vendorAdapter === "upsky_mcp" ||
    supplier.slug.toLowerCase() === "upsky"
  const isJinnah = supplier.vendorAdapter === "jinnah_mcp"
  const supportsCommissionDeduction = isUpsky || isJinnah
  const isBusy = busyId === `save-${supplier.id}`
  const isAutoUpdateLive = supplier.autoUpdatePublishedOnSync !== false

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSave(supplier, {
      umrahMarkupMode,
      umrahMarkupValue,
      ticketMarkupMode,
      ticketMarkupValue,
      commissionDeductionPkr,
      overwriteCustomMarkups,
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
            className={cn(
              "shrink-0 text-[11px] font-semibold",
              isAutoUpdateLive
                ? "border-status-success-border bg-status-success-bg text-status-success"
                : "border-border bg-secondary text-muted-foreground"
            )}
          >
            {isAutoUpdateLive ? "Auto-Update Live" : "Auto-Update Paused"}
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

        {/* Commission Deduction (UpSky / Jinnah MCP) */}
        {supportsCommissionDeduction && (
          <div className="flex flex-col gap-1 rounded-lg border border-gold-border/70 bg-accent/25 p-3">
            <Label
              htmlFor={`commission-ded-${supplier.id}`}
              className="text-xs font-semibold text-gold-text"
            >
              {isUpsky
                ? "UpSky Commission Deduction (PKR)"
                : "Jinnah Commission Deduction (PKR)"}
            </Label>
            <Input
              id={`commission-ded-${supplier.id}`}
              type="number"
              min={0}
              value={commissionDeductionPkr}
              onChange={(e) =>
                setCommissionDeductionPkr(
                  Math.max(0, Number.parseInt(e.target.value, 10) || 0)
                )
              }
              className="h-9 bg-card font-mono text-xs font-bold tabular-nums"
              required
            />
            <span className="text-[11px] text-muted-foreground">
              {isUpsky
                ? "Stripped from UpSky portal rate to isolate wholesale net cost."
                : "Stripped from Jinnah portal rate to isolate wholesale net cost."}
            </span>
          </div>
        )}

        {/* Opt-in Overwrite Custom Markups Checkbox */}
        <label
          htmlFor={`overwrite-custom-${supplier.id}`}
          className="flex cursor-pointer items-center gap-2 rounded-lg border border-border/80 bg-secondary/40 px-3 py-2 text-xs text-foreground"
        >
          <Checkbox
            id={`overwrite-custom-${supplier.id}`}
            checked={overwriteCustomMarkups}
            onCheckedChange={(checked) =>
              setOverwriteCustomMarkups(Boolean(checked))
            }
          />
          <span className="font-medium select-none">
            Overwrite custom package markups
          </span>
        </label>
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
  initialItems = [],
  initialStagedItems,
  initialStagedPagination,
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

  const fallbackAdaptedStaged = React.useMemo(
    () =>
      initialStagedItems ?? adaptLegacyItemsToStagedSummaries(initialItems),
    [initialStagedItems, initialItems]
  )
  const isStagedServerBacked = Boolean(initialStagedPagination)

  const [stagedItems, setStagedItems] =
    React.useState<StagedVendorSyncItemSummary[]>(fallbackAdaptedStaged)
  const [prevFallbackStaged, setPrevFallbackStaged] = React.useState(
    fallbackAdaptedStaged
  )
  if (prevFallbackStaged !== fallbackAdaptedStaged) {
    setPrevFallbackStaged(fallbackAdaptedStaged)
    setStagedItems(fallbackAdaptedStaged)
  }

  const [stagedMeta, setStagedMeta] = React.useState<StudioPaginationMeta>(
    () =>
      initialStagedPagination ?? {
        page: 1,
        pageSize: STAGED_QUEUE_PAGE_SIZE,
        totalCount: fallbackAdaptedStaged.length,
        totalPages: Math.max(
          1,
          Math.ceil(fallbackAdaptedStaged.length / STAGED_QUEUE_PAGE_SIZE)
        ),
      }
  )
  const [prevInitialStagedPagination, setPrevInitialStagedPagination] =
    React.useState(initialStagedPagination)
  if (prevInitialStagedPagination !== initialStagedPagination) {
    setPrevInitialStagedPagination(initialStagedPagination)
    if (initialStagedPagination) {
      setStagedMeta(initialStagedPagination)
    }
  }

  const [stagedSupplierFilter, setStagedSupplierFilter] =
    React.useState<string>("all")
  const [stagedKindFilter, setStagedKindFilter] =
    React.useState<StagedKindFilter>("all")
  const [stagedSearch, setStagedSearch] = React.useState("")
  const [selectedIds, setSelectedIds] = React.useState<string[]>([])
  const [isFetchingStaged, setIsFetchingStaged] = React.useState(false)
  const stagedReqIdRef = React.useRef(0)
  const stagedDebounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  )

  React.useEffect(() => {
    return () => {
      if (stagedDebounceRef.current) {
        clearTimeout(stagedDebounceRef.current)
      }
    }
  }, [])

  const runStagedQuery = React.useCallback(
    async (params: {
      page: number
      supplierId: string
      itemKind: StagedKindFilter
      search: string
    }) => {
      const reqId = ++stagedReqIdRef.current
      setIsFetchingStaged(true)
      try {
        const res = await queryStagedVendorSyncItemsAction({
          page: params.page,
          pageSize: stagedMeta.pageSize,
          supplierId: params.supplierId,
          itemKind: params.itemKind,
          search: params.search,
        })
        if (reqId !== stagedReqIdRef.current) return
        if (!res.success) {
          toast.add({
            title: "Failed to load staged items",
            description: res.error,
            type: "error",
          })
          return
        }
        setStagedItems(res.items)
        setStagedMeta({
          page: res.page,
          pageSize: res.pageSize,
          totalCount: res.totalCount,
          totalPages: res.totalPages,
        })
        setSelectedIds([])
      } catch (err: unknown) {
        if (reqId !== stagedReqIdRef.current) return
        toast.add({
          title: "Failed to load staged items",
          description:
            err instanceof Error
              ? err.message
              : "Network error loading staged items.",
          type: "error",
        })
      } finally {
        if (reqId === stagedReqIdRef.current) {
          setIsFetchingStaged(false)
        }
      }
    },
    [stagedMeta.pageSize]
  )

  const visibleStagedItems = React.useMemo(() => {
    if (isStagedServerBacked) {
      return stagedItems
    }
    const q = stagedSearch.trim().toLowerCase()
    return stagedItems.filter((item) => {
      if (
        stagedSupplierFilter !== "all" &&
        item.supplierId !== stagedSupplierFilter
      ) {
        return false
      }
      if (stagedKindFilter !== "all" && item.itemKind !== stagedKindFilter) {
        return false
      }
      if (!q) return true
      return (
        item.title.toLowerCase().includes(q) ||
        item.vendorExternalRef.toLowerCase().includes(q) ||
        (item.sectorSummary ?? "").toLowerCase().includes(q) ||
        (item.gatewayCode ?? "").toLowerCase().includes(q) ||
        (item.outboundFlightNumber ?? "").toLowerCase().includes(q) ||
        (item.upstreamSource ?? "").toLowerCase().includes(q) ||
        item.supplierName.toLowerCase().includes(q)
      )
    })
  }, [
    isStagedServerBacked,
    stagedItems,
    stagedSupplierFilter,
    stagedKindFilter,
    stagedSearch,
  ])

  const selectedSet = React.useMemo(() => new Set(selectedIds), [selectedIds])
  const allVisibleSelected =
    visibleStagedItems.length > 0 &&
    visibleStagedItems.every((item) => selectedSet.has(item.id))

  function toggleSelectAllVisible(checked: boolean) {
    if (checked) {
      setSelectedIds(visibleStagedItems.map((i) => i.id))
    } else {
      setSelectedIds([])
    }
  }

  function toggleSelectRow(id: string, checked: boolean) {
    setSelectedIds((prev) =>
      checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((x) => x !== id)
    )
  }

  function handleStagedSearchChange(nextVal: string) {
    setStagedSearch(nextVal)
    if (!isStagedServerBacked) return
    if (stagedDebounceRef.current) {
      clearTimeout(stagedDebounceRef.current)
    }
    stagedDebounceRef.current = setTimeout(() => {
      void runStagedQuery({
        page: 1,
        supplierId: stagedSupplierFilter,
        itemKind: stagedKindFilter,
        search: nextVal,
      })
    }, 280)
  }

  async function handlePublishStagedItems(itemsToPublish: StagedVendorSyncItemSummary[]) {
    if (itemsToPublish.length === 0) return
    const actionKey =
      itemsToPublish.length === 1
        ? `publish-${itemsToPublish[0]!.id}`
        : "publish-selected"
    setBusyId(actionKey)
    setNotice(null)

    try {
      const packageItems = itemsToPublish.filter(
        (item) => item.itemKind === "umrah_package"
      )
      const ticketItems = itemsToPublish.filter(
        (item) => item.itemKind === "group_ticket"
      )

      let publishedPackagesCount = 0
      let publishedTicketsCount = 0
      const errors: string[] = []

      for (const pkgItem of packageItems) {
        const res = await curateAndPublishStagedFlightGroupAction({
          syncItemIds: [pkgItem.id],
          isActive: true,
          isFeatured: false,
        })
        if (res.success) {
          publishedPackagesCount += 1
        } else {
          errors.push(`${pkgItem.title}: ${res.error}`)
        }
      }

      if (ticketItems.length > 0) {
        const ticketRes = await publishStagedGroupTicketsAction({
          syncItemIds: ticketItems.map((t) => t.id),
          isActive: true,
          isFeatured: false,
        })
        if (ticketRes.success) {
          publishedTicketsCount += ticketRes.publishedCount
        } else {
          errors.push(ticketRes.error)
        }
      }

      if (errors.length > 0 && publishedPackagesCount === 0 && publishedTicketsCount === 0) {
        const errMsg = errors[0] ?? "Failed to publish staged vendor items."
        setNotice({ type: "error", text: errMsg })
        toast.add({
          title: "Publish failed",
          description: errMsg,
          type: "error",
        })
        return
      }

      const publishedIds = new Set(itemsToPublish.map((i) => i.id))
      if (!isStagedServerBacked) {
        setStagedItems((prev) => prev.filter((item) => !publishedIds.has(item.id)))
      }
      setSelectedIds((prev) => prev.filter((id) => !publishedIds.has(id)))

      const parts: string[] = []
      if (publishedPackagesCount > 0) {
        parts.push(
          `${publishedPackagesCount.toLocaleString("en-PK")} Umrah package(s)`
        )
      }
      if (publishedTicketsCount > 0) {
        parts.push(
          `${publishedTicketsCount.toLocaleString("en-PK")} group ticket(s)`
        )
      }
      const okMsg =
        errors.length > 0
          ? `Published ${parts.join(" and ")}. ${errors.length} item(s) failed: ${errors[0]}`
          : `Published ${parts.join(" and ")} from the staged review queue.`

      setNotice({
        type: errors.length > 0 ? "info" : "success",
        text: okMsg,
      })
      toast.add({
        title: "Staged inventory published",
        description: okMsg,
        type: errors.length > 0 ? "info" : "success",
      })

      if (isStagedServerBacked) {
        await runStagedQuery({
          page: stagedMeta.page,
          supplierId: stagedSupplierFilter,
          itemKind: stagedKindFilter,
          search: stagedSearch,
        })
      }
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  async function handleDismissStagedItems(itemIds: string[]) {
    if (itemIds.length === 0) return
    const actionKey =
      itemIds.length === 1 ? `dismiss-${itemIds[0]!}` : "dismiss-selected"
    setBusyId(actionKey)
    setNotice(null)

    try {
      const res = await dismissVendorSyncItemsAction({
        syncItemIds: itemIds,
      })
      if (!res.success) {
        const errMsg = res.error || "Failed to dismiss staged items."
        setNotice({ type: "error", text: errMsg })
        toast.add({
          title: "Dismiss failed",
          description: errMsg,
          type: "error",
        })
        return
      }

      const dismissedSet = new Set(itemIds)
      if (!isStagedServerBacked) {
        setStagedItems((prev) => prev.filter((item) => !dismissedSet.has(item.id)))
      }
      setSelectedIds((prev) => prev.filter((id) => !dismissedSet.has(id)))

      const okMsg = `Dismissed ${res.dismissedCount.toLocaleString("en-PK")} staged vendor item(s).`
      setNotice({ type: "info", text: okMsg })
      toast.add({
        title: "Staged items dismissed",
        description: okMsg,
        type: "info",
      })

      if (isStagedServerBacked) {
        await runStagedQuery({
          page: stagedMeta.page,
          supplierId: stagedSupplierFilter,
          itemKind: stagedKindFilter,
          search: stagedSearch,
        })
      }
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  async function handleSaveMarkup(
    supplier: SupplierStudioSummary,
    draft: SupplierDraftState
  ) {
    setBusyId(`save-${supplier.id}`)
    setNotice(null)
    try {
      const supportsCommissionDeduction =
        supplier.vendorAdapter === "upsky_mcp" ||
        supplier.slug.toLowerCase() === "upsky" ||
        supplier.vendorAdapter === "jinnah_mcp"

      const res = await updateSupplierMarkupAndRecalculateAction({
        supplierId: supplier.id,
        umrahMarkupMode: draft.umrahMarkupMode,
        umrahMarkupValue: draft.umrahMarkupValue,
        ticketMarkupMode: draft.ticketMarkupMode,
        ticketMarkupValue: draft.ticketMarkupValue,
        overwriteCustomMarkups: draft.overwriteCustomMarkups,
        ...(supportsCommissionDeduction
          ? { commissionDeductionPkr: draft.commissionDeductionPkr }
          : {}),
      })

      if (!res.success) {
        const errMsg =
          res.error || `Failed to recalculate ${supplier.name} prices.`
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

      const skippedPkg = res.skippedCustomPackagesCount ?? 0
      const skippedTkt = res.skippedCustomTicketsCount ?? 0
      const totalSkipped = skippedPkg + skippedTkt
      const skippedNote =
        totalSkipped > 0
          ? ` (${skippedPkg.toLocaleString("en-PK")} custom-markup package(s) and ${skippedTkt.toLocaleString("en-PK")} custom-markup ticket(s) skipped).`
          : "."

      const okMsg = `Saved markup rules for ${supplier.name} and recalculated ${res.updatedPackagesCount.toLocaleString("en-PK")} Umrah package(s) and ${res.updatedTicketsCount.toLocaleString("en-PK")} group ticket block(s)${skippedNote}`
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
        const errMsg =
          res.error || "Failed to import vendor sync JSON payload."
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
      if (isStagedServerBacked) {
        await runStagedQuery({
          page: 1,
          supplierId: stagedSupplierFilter,
          itemKind: stagedKindFilter,
          search: stagedSearch,
        })
      }
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  if (!isSuperAdmin) {
    return (
      <Empty className="border border-border bg-card p-12 shadow-2xs">
        <EmptyHeader>
          <EmptyMedia
            variant="icon"
            className="size-12 rounded-xl bg-status-warning-bg text-status-warning"
          >
            <ShieldAlert className="size-6" aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle className="text-base font-bold text-foreground">
            Super Administrator Access Required
          </EmptyTitle>
          <EmptyDescription className="text-xs">
            Supplier markup controls, wholesale net costs, and MCP feed
            ingestion are restricted to Super Administrators.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const totalStagedCount = isStagedServerBacked
    ? stagedMeta.totalCount
    : visibleStagedItems.length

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
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => setNotice(null)}
              className="cursor-pointer text-xs font-semibold underline"
            >
              Dismiss
            </Button>
          </AlertAction>
        </Alert>
      )}

      {/* Supplier Cards Grid (4 equal columns on xl desktop) */}
      {suppliers.length === 0 ? (
        <Empty className="border border-dashed border-border bg-card p-10">
          <EmptyHeader>
            <EmptyMedia
              variant="icon"
              className="size-11 rounded-xl bg-accent/50 text-gold-text"
            >
              <Server className="size-6" aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle className="text-sm font-bold text-foreground">
              No active B2B suppliers loaded
            </EmptyTitle>
            <EmptyDescription className="text-xs">
              Run <code className="font-mono">npm run vendor:sync</code> or
              import a JSON payload below to register SAER.PK, UpSky, TFC Tours,
              or Jinnah Travels.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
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

      {/* Staged Review Queue (E-058) */}
      <section
        aria-label="Staged Review Queue"
        className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-2xs"
      >
        <div className="flex flex-col gap-3 border-b border-border/80 pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <Inbox className="size-4 text-gold-text" aria-hidden="true" />
              <h2 className="font-sans text-sm font-bold text-foreground sm:text-base">
                Staged Review Queue
              </h2>
              <Badge
                variant="outline"
                className={cn(
                  "gap-1 font-sans text-[11px] font-bold",
                  totalStagedCount > 0
                    ? "border-status-warning-border bg-status-warning-bg text-status-warning"
                    : "border-border bg-secondary text-muted-foreground"
                )}
              >
                <span className="font-mono tabular-nums">
                  {totalStagedCount.toLocaleString("en-PK")}
                </span>
                <span>staged</span>
              </Badge>
              {isFetchingStaged && (
                <Loader2
                  className="size-3.5 animate-spin text-primary motion-reduce:animate-none"
                  aria-hidden="true"
                />
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Review staged vendor items before publishing live or dismissing
              from future sync queues. Resold TFC inventory via UpSky is badged
              explicitly below.
            </p>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                disabled={Boolean(busyId) || isFetchingStaged}
                onClick={() =>
                  void handlePublishStagedItems(
                    visibleStagedItems.filter((item) =>
                      selectedSet.has(item.id)
                    )
                  )
                }
                className="h-8 cursor-pointer gap-1.5 bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                {busyId === "publish-selected" ? (
                  <Loader2
                    className="size-3.5 animate-spin text-gold motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  <Upload className="size-3.5 text-gold" aria-hidden="true" />
                )}
                <span>
                  Publish Selected (
                  <span className="font-mono tabular-nums">
                    {selectedIds.length}
                  </span>
                  )
                </span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={Boolean(busyId) || isFetchingStaged}
                onClick={() => void handleDismissStagedItems(selectedIds)}
                className="h-8 cursor-pointer gap-1.5 border-status-danger-border text-xs font-semibold text-status-danger hover:bg-status-danger-bg"
              >
                {busyId === "dismiss-selected" ? (
                  <Loader2
                    className="size-3.5 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  <Trash2 className="size-3.5" aria-hidden="true" />
                )}
                <span>
                  Dismiss Selected (
                  <span className="font-mono tabular-nums">
                    {selectedIds.length}
                  </span>
                  )
                </span>
              </Button>
            </div>
          )}
        </div>

        {/* Staged Queue Filters */}
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <InputGroup className="h-9 w-full bg-background sm:w-72">
              <InputGroupAddon align="inline-start">
                <Search aria-hidden="true" />
              </InputGroupAddon>
              <InputGroupInput
                id="staged-queue-search"
                aria-label="Search staged vendor items"
                placeholder="Search title, flight #, sector, ref…"
                value={stagedSearch}
                onChange={(e) => handleStagedSearchChange(e.target.value)}
                className="text-xs"
              />
              {stagedSearch && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-xs"
                    aria-label="Clear staged search"
                    onClick={() => handleStagedSearchChange("")}
                  >
                    <X aria-hidden="true" />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </InputGroup>

            <div
              role="group"
              aria-label="Filter staged items by kind"
              className="inline-flex h-9 items-center gap-0.5 rounded-lg border border-border bg-secondary/70 p-1"
            >
              {STAGED_KIND_PILLS.map((pill) => {
                const active = stagedKindFilter === pill.value
                return (
                  <Button
                    key={pill.value}
                    type="button"
                    size="xs"
                    variant={active ? "default" : "ghost"}
                    aria-pressed={active}
                    disabled={isFetchingStaged}
                    onClick={() => {
                      setStagedKindFilter(pill.value)
                      if (isStagedServerBacked) {
                        void runStagedQuery({
                          page: 1,
                          supplierId: stagedSupplierFilter,
                          itemKind: pill.value,
                          search: stagedSearch,
                        })
                      }
                    }}
                    className={cn(
                      "h-7 cursor-pointer px-2.5 text-xs font-semibold",
                      active
                        ? "bg-primary text-primary-foreground shadow-2xs"
                        : "text-foreground hover:bg-background/80"
                    )}
                  >
                    {pill.label}
                  </Button>
                )
              })}
            </div>

            {suppliers.length > 0 && (
              <NativeSelect
                aria-label="Filter staged items by supplier"
                value={stagedSupplierFilter}
                onChange={(e) => {
                  const nextSup = e.target.value
                  setStagedSupplierFilter(nextSup)
                  if (isStagedServerBacked) {
                    void runStagedQuery({
                      page: 1,
                      supplierId: nextSup,
                      itemKind: stagedKindFilter,
                      search: stagedSearch,
                    })
                  }
                }}
                className="w-48 [&_select]:h-9 [&_select]:cursor-pointer [&_select]:bg-background [&_select]:text-xs [&_select]:font-medium"
              >
                <NativeSelectOption value="all">
                  All Suppliers
                </NativeSelectOption>
                {suppliers.map((sup) => (
                  <NativeSelectOption key={sup.id} value={sup.id}>
                    {sup.name} ({sup.codePrefix})
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
          </div>
        </div>

        {visibleStagedItems.length === 0 ? (
          <Empty className="border border-dashed border-border bg-background p-8">
            <EmptyHeader>
              <EmptyMedia
                variant="icon"
                className="size-10 rounded-lg bg-secondary text-muted-foreground"
              >
                <Inbox className="size-5" aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle className="text-sm font-semibold text-foreground">
                No staged vendor items waiting for review
              </EmptyTitle>
              <EmptyDescription className="text-xs">
                When a sync is ingested in staged mode (or held for curation),
                pending Umrah packages and group tickets appear here.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="flex flex-col gap-3">
            <div
              tabIndex={0}
              className="overflow-x-auto rounded-lg border border-border bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Table className="min-w-[920px] text-xs">
                <TableHeader>
                  <TableRow className="bg-secondary/50 text-[11px] font-semibold text-muted-foreground hover:bg-secondary/50">
                    <TableHead className="w-10 px-3 py-2.5">
                      <Checkbox
                        aria-label="Select all staged items on page"
                        checked={allVisibleSelected}
                        onCheckedChange={(checked) =>
                          toggleSelectAllVisible(Boolean(checked))
                        }
                      />
                    </TableHead>
                    <TableHead className="px-3 py-2.5">
                      Vendor &amp; Item
                    </TableHead>
                    <TableHead className="px-3 py-2.5">
                      Route &amp; Dates
                    </TableHead>
                    <TableHead className="px-3 py-2.5 text-right">
                      Seats / Options
                    </TableHead>
                    <TableHead className="px-3 py-2.5 text-right">
                      Lead Net PKR
                    </TableHead>
                    <TableHead className="px-3 py-2.5">Synced</TableHead>
                    <TableHead className="px-3 py-2.5 text-right">
                      Review Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleStagedItems.map((item) => {
                    const checked = selectedSet.has(item.id)
                    const upstreamLabel = formatUpstreamSourceBadge(
                      item.upstreamSource,
                      item.vendorAdapter
                    )
                    const isRowPublishing = busyId === `publish-${item.id}`
                    const isRowDismissing = busyId === `dismiss-${item.id}`
                    return (
                      <TableRow key={item.id}>
                        <TableCell className="px-3 py-2.5 align-top">
                          <Checkbox
                            aria-label={`Select ${item.title}`}
                            checked={checked}
                            onCheckedChange={(c) =>
                              toggleSelectRow(item.id, Boolean(c))
                            }
                          />
                        </TableCell>
                        <TableCell className="px-3 py-2.5 align-top">
                          <div className="flex flex-col gap-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge className="bg-primary font-mono text-[10px] font-bold text-primary-foreground">
                                {item.supplierCodePrefix}
                              </Badge>
                              <Badge
                                variant="outline"
                                className="border-border bg-secondary/50 text-[10px] font-semibold text-foreground"
                              >
                                {item.itemKind === "umrah_package"
                                  ? "Umrah Package"
                                  : "Group Ticket"}
                              </Badge>
                              {upstreamLabel && (
                                <Badge
                                  variant="outline"
                                  className="border-status-warning-border bg-status-warning-bg text-[10px] font-semibold text-status-warning"
                                >
                                  {upstreamLabel}
                                </Badge>
                              )}
                            </div>
                            <span className="font-semibold text-foreground">
                              {item.title}
                            </span>
                            {(item.makkahHotelName || item.madinahHotelName) && (
                              <span className="text-[11px] text-muted-foreground">
                                {[item.makkahHotelName, item.madinahHotelName]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            )}
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {item.vendorExternalRef}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="px-3 py-2.5 align-top">
                          <div className="flex flex-col gap-0.5">
                            <span className="font-mono font-semibold text-primary">
                              {item.gatewayCode ||
                                (item.packageMode === "land_only"
                                  ? "LAND"
                                  : "PK")}{" "}
                              {item.sectorSummary
                                ? `· ${item.sectorSummary}`
                                : ""}
                            </span>
                            {item.outboundFlightNumber && (
                              <span className="font-mono text-[11px] text-foreground tabular-nums">
                                {item.outboundFlightNumber}
                                {item.returnFlightNumber
                                  ? ` / ${item.returnFlightNumber}`
                                  : ""}
                              </span>
                            )}
                            {item.departureDate && (
                              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                                {item.departureDate}
                                {item.returnDate ? ` → ${item.returnDate}` : ""}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="px-3 py-2.5 text-right align-top">
                          <div className="flex flex-col items-end gap-0.5">
                            <span className="font-mono font-semibold text-foreground tabular-nums">
                              {item.seatsAvailable !== null
                                ? `${item.seatsAvailable} seats`
                                : "TBA"}
                            </span>
                            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                              {item.itemKind === "umrah_package"
                                ? `${item.optionCount.toLocaleString("en-PK")} ${item.optionCount === 1 ? "option" : "options"}`
                                : "1 block"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="px-3 py-2.5 text-right align-top">
                          {item.leadNetPkr !== null && item.leadNetPkr > 0 ? (
                            <span className="font-mono font-bold text-primary tabular-nums">
                              PKR {item.leadNetPkr.toLocaleString("en-PK")}
                            </span>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">
                              On Request
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="px-3 py-2.5 align-top font-mono text-[11px] text-muted-foreground tabular-nums">
                          {formatPktTimestamp(item.lastSyncedAt)}
                        </TableCell>
                        <TableCell className="px-3 py-2.5 text-right align-top">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              size="xs"
                              disabled={Boolean(busyId) || isFetchingStaged}
                              onClick={() =>
                                void handlePublishStagedItems([item])
                              }
                              className="cursor-pointer gap-1 bg-primary text-[11px] font-semibold text-primary-foreground hover:bg-primary/90"
                            >
                              {isRowPublishing ? (
                                <Loader2
                                  className="size-3 animate-spin text-gold motion-reduce:animate-none"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Upload
                                  className="size-3 text-gold"
                                  aria-hidden="true"
                                />
                              )}
                              <span>Publish</span>
                            </Button>
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              disabled={Boolean(busyId) || isFetchingStaged}
                              onClick={() =>
                                void handleDismissStagedItems([item.id])
                              }
                              className="cursor-pointer text-[11px] font-semibold text-status-danger hover:bg-status-danger-bg"
                            >
                              {isRowDismissing ? (
                                <Loader2
                                  className="size-3 animate-spin motion-reduce:animate-none"
                                  aria-hidden="true"
                                />
                              ) : (
                                "Dismiss"
                              )}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>

            {isStagedServerBacked && stagedMeta.totalCount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  Page{" "}
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    {stagedMeta.page}
                  </span>{" "}
                  of{" "}
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    {stagedMeta.totalPages}
                  </span>{" "}
                  · Showing{" "}
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    {(
                      (stagedMeta.page - 1) * stagedMeta.pageSize +
                      1
                    ).toLocaleString("en-PK")}
                  </span>{" "}
                  to{" "}
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    {Math.min(
                      stagedMeta.page * stagedMeta.pageSize,
                      stagedMeta.totalCount
                    ).toLocaleString("en-PK")}
                  </span>{" "}
                  of{" "}
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    {stagedMeta.totalCount.toLocaleString("en-PK")}
                  </span>{" "}
                  staged items
                </span>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    disabled={stagedMeta.page <= 1 || isFetchingStaged}
                    onClick={() =>
                      void runStagedQuery({
                        page: Math.max(1, stagedMeta.page - 1),
                        supplierId: stagedSupplierFilter,
                        itemKind: stagedKindFilter,
                        search: stagedSearch,
                      })
                    }
                    className="cursor-pointer gap-1 text-xs"
                  >
                    <ChevronLeft className="size-3.5" aria-hidden="true" />
                    <span>Prev</span>
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    disabled={
                      stagedMeta.page >= stagedMeta.totalPages ||
                      isFetchingStaged
                    }
                    onClick={() =>
                      void runStagedQuery({
                        page: Math.min(
                          stagedMeta.totalPages,
                          stagedMeta.page + 1
                        ),
                        supplierId: stagedSupplierFilter,
                        itemKind: stagedKindFilter,
                        search: stagedSearch,
                      })
                    }
                    className="cursor-pointer gap-1 text-xs"
                  >
                    <span>Next</span>
                    <ChevronRight className="size-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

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
                auto-publish live (or land in the Staged Review Queue when{" "}
                <code className="font-mono text-foreground">
                  autoUpdatePublishedOnSync
                </code>{" "}
                is paused) with 0-priced tiers staying &ldquo;On Request&rdquo;.
              </li>
              <li>
                3. Editing any supplier&apos;s markup above and clicking{" "}
                <strong className="font-semibold text-foreground">
                  Save &amp; Recalculate All Live Prices
                </strong>{" "}
                updates every linked package, hotel matrix tier, and ticket
                block immediately while preserving custom-markup items unless
                overwrite is explicitly checked.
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
