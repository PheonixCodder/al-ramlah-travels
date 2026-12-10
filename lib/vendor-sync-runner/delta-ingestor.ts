import crypto from "node:crypto"
import {
  toPayloadVendorKey,
  type AlRamlahVendorSyncCalculatorCatalogV2,
  type AlRamlahVendorSyncPackageV2,
  type AlRamlahVendorSyncPayloadV2,
  type AlRamlahVendorSyncTicketV2,
  type ConsecutiveDropConfirmation,
  type RunnerVendorKey,
  type VendorDeltaIngestionResult,
  type VendorItemHashes,
  type VendorItemHashesInput,
} from "./types"

const MAX_PACKAGES_PER_CHUNK = 20
const MAX_TICKETS_PER_CHUNK = 250
export const MAX_PACKAGE_CHUNK_BYTES = 2_000_000
const MIN_CHUNK_DELAY_MS = 2_500
const DEFAULT_CHUNK_DELAY_MS = 2_600

export class DeltaIngestionError extends Error {
  public readonly needsRevalidation: boolean
  public readonly postsSent: number
  public readonly committedHashes: VendorItemHashes

  constructor(
    message: string,
    details: {
      needsRevalidation: boolean
      postsSent: number
      committedHashes: VendorItemHashes
    }
  ) {
    super(message)
    this.name = "DeltaIngestionError"
    this.needsRevalidation = details.needsRevalidation
    this.postsSent = details.postsSent
    this.committedHashes = details.committedHashes
  }
}

export function fitPackageToChunkBudget(
  pkg: AlRamlahVendorSyncPackageV2,
  maxBytes: number = MAX_PACKAGE_CHUNK_BYTES
): AlRamlahVendorSyncPackageV2 {
  const fullBytes = Buffer.byteLength(JSON.stringify(pkg), "utf8") + 4
  if (fullBytes <= maxBytes || !pkg.hotelOptions || pkg.hotelOptions.length <= 1) {
    return pkg
  }

  let lo = 1
  let hi = pkg.hotelOptions.length - 1
  let best = 1
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2)
    const candidate: AlRamlahVendorSyncPackageV2 = {
      ...pkg,
      hotelOptions: pkg.hotelOptions.slice(0, mid),
    }
    const bytes = Buffer.byteLength(JSON.stringify(candidate), "utf8") + 4
    if (bytes <= maxBytes) {
      best = mid
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }

  return {
    ...pkg,
    hotelOptions: pkg.hotelOptions.slice(0, best),
  }
}

export function canonicalJsonStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJsonStringify(item)).join(",")}]`
  }
  const keys = Object.keys(value as Record<string, unknown>)
    .filter((k) => (value as Record<string, unknown>)[k] !== undefined)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  const parts = keys.map(
    (k) =>
      `${JSON.stringify(k)}:${canonicalJsonStringify((value as Record<string, unknown>)[k])}`
  )
  return `{${parts.join(",")}}`
}

export function hashCanonicalItem(item: unknown): string {
  const digest = crypto
    .createHash("sha256")
    .update(canonicalJsonStringify(item))
    .digest("hex")
  return `sha256:${digest}`
}

export interface ComputeVendorDeltaInput {
  vendor: RunnerVendorKey
  packages: readonly AlRamlahVendorSyncPackageV2[]
  tickets: readonly AlRamlahVendorSyncTicketV2[]
  calculatorCatalog?: AlRamlahVendorSyncCalculatorCatalogV2
  prevHashes: VendorItemHashesInput
  summaryScanHealthy: boolean
  packageScanHealthy?: boolean
  ticketScanHealthy?: boolean
  packageScopeComplete?: boolean
  ticketScopeComplete?: boolean
  reconcileWithFlight?: boolean
  reconcileLandOnly?: boolean
  reconcileTickets?: boolean
  forceReconcile?: boolean
  prevActivePackageCount?: number
  prevActiveTicketCount?: number
  prevConsecutiveDropConfirmations?: Readonly<
    Record<string, ConsecutiveDropConfirmation>
  >
  activePackageRefs?: readonly string[]
  activeTicketRefs?: readonly string[]
}

export interface ComputedVendorDelta {
  changedPackages: AlRamlahVendorSyncPackageV2[]
  changedTickets: AlRamlahVendorSyncTicketV2[]
  changedHotels: NonNullable<AlRamlahVendorSyncCalculatorCatalogV2["hotels"]>
  changedVisas: NonNullable<AlRamlahVendorSyncCalculatorCatalogV2["visas"]>
  changedTransports: NonNullable<
    AlRamlahVendorSyncCalculatorCatalogV2["transports"]
  >
  packageHashesByRef: Record<string, string>
  ticketHashesByRef: Record<string, string>
  hotelHashesByRef: Record<string, string>
  visaHashesByRef: Record<string, string>
  transportHashesByRef: Record<string, string>
  catalogHashesByRef: Record<string, string>
  removedPackageRefs: string[]
  removedTicketRefs: string[]
  dropBreakerTripped: string[]
  warnings: string[]
  nextConsecutiveDropConfirmations: Record<string, ConsecutiveDropConfirmation>
  reconciliation:
    | {
        activePackageRefs?: string[]
        activeTicketRefs?: string[]
        scopeComplete?: boolean
        reconcileWithFlight?: boolean
        reconcileLandOnly?: boolean
        reconcileTickets?: boolean
      }
    | undefined
  hasAnyChange: boolean
}

function evaluateDropBreaker(params: {
  category: "packages" | "tickets"
  prevCount: number
  currCount: number
  forceReconcile: boolean
  prevConfirmations: Readonly<Record<string, ConsecutiveDropConfirmation>>
}): {
  tripped: boolean
  nextEntry?: ConsecutiveDropConfirmation
  warningMessage?: string
} {
  if (params.prevCount < 10 || params.currCount >= params.prevCount * 0.5) {
    return { tripped: false }
  }
  if (params.forceReconcile) {
    return { tripped: false }
  }
  const signature = `${params.prevCount}->${params.currCount}`
  const prevEntry = params.prevConfirmations[params.category]
  const nextCount =
    prevEntry && prevEntry.signature === signature ? prevEntry.count + 1 : 1
  if (nextCount >= 2) {
    return {
      tripped: false,
      nextEntry: { signature, count: nextCount },
    }
  }
  return {
    tripped: true,
    nextEntry: { signature, count: nextCount },
    warningMessage: `${params.category} >50% drop-ratio breaker tripped (${signature}, confirmation ${nextCount}/2); reconciliation suppressed (pass --force-reconcile to override).`,
  }
}

export function computeVendorDelta(
  input: ComputeVendorDeltaInput
): ComputedVendorDelta {
  const prevPackages = input.prevHashes.packages ?? {}
  const prevTickets = input.prevHashes.tickets ?? {}
  const prevHotels = input.prevHashes.hotels ?? {}
  const prevVisas = input.prevHashes.visas ?? {}
  const prevTransports = input.prevHashes.transports ?? {}
  const prevConfirmations = input.prevConsecutiveDropConfirmations ?? {}

  const changedPackages: AlRamlahVendorSyncPackageV2[] = []
  const packageHashesByRef: Record<string, string> = {}
  for (const pkg of input.packages) {
    const h = hashCanonicalItem(pkg)
    packageHashesByRef[pkg.vendorExternalRef] = h
    if (prevPackages[pkg.vendorExternalRef] !== h) {
      changedPackages.push(pkg)
    }
  }

  const changedTickets: AlRamlahVendorSyncTicketV2[] = []
  const ticketHashesByRef: Record<string, string> = {}
  for (const tkt of input.tickets) {
    const h = hashCanonicalItem(tkt)
    ticketHashesByRef[tkt.vendorExternalRef] = h
    if (prevTickets[tkt.vendorExternalRef] !== h) {
      changedTickets.push(tkt)
    }
  }

  const changedHotels: NonNullable<
    AlRamlahVendorSyncCalculatorCatalogV2["hotels"]
  > = []
  const changedVisas: NonNullable<
    AlRamlahVendorSyncCalculatorCatalogV2["visas"]
  > = []
  const changedTransports: NonNullable<
    AlRamlahVendorSyncCalculatorCatalogV2["transports"]
  > = []
  const hotelHashesByRef: Record<string, string> = {}
  const visaHashesByRef: Record<string, string> = {}
  const transportHashesByRef: Record<string, string> = {}
  const catalogHashesByRef: Record<string, string> = {}

  for (const hotel of input.calculatorCatalog?.hotels ?? []) {
    const h = hashCanonicalItem(hotel)
    hotelHashesByRef[hotel.vendorHotelRef] = h
    catalogHashesByRef[hotel.vendorHotelRef] = h
    if (prevHotels[hotel.vendorHotelRef] !== h) {
      changedHotels.push(hotel)
    }
  }
  for (const visa of input.calculatorCatalog?.visas ?? []) {
    const h = hashCanonicalItem(visa)
    visaHashesByRef[visa.vendorVisaRef] = h
    catalogHashesByRef[`visa:${visa.vendorVisaRef}`] = h
    if (prevVisas[visa.vendorVisaRef] !== h) {
      changedVisas.push(visa)
    }
  }
  for (const transport of input.calculatorCatalog?.transports ?? []) {
    const h = hashCanonicalItem(transport)
    transportHashesByRef[transport.vendorTransportRef] = h
    catalogHashesByRef[`transport:${transport.vendorTransportRef}`] = h
    if (prevTransports[transport.vendorTransportRef] !== h) {
      changedTransports.push(transport)
    }
  }

  const activePkgList = (input.activePackageRefs ?? []).filter(Boolean)
  const activeTktList = (input.activeTicketRefs ?? []).filter(Boolean)
  const pkgScanHealthy = input.packageScanHealthy ?? input.summaryScanHealthy
  const tktScanHealthy = input.ticketScanHealthy ?? input.summaryScanHealthy
  const pkgScopeComplete = input.packageScopeComplete === true
  const tktScopeComplete = input.ticketScopeComplete === true
  const forceReconcile = input.forceReconcile === true

  const dropBreakerTripped: string[] = []
  const warnings: string[] = []
  const nextConsecutiveDropConfirmations: Record<
    string,
    ConsecutiveDropConfirmation
  > = { ...prevConfirmations }

  const wantsPackageRecon =
    pkgScanHealthy &&
    (activePkgList.length > 0 || pkgScopeComplete) &&
    (input.reconcileWithFlight !== false || input.reconcileLandOnly !== false)

  let pkgBreakerTripped = false
  if (wantsPackageRecon) {
    const prevPkgCount =
      input.prevActivePackageCount ?? Object.keys(prevPackages).length
    const pkgDrop = evaluateDropBreaker({
      category: "packages",
      prevCount: prevPkgCount,
      currCount: activePkgList.length,
      forceReconcile,
      prevConfirmations,
    })
    pkgBreakerTripped = pkgDrop.tripped
    if (pkgDrop.nextEntry) {
      nextConsecutiveDropConfirmations.packages = pkgDrop.nextEntry
    } else {
      delete nextConsecutiveDropConfirmations.packages
    }
    if (pkgDrop.tripped) {
      dropBreakerTripped.push("packages")
      if (pkgDrop.warningMessage) warnings.push(pkgDrop.warningMessage)
    }
  }

  const wantsTicketRecon =
    tktScanHealthy &&
    (activeTktList.length > 0 || tktScopeComplete) &&
    input.reconcileTickets !== false

  let tktBreakerTripped = false
  if (wantsTicketRecon) {
    const prevTktCount =
      input.prevActiveTicketCount ?? Object.keys(prevTickets).length
    const tktDrop = evaluateDropBreaker({
      category: "tickets",
      prevCount: prevTktCount,
      currCount: activeTktList.length,
      forceReconcile,
      prevConfirmations,
    })
    tktBreakerTripped = tktDrop.tripped
    if (tktDrop.nextEntry) {
      nextConsecutiveDropConfirmations.tickets = tktDrop.nextEntry
    } else {
      delete nextConsecutiveDropConfirmations.tickets
    }
    if (tktDrop.tripped) {
      dropBreakerTripped.push("tickets")
      if (tktDrop.warningMessage) warnings.push(tktDrop.warningMessage)
    }
  }

  const canReconcilePackages = wantsPackageRecon && !pkgBreakerTripped
  const canReconcileTickets = wantsTicketRecon && !tktBreakerTripped

  const activePkgSet = new Set(activePkgList)
  const activeTktSet = new Set(activeTktList)

  const removedPackageRefs = canReconcilePackages
    ? Object.keys(prevPackages).filter((ref) => !activePkgSet.has(ref))
    : []
  const removedTicketRefs = canReconcileTickets
    ? Object.keys(prevTickets).filter((ref) => !activeTktSet.has(ref))
    : []

  const reconciliation =
    canReconcilePackages || canReconcileTickets
      ? {
          ...(canReconcilePackages ? { activePackageRefs: activePkgList } : {}),
          ...(canReconcileTickets ? { activeTicketRefs: activeTktList } : {}),
          ...((canReconcilePackages && pkgScopeComplete) ||
          (canReconcileTickets && tktScopeComplete)
            ? { scopeComplete: true }
            : {}),
          ...(input.reconcileWithFlight !== undefined
            ? { reconcileWithFlight: input.reconcileWithFlight }
            : {}),
          ...(input.reconcileLandOnly !== undefined
            ? { reconcileLandOnly: input.reconcileLandOnly }
            : {}),
          ...(input.reconcileTickets !== undefined
            ? { reconcileTickets: input.reconcileTickets }
            : {}),
        }
      : undefined

  const hasAnyChange =
    changedPackages.length > 0 ||
    changedTickets.length > 0 ||
    changedHotels.length > 0 ||
    changedVisas.length > 0 ||
    changedTransports.length > 0 ||
    removedPackageRefs.length > 0 ||
    removedTicketRefs.length > 0 ||
    (forceReconcile && Boolean(reconciliation))

  return {
    changedPackages,
    changedTickets,
    changedHotels,
    changedVisas,
    changedTransports,
    packageHashesByRef,
    ticketHashesByRef,
    hotelHashesByRef,
    visaHashesByRef,
    transportHashesByRef,
    catalogHashesByRef,
    removedPackageRefs,
    removedTicketRefs,
    dropBreakerTripped,
    warnings,
    nextConsecutiveDropConfirmations,
    reconciliation,
    hasAnyChange,
  }
}

export function buildSyncPayloadChunks(params: {
  vendor: RunnerVendorKey
  exportedAtIso: string
  portalMeta?: AlRamlahVendorSyncPayloadV2["portalMeta"]
  delta: ComputedVendorDelta
  includeReconciliation: boolean
  forceRevalidate?: boolean
}): AlRamlahVendorSyncPayloadV2[] {
  const payloadVendor = toPayloadVendorKey(params.vendor)
  const baseEnvelope = {
    schemaVersion: "al-ramlah-vendor-sync/v2" as const,
    vendor: payloadVendor,
    exportedAtIso: params.exportedAtIso,
    ...(params.portalMeta ? { portalMeta: params.portalMeta } : {}),
  }

  const chunks: AlRamlahVendorSyncPayloadV2[] = []

  // Package chunks (<= 20 packages and <= 2.0 MB per chunk)
  let currentPkgs: AlRamlahVendorSyncPackageV2[] = []
  let currentBytes = 512
  for (const rawPkg of params.delta.changedPackages) {
    const pkg = fitPackageToChunkBudget(rawPkg, MAX_PACKAGE_CHUNK_BYTES)
    const pkgBytes = Buffer.byteLength(JSON.stringify(pkg), "utf8") + 4
    if (
      currentPkgs.length > 0 &&
      (currentPkgs.length >= MAX_PACKAGES_PER_CHUNK ||
        currentBytes + pkgBytes > MAX_PACKAGE_CHUNK_BYTES)
    ) {
      chunks.push({
        ...baseEnvelope,
        packages: currentPkgs,
        tickets: [],
      })
      currentPkgs = [pkg]
      currentBytes = 512 + pkgBytes
    } else {
      currentPkgs.push(pkg)
      currentBytes += pkgBytes
    }
  }
  if (currentPkgs.length > 0) {
    chunks.push({
      ...baseEnvelope,
      packages: currentPkgs,
      tickets: [],
    })
  }

  // Ticket chunks (<= 250 tickets per chunk)
  for (
    let i = 0;
    i < params.delta.changedTickets.length;
    i += MAX_TICKETS_PER_CHUNK
  ) {
    chunks.push({
      ...baseEnvelope,
      packages: [],
      tickets: params.delta.changedTickets.slice(i, i + MAX_TICKETS_PER_CHUNK),
    })
  }

  const hasChangedCatalog =
    params.delta.changedHotels.length > 0 ||
    params.delta.changedVisas.length > 0 ||
    params.delta.changedTransports.length > 0

  if (
    chunks.length === 0 &&
    (hasChangedCatalog ||
      (params.includeReconciliation && params.delta.reconciliation) ||
      params.forceRevalidate)
  ) {
    chunks.push({
      ...baseEnvelope,
      packages: [],
      tickets: [],
    })
  }

  if (chunks.length === 0) {
    return []
  }

  if (hasChangedCatalog) {
    chunks[0] = {
      ...chunks[0]!,
      calculatorCatalog: {
        ...(params.delta.changedHotels.length > 0
          ? { hotels: params.delta.changedHotels }
          : {}),
        ...(params.delta.changedVisas.length > 0
          ? { visas: params.delta.changedVisas }
          : {}),
        ...(params.delta.changedTransports.length > 0
          ? { transports: params.delta.changedTransports }
          : {}),
      },
    }
  }

  if (params.includeReconciliation && params.delta.reconciliation) {
    const lastIdx = chunks.length - 1
    chunks[lastIdx] = {
      ...chunks[lastIdx]!,
      reconciliation: params.delta.reconciliation,
    }
  }

  return chunks
}

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

export interface IngestVendorDeltaOptions {
  vendor: RunnerVendorKey
  exportedAtIso: string
  portalMeta?: AlRamlahVendorSyncPayloadV2["portalMeta"]
  packages: readonly AlRamlahVendorSyncPackageV2[]
  tickets: readonly AlRamlahVendorSyncTicketV2[]
  calculatorCatalog?: AlRamlahVendorSyncCalculatorCatalogV2
  prevHashes: VendorItemHashesInput
  summaryScanHealthy: boolean
  packageScanHealthy?: boolean
  ticketScanHealthy?: boolean
  packageScopeComplete?: boolean
  ticketScopeComplete?: boolean
  reconcileWithFlight?: boolean
  reconcileLandOnly?: boolean
  reconcileTickets?: boolean
  forceReconcile?: boolean
  forceRevalidate?: boolean
  prevActivePackageCount?: number
  prevActiveTicketCount?: number
  prevConsecutiveDropConfirmations?: Readonly<
    Record<string, ConsecutiveDropConfirmation>
  >
  deadlineAtMs?: number
  nowFn?: () => number
  activePackageRefs?: readonly string[]
  activeTicketRefs?: readonly string[]
  syncUrl: string
  syncToken: string
  chunkDelayMs?: number
  autoPublish?: boolean
  dryRun?: boolean
  fetchImpl?: typeof fetch
  sleepFn?: (ms: number) => Promise<void>
  onChunkCommitted?: (nextHashes: VendorItemHashes) => void | Promise<void>
}

export async function ingestVendorDelta(
  options: IngestVendorDeltaOptions
): Promise<VendorDeltaIngestionResult> {
  const autoPublish = options.autoPublish !== false
  const dryRun = options.dryRun === true
  const chunkDelayMs = Math.max(
    MIN_CHUNK_DELAY_MS,
    Math.round(options.chunkDelayMs ?? DEFAULT_CHUNK_DELAY_MS)
  )
  const fetchImpl = options.fetchImpl ?? fetch
  const sleepFn = options.sleepFn ?? defaultSleep
  const nowFn = options.nowFn ?? Date.now

  const delta = computeVendorDelta({
    vendor: options.vendor,
    packages: options.packages,
    tickets: options.tickets,
    calculatorCatalog: options.calculatorCatalog,
    prevHashes: options.prevHashes,
    summaryScanHealthy: options.summaryScanHealthy,
    packageScanHealthy: options.packageScanHealthy,
    ticketScanHealthy: options.ticketScanHealthy,
    packageScopeComplete: options.packageScopeComplete,
    ticketScopeComplete: options.ticketScopeComplete,
    reconcileWithFlight: options.reconcileWithFlight,
    reconcileLandOnly: options.reconcileLandOnly,
    reconcileTickets: options.reconcileTickets,
    forceReconcile: options.forceReconcile,
    prevActivePackageCount: options.prevActivePackageCount,
    prevActiveTicketCount: options.prevActiveTicketCount,
    prevConsecutiveDropConfirmations: options.prevConsecutiveDropConfirmations,
    activePackageRefs: options.activePackageRefs,
    activeTicketRefs: options.activeTicketRefs,
  })

  for (const warnMsg of delta.warnings) {
    console.warn(`[vendor:sync] ${options.vendor}: ${warnMsg}`)
  }

  const committedHashes: VendorItemHashes = {
    packages: { ...options.prevHashes.packages },
    tickets: { ...options.prevHashes.tickets },
    hotels: { ...options.prevHashes.hotels },
    visas: { ...(options.prevHashes.visas ?? {}) },
    transports: { ...(options.prevHashes.transports ?? {}) },
  }

  const shouldForceRevalidateOnly = Boolean(options.forceRevalidate && !dryRun)
  if (!delta.hasAnyChange && !shouldForceRevalidateOnly) {
    return {
      vendor: options.vendor,
      skipped: true,
      postsSent: 0,
      changedPackages: 0,
      changedTickets: 0,
      changedHotels: 0,
      changedVisas: 0,
      changedTransports: 0,
      removedPackageRefs: 0,
      removedTicketRefs: 0,
      reconciliationAttached: false,
      autoPublish,
      dryRun,
      needsRevalidation: Boolean(options.forceRevalidate),
      dropBreakerTripped: delta.dropBreakerTripped,
      nextConsecutiveDropConfirmations: delta.nextConsecutiveDropConfirmations,
      nextHashes: committedHashes,
      responses: [],
    }
  }

  const includeReconciliation = Boolean(!dryRun && delta.reconciliation)
  const chunks = buildSyncPayloadChunks({
    vendor: options.vendor,
    exportedAtIso: options.exportedAtIso,
    portalMeta: options.portalMeta,
    delta,
    includeReconciliation,
    forceRevalidate: shouldForceRevalidateOnly,
  })

  if (dryRun || chunks.length === 0) {
    return {
      vendor: options.vendor,
      skipped: chunks.length === 0,
      postsSent: 0,
      changedPackages: delta.changedPackages.length,
      changedTickets: delta.changedTickets.length,
      changedHotels: delta.changedHotels.length,
      changedVisas: delta.changedVisas.length,
      changedTransports: delta.changedTransports.length,
      removedPackageRefs: delta.removedPackageRefs.length,
      removedTicketRefs: delta.removedTicketRefs.length,
      reconciliationAttached: false,
      autoPublish,
      dryRun,
      needsRevalidation: Boolean(options.forceRevalidate),
      dropBreakerTripped: delta.dropBreakerTripped,
      nextConsecutiveDropConfirmations: delta.nextConsecutiveDropConfirmations,
      nextHashes: committedHashes,
      responses: [],
    }
  }

  if (!options.syncToken || options.syncToken.trim().length < 24) {
    throw new Error(
      "Missing VENDOR_SYNC_TOKEN (>= 24 chars) for POST /api/admin/vendor-sync."
    )
  }

  const postUrl = new URL(options.syncUrl)
  if (!autoPublish) {
    postUrl.searchParams.set("autoPublish", "false")
  }
  const targetUrlStr = postUrl.toString()

  const responses: Array<Record<string, unknown>> = []
  let postsSent = 0
  let sentSkippedRevalidate = Boolean(options.forceRevalidate)

  for (let i = 0; i < chunks.length; i += 1) {
    if (
      i > 0 &&
      options.deadlineAtMs !== undefined &&
      nowFn() >= options.deadlineAtMs
    ) {
      return {
        vendor: options.vendor,
        skipped: false,
        postsSent,
        changedPackages: delta.changedPackages.length,
        changedTickets: delta.changedTickets.length,
        changedHotels: delta.changedHotels.length,
        changedVisas: delta.changedVisas.length,
        changedTransports: delta.changedTransports.length,
        removedPackageRefs: delta.removedPackageRefs.length,
        removedTicketRefs: delta.removedTicketRefs.length,
        reconciliationAttached: false,
        autoPublish,
        dryRun,
        needsRevalidation: sentSkippedRevalidate,
        dropBreakerTripped: delta.dropBreakerTripped,
        abortedByDeadline: true,
        nextConsecutiveDropConfirmations: delta.nextConsecutiveDropConfirmations,
        nextHashes: committedHashes,
        responses,
      }
    }

    if (i > 0) {
      await sleepFn(chunkDelayMs)
    }

    const chunk = chunks[i]!
    const isLast = i === chunks.length - 1
    const shouldForceRevalidateHeader =
      isLast && (Boolean(options.forceRevalidate) || chunks.length > 1)
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${options.syncToken.trim()}`,
      "x-auto-publish": autoPublish ? "1" : "0",
      ...(isLast ? {} : { "x-skip-revalidate": "1" }),
      ...(shouldForceRevalidateHeader ? { "x-force-revalidate": "1" } : {}),
    }

    let res: Response
    try {
      res = await fetchImpl(targetUrlStr, {
        method: "POST",
        headers,
        body: JSON.stringify(chunk),
        signal: AbortSignal.timeout(120_000),
      })
    } catch (fetchErr: unknown) {
      const msg =
        fetchErr instanceof Error ? fetchErr.message : String(fetchErr)
      throw new DeltaIngestionError(
        `POST /api/admin/vendor-sync network/timeout failure for ${options.vendor} chunk ${i + 1}/${chunks.length}: ${msg}`,
        {
          needsRevalidation: sentSkippedRevalidate,
          postsSent,
          committedHashes,
        }
      )
    }

    const bodyJson = (await res.json().catch(() => ({}))) as Record<
      string,
      unknown
    >

    if (!res.ok) {
      const errDetail =
        typeof bodyJson.error === "string"
          ? bodyJson.error
          : JSON.stringify(bodyJson)
      throw new DeltaIngestionError(
        `POST /api/admin/vendor-sync failed for ${options.vendor} chunk ${i + 1}/${chunks.length} with HTTP ${res.status}: ${errDetail}`,
        {
          needsRevalidation: sentSkippedRevalidate,
          postsSent,
          committedHashes,
        }
      )
    }

    postsSent += 1
    responses.push(bodyJson)
    sentSkippedRevalidate = !isLast

    for (const pkg of chunk.packages) {
      const h = delta.packageHashesByRef[pkg.vendorExternalRef]
      if (h) committedHashes.packages[pkg.vendorExternalRef] = h
    }
    for (const tkt of chunk.tickets) {
      const h = delta.ticketHashesByRef[tkt.vendorExternalRef]
      if (h) committedHashes.tickets[tkt.vendorExternalRef] = h
    }
    if (chunk.calculatorCatalog) {
      for (const h of chunk.calculatorCatalog.hotels ?? []) {
        const hash = delta.hotelHashesByRef[h.vendorHotelRef]
        if (hash) committedHashes.hotels[h.vendorHotelRef] = hash
      }
      for (const v of chunk.calculatorCatalog.visas ?? []) {
        const hash = delta.visaHashesByRef[v.vendorVisaRef]
        if (hash) committedHashes.visas[v.vendorVisaRef] = hash
      }
      for (const tr of chunk.calculatorCatalog.transports ?? []) {
        const hash = delta.transportHashesByRef[tr.vendorTransportRef]
        if (hash) committedHashes.transports[tr.vendorTransportRef] = hash
      }
    }

    if (isLast && chunk.reconciliation) {
      if (chunk.reconciliation.activePackageRefs) {
        const activePkgSet = new Set(chunk.reconciliation.activePackageRefs)
        for (const ref of Object.keys(committedHashes.packages)) {
          if (!activePkgSet.has(ref)) {
            delete committedHashes.packages[ref]
          }
        }
      }
      if (chunk.reconciliation.activeTicketRefs) {
        const activeTktSet = new Set(chunk.reconciliation.activeTicketRefs)
        for (const ref of Object.keys(committedHashes.tickets)) {
          if (!activeTktSet.has(ref)) {
            delete committedHashes.tickets[ref]
          }
        }
      }
    }

    if (options.onChunkCommitted) {
      await options.onChunkCommitted({
        packages: { ...committedHashes.packages },
        tickets: { ...committedHashes.tickets },
        hotels: { ...committedHashes.hotels },
        visas: { ...committedHashes.visas },
        transports: { ...committedHashes.transports },
      })
    }
  }

  return {
    vendor: options.vendor,
    skipped: false,
    postsSent,
    changedPackages: delta.changedPackages.length,
    changedTickets: delta.changedTickets.length,
    changedHotels: delta.changedHotels.length,
    changedVisas: delta.changedVisas.length,
    changedTransports: delta.changedTransports.length,
    removedPackageRefs: delta.removedPackageRefs.length,
    removedTicketRefs: delta.removedTicketRefs.length,
    reconciliationAttached: includeReconciliation,
    autoPublish,
    dryRun,
    needsRevalidation: false,
    dropBreakerTripped: delta.dropBreakerTripped,
    nextConsecutiveDropConfirmations: delta.nextConsecutiveDropConfirmations,
    nextHashes: committedHashes,
    responses,
  }
}
