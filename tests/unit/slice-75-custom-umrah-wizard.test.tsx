// covers: AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8
import "../setup/hermetic-env"
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"

// ---------------------------------------------------------------------------
// Hoisted Mocks & Lightweight Stateful React Element-Tree Harness
// (Project uses Vitest `node` environment without jsdom/@testing-library)
// ---------------------------------------------------------------------------

const mockNavState = vi.hoisted(() => ({
  pathname: "/custom-umrah",
  searchParamsString: "",
}))

const mockSubmitCustomApplication = vi.hoisted(() => vi.fn())

const hookHarness = vi.hoisted(() => ({
  active: false,
  slotsByInstance: new Map<string, unknown[]>(),
  currentKey: "root",
  cursor: 0,
  contexts: new Map<unknown, unknown>(),
  pendingEffects: [] as Array<() => void>,
}))

function shallowEqualDeps(
  prev: readonly unknown[] | undefined,
  next: readonly unknown[] | undefined
): boolean {
  if (!prev || !next || prev.length !== next.length) return false
  for (let i = 0; i < prev.length; i += 1) {
    if (!Object.is(prev[i], next[i])) return false
  }
  return true
}

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react")

  function getSlots(): unknown[] {
    let slots = hookHarness.slotsByInstance.get(hookHarness.currentKey)
    if (!slots) {
      slots = []
      hookHarness.slotsByInstance.set(hookHarness.currentKey, slots)
    }
    return slots
  }

  function useState<S>(
    initialState?: S | (() => S)
  ): [S, React.Dispatch<React.SetStateAction<S>>] {
    if (!hookHarness.active) {
      return actual.useState(initialState as S | (() => S))
    }
    const instanceKey = hookHarness.currentKey
    const slots = getSlots()
    const slotIdx = hookHarness.cursor++
    if (!(slotIdx in slots)) {
      slots[slotIdx] =
        typeof initialState === "function"
          ? (initialState as () => S)()
          : initialState
    }
    const setter: React.Dispatch<React.SetStateAction<S>> = (action) => {
      const targetSlots = hookHarness.slotsByInstance.get(instanceKey) ?? []
      const prev = targetSlots[slotIdx] as S
      targetSlots[slotIdx] =
        typeof action === "function"
          ? (action as (prevState: S) => S)(prev)
          : action
    }
    return [slots[slotIdx] as S, setter]
  }

  function useRef<T>(initialValue: T): React.RefObject<T> {
    if (!hookHarness.active) {
      return actual.useRef(initialValue)
    }
    const slots = getSlots()
    const slotIdx = hookHarness.cursor++
    if (!(slotIdx in slots)) {
      slots[slotIdx] = { current: initialValue }
    }
    return slots[slotIdx] as React.RefObject<T>
  }

  function memoizeInSlot<T>(
    factory: () => T,
    deps: React.DependencyList | undefined
  ): T {
    const slots = getSlots()
    const slotIdx = hookHarness.cursor++
    const prev = slots[slotIdx] as
      | { value: T; deps: React.DependencyList | undefined }
      | undefined
    if (prev && shallowEqualDeps(prev.deps, deps)) {
      return prev.value
    }
    const nextValue = factory()
    slots[slotIdx] = { value: nextValue, deps }
    return nextValue
  }

  function useMemo<T>(
    factory: () => T,
    deps: React.DependencyList | undefined
  ): T {
    if (!hookHarness.active) {
      return actual.useMemo(factory, deps)
    }
    return memoizeInSlot(factory, deps)
  }

  function useCallback<T extends (...args: never[]) => unknown>(
    callback: T,
    deps: React.DependencyList
  ): T {
    if (!hookHarness.active) {
      return actual.useCallback(callback, deps)
    }
    return memoizeInSlot(() => callback, deps)
  }

  function useEffect(
    effect: React.EffectCallback,
    deps?: React.DependencyList
  ): void {
    if (!hookHarness.active) {
      actual.useEffect(effect, deps)
      return
    }
    const slots = getSlots()
    const slotIdx = hookHarness.cursor++
    const prev = slots[slotIdx] as
      | { deps: React.DependencyList | undefined }
      | undefined
    const shouldRun =
      deps === undefined || !prev || !shallowEqualDeps(prev.deps, deps)
    slots[slotIdx] = { deps }
    if (shouldRun) {
      hookHarness.pendingEffects.push(() => {
        effect()
      })
    }
  }

  function useContext<T>(context: React.Context<T>): T {
    if (!hookHarness.active) {
      return actual.useContext(context)
    }
    if (hookHarness.contexts.has(context)) {
      return hookHarness.contexts.get(context) as T
    }
    const fallbackCarrier = context as unknown as { _currentValue?: T }
    return fallbackCarrier._currentValue as T
  }

  function useSyncExternalStore<T>(
    subscribe: (onStoreChange: () => void) => () => void,
    getSnapshot: () => T,
    getServerSnapshot?: () => T
  ): T {
    if (!hookHarness.active) {
      return actual.useSyncExternalStore(
        subscribe,
        getSnapshot,
        getServerSnapshot
      )
    }
    return getServerSnapshot ? getServerSnapshot() : getSnapshot()
  }

  return {
    ...actual,
    default: {
      ...actual,
      useState,
      useRef,
      useMemo,
      useCallback,
      useEffect,
      useContext,
      useSyncExternalStore,
    },
    useState,
    useRef,
    useMemo,
    useCallback,
    useEffect,
    useContext,
    useSyncExternalStore,
  }
})

vi.mock("next/navigation", () => ({
  usePathname: () => mockNavState.pathname,
  useSearchParams: () => new URLSearchParams(mockNavState.searchParamsString),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
}))

vi.mock("@/app/actions/applications", () => ({
  submitCustomApplication: mockSubmitCustomApplication,
}))

import { CustomJourneyBuilder } from "@/components/planner/custom-journey-builder"
import { HotelCard } from "@/components/planner/hotel-card"
import { LiveSummaryCard } from "@/components/planner/live-summary-card"
import { ModePresetPills } from "@/components/planner/mode-preset-pills"
import {
  PlannerProvider,
  parsePlannerUrlPrefill,
  pillarsForPresetMode,
  resolvePlannerPrefillState,
  usePlanner,
  type PlannerCatalogData,
  type PlannerContextValue,
  type PlannerHotelItem,
  type ResolvablePlannerState,
} from "@/components/planner/planner-context"
import { ReviewAndSubmitStep } from "@/components/planner/review-and-submit-step"
import { ServicePillarToggles } from "@/components/planner/service-pillar-toggles"
import { CitySequenceModule } from "@/components/planner/city-sequence-module"
import { calculateVisaTierAndCost } from "@/lib/domain/visa-calc"
import { registerPublicAnalyticsCaptureHandler } from "@/lib/observability/analytics-events"

// ---------------------------------------------------------------------------
// Fixtures & Helpers
// ---------------------------------------------------------------------------

const WEB_ROOT = process.cwd()

const MAKKAH_HOTEL_ID = "75000000-0000-4000-8000-000000000101"
const MADINAH_HOTEL_ID = "75000000-0000-4000-8000-000000000102"
const ROAD_VEHICLE_SUV_ID = "75000000-0000-4000-8000-000000000201"
const TRAIN_VEHICLE_ID = "75000000-0000-4000-8000-000000000202"
const SECTOR_JED_MAK_ID = "75000000-0000-4000-8000-000000000301"
const SECTOR_MAK_MED_ID = "75000000-0000-4000-8000-000000000302"
const SECTOR_MED_AIR_ID = "75000000-0000-4000-8000-000000000303"
const SECTOR_MED_JED_ID = "75000000-0000-4000-8000-000000000304"
const ZIYARAT_MAKKAH_ID = "75000000-0000-4000-8000-000000000401"
const ZIYARAT_MADINAH_ID = "75000000-0000-4000-8000-000000000402"
const CITY_LHE_ID = "75000000-0000-4000-8000-000000000501"
const AIRLINE_SV_ID = "75000000-0000-4000-8000-000000000601"

function readWebFile(relPath: string): string {
  return readFileSync(path.resolve(WEB_ROOT, relPath), "utf8")
}

function buildSampleCatalog(): PlannerCatalogData {
  return {
    visaRates: [
      {
        id: "75000000-0000-4000-8000-000000000001",
        tier: "short_term",
        label: "Short-Term Umrah e-Visa (<=30 Days)",
        maxDays: 30,
        pricePkr: 42_500,
      },
      {
        id: "75000000-0000-4000-8000-000000000002",
        tier: "long_term",
        label: "Extended Umrah e-Visa (31-90 Days)",
        maxDays: 90,
        pricePkr: 68_000,
      },
    ],
    hotels: [
      {
        id: MAKKAH_HOTEL_ID,
        name: "Swissotel Al Maqam Makkah",
        city: "makkah",
        starRating: 5,
        distanceMeters: 50,
        distanceLabel: "50 m from Masjid al-Haram",
        accessType: "walking",
        imageUrl: "https://cdn.alramlahtravels.com/hotels/sample.webp",
        amenities: ["Wi-Fi", "Haram View"],
        allowsSharedRooms: true,
        allowsPrivateRooms: true,
        availableRoomTypes: ["double", "triple", "quad"],
        offersDining: true,
        availableMealPlans: ["room_only", "breakfast"],
        isFeatured: true,
        isActive: true,
        sortOrder: 1,
      },
      {
        id: MADINAH_HOTEL_ID,
        name: "Anwar Al Madinah Movenpick",
        city: "madinah",
        starRating: 5,
        distanceMeters: 80,
        distanceLabel: "80 m from Masjid an-Nabawi",
        accessType: "walking",
        imageUrl: null,
        amenities: ["Wi-Fi"],
        allowsSharedRooms: true,
        allowsPrivateRooms: true,
        availableRoomTypes: ["double", "triple", "quad"],
        offersDining: false,
        availableMealPlans: ["room_only"],
        isFeatured: false,
        isActive: true,
        sortOrder: 2,
      },
    ],
    vehicles: [
      {
        id: ROAD_VEHICLE_SUV_ID,
        name: "GMC Yukon XL VIP",
        category: "suv",
        bookingMode: "private_only",
        seatCapacity: 7,
        luggageCapacity: 6,
        allowsCustomPickupTime: true,
        isActive: true,
        sortOrder: 1,
      },
      {
        id: TRAIN_VEHICLE_ID,
        name: "Haramain High-Speed Rail",
        category: "train",
        bookingMode: "shared_only",
        seatCapacity: 50,
        luggageCapacity: 50,
        allowsCustomPickupTime: false,
        isActive: true,
        sortOrder: 2,
      },
    ],
    transportSectors: [
      {
        id: SECTOR_JED_MAK_ID,
        code: "JED_MAK",
        label: "Jeddah Airport (JED) -> Makkah Hotel",
        originCity: "Jeddah",
        destinationCity: "Makkah",
        supportsTrain: false,
        isSharedBusEligible: true,
        approxDistanceKm: 95,
        approxDurationMinutes: 75,
        isActive: true,
        sortOrder: 1,
      },
      {
        id: SECTOR_MAK_MED_ID,
        code: "MAK_MED",
        label: "Makkah Hotel -> Madinah Hotel",
        originCity: "Makkah",
        destinationCity: "Madinah",
        supportsTrain: true,
        isSharedBusEligible: true,
        approxDistanceKm: 450,
        approxDurationMinutes: 270,
        isActive: true,
        sortOrder: 2,
      },
      {
        id: SECTOR_MED_AIR_ID,
        code: "MED_AIR",
        label: "Madinah Hotel -> Madinah Airport (MED)",
        originCity: "Madinah",
        destinationCity: "Madinah",
        supportsTrain: false,
        isSharedBusEligible: true,
        approxDistanceKm: 20,
        approxDurationMinutes: 25,
        isActive: true,
        sortOrder: 3,
      },
      {
        id: SECTOR_MED_JED_ID,
        code: "MED_JED",
        label: "Madinah Hotel -> Jeddah Airport (JED)",
        originCity: "Madinah",
        destinationCity: "Jeddah",
        supportsTrain: true,
        isSharedBusEligible: true,
        approxDistanceKm: 420,
        approxDurationMinutes: 260,
        isActive: true,
        sortOrder: 4,
      },
    ],
    ziyaratPlaces: [
      {
        id: ZIYARAT_MAKKAH_ID,
        city: "makkah",
        name: "Jabal al-Noor (Ghar Hira)",
        arabicName: "جبل النور",
        description: "Historic mountain housing Cave Hira.",
        isActive: true,
        sortOrder: 1,
      },
      {
        id: ZIYARAT_MADINAH_ID,
        city: "madinah",
        name: "Masjid Quba",
        arabicName: "مسجد قباء",
        description: "First mosque in Islamic history.",
        isActive: true,
        sortOrder: 2,
      },
    ],
    airlines: [
      {
        id: AIRLINE_SV_ID,
        name: "Saudia",
        iataCode: "SV",
        isDirectAvailable: true,
        isConnectingAvailable: true,
        isActive: true,
        sortOrder: 1,
      },
    ],
    departureCities: [
      {
        id: CITY_LHE_ID,
        cityName: "Lahore",
        airportCode: "LHE",
        airportName: "Allama Iqbal International Airport",
        isActive: true,
        sortOrder: 1,
      },
    ],
  }
}

function buildHotelCardFixture(
  overrides: Partial<PlannerHotelItem> = {}
): PlannerHotelItem {
  return {
    id: MAKKAH_HOTEL_ID,
    name: "Sample Makkah Hotel",
    city: "makkah",
    starRating: 5,
    distanceMeters: 150,
    distanceLabel: "150 m from Masjid al-Haram",
    accessType: "walking",
    imageUrl: "https://cdn.alramlahtravels.com/hotels/sample.webp",
    amenities: ["Wi-Fi", "Haram View"],
    allowsSharedRooms: true,
    allowsPrivateRooms: true,
    availableRoomTypes: ["double", "triple", "quad"],
    offersDining: true,
    availableMealPlans: ["room_only", "breakfast"],
    isFeatured: false,
    isActive: true,
    sortOrder: 1,
    ...overrides,
  }
}

const EXPANDABLE_COMPONENT_NAMES = new Set([
  "CustomJourneyBuilder",
  "CustomJourneyWizardLayout",
  "PlannerProvider",
  "ModePresetPills",
  "ServicePillarToggles",
  "WizardStepperHeader",
  "WizardBottomNav",
  "DatesAndTravellersBar",
  "CitySequenceModule",
  "LiveSummaryCard",
  "ReviewAndSubmitStep",
  "PlannerStateProbe",
  "Probe",
])

interface ElementPredicate {
  (el: React.ReactElement<Record<string, unknown>>): boolean
}

function expandInteractiveTree(
  node: React.ReactNode,
  instancePath = "0"
): React.ReactNode {
  if (
    node === null ||
    node === undefined ||
    typeof node === "boolean" ||
    typeof node === "string" ||
    typeof node === "number"
  ) {
    return node
  }
  if (Array.isArray(node)) {
    return node.map((child, idx) =>
      expandInteractiveTree(child, `${instancePath}.${idx}`)
    )
  }
  if (!React.isValidElement(node)) {
    return node
  }

  const element = node as React.ReactElement<Record<string, unknown>>
  const nodeType = element.type

  // Context Provider (<Ctx.Provider value={...}> or React 19 <Ctx value={...}>)
  if (typeof nodeType === "object" && nodeType !== null) {
    const carrier = nodeType as { $$typeof?: symbol; _context?: unknown }
    const ctxObj = carrier._context ?? (carrier.$$typeof ? nodeType : null)
    if (ctxObj && "value" in element.props) {
      const hadPrev = hookHarness.contexts.has(ctxObj)
      const prevVal = hookHarness.contexts.get(ctxObj)
      hookHarness.contexts.set(ctxObj, element.props.value)
      try {
        return React.cloneElement(
          element,
          undefined,
          expandInteractiveTree(
            element.props.children as React.ReactNode,
            `${instancePath}.ctx`
          )
        )
      } finally {
        if (hadPrev) {
          hookHarness.contexts.set(ctxObj, prevVal)
        } else {
          hookHarness.contexts.delete(ctxObj)
        }
      }
    }
  }

  if (nodeType === React.Fragment || nodeType === React.Suspense) {
    return React.cloneElement(
      element,
      undefined,
      expandInteractiveTree(
        element.props.children as React.ReactNode,
        `${instancePath}.frag`
      )
    )
  }

  if (typeof nodeType === "function") {
    const fnName = (nodeType as { name?: string }).name ?? ""
    if (EXPANDABLE_COMPONENT_NAMES.has(fnName)) {
      const prevKey = hookHarness.currentKey
      const prevCursor = hookHarness.cursor
      hookHarness.currentKey = `${instancePath}:${fnName}`
      hookHarness.cursor = 0
      let rendered: React.ReactNode
      try {
        rendered = (
          nodeType as (props: Record<string, unknown>) => React.ReactNode
        )(element.props)
      } finally {
        hookHarness.currentKey = prevKey
        hookHarness.cursor = prevCursor
      }
      return expandInteractiveTree(rendered, `${instancePath}:${fnName}`)
    }
  }

  if ("children" in element.props && element.props.children !== undefined) {
    return React.cloneElement(
      element,
      undefined,
      expandInteractiveTree(
        element.props.children as React.ReactNode,
        `${instancePath}.ch`
      )
    )
  }

  return element
}

function mountInteractiveTree(rootElement: React.ReactElement): {
  rerender: () => React.ReactNode
  reset: () => void
} {
  hookHarness.slotsByInstance.clear()
  hookHarness.pendingEffects = []

  const rerender = (): React.ReactNode => {
    hookHarness.active = true
    try {
      const tree = expandInteractiveTree(rootElement, "root")
      const effects = hookHarness.pendingEffects.splice(0)
      for (const eff of effects) {
        eff()
      }
      return tree
    } finally {
      hookHarness.active = false
    }
  }

  const reset = (): void => {
    hookHarness.active = false
    hookHarness.slotsByInstance.clear()
    hookHarness.pendingEffects = []
    hookHarness.contexts.clear()
  }

  return { rerender, reset }
}

function findElements(
  node: React.ReactNode,
  predicate: ElementPredicate,
  out: Array<React.ReactElement<Record<string, unknown>>> = []
): Array<React.ReactElement<Record<string, unknown>>> {
  if (
    node === null ||
    node === undefined ||
    typeof node === "boolean" ||
    typeof node === "string" ||
    typeof node === "number"
  ) {
    return out
  }
  if (Array.isArray(node)) {
    for (const child of node) {
      findElements(child, predicate, out)
    }
    return out
  }
  if (!React.isValidElement(node)) {
    return out
  }
  const el = node as React.ReactElement<Record<string, unknown>>
  if (predicate(el)) {
    out.push(el)
  }
  if ("children" in el.props) {
    findElements(el.props.children as React.ReactNode, predicate, out)
  }
  if ("render" in el.props && React.isValidElement(el.props.render)) {
    findElements(el.props.render as React.ReactNode, predicate, out)
  }
  return out
}

function extractNodeText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") {
    return ""
  }
  if (typeof node === "string" || typeof node === "number") {
    return String(node)
  }
  if (Array.isArray(node)) {
    return node.map(extractNodeText).join(" ")
  }
  if (React.isValidElement(node)) {
    const props = node.props as Record<string, unknown>
    return extractNodeText(props.children as React.ReactNode)
  }
  return ""
}

function installBrowserWindowMock(pathname = "/custom-umrah"): () => void {
  const prevWindow = globalThis.window
  const prevDocument = globalThis.document
  const storage = new Map<string, string>()

  const fakeSessionStorage = {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, val: string) => {
      storage.set(key, val)
    },
    removeItem: (key: string) => {
      storage.delete(key)
    },
    clear: () => {
      storage.clear()
    },
    key: (idx: number) => Array.from(storage.keys())[idx] ?? null,
    get length() {
      return storage.size
    },
  }

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    writable: true,
    value: {
      location: { pathname, search: "" },
      sessionStorage: fakeSessionStorage,
      requestAnimationFrame: (cb: () => void) => {
        cb()
        return 1
      },
    },
  })

  Object.defineProperty(globalThis, "document", {
    configurable: true,
    writable: true,
    value: {
      getElementById: () => null,
    },
  })

  return () => {
    if (prevWindow === undefined) {
      Reflect.deleteProperty(globalThis, "window")
    } else {
      Object.defineProperty(globalThis, "window", {
        configurable: true,
        writable: true,
        value: prevWindow,
      })
    }
    if (prevDocument === undefined) {
      Reflect.deleteProperty(globalThis, "document")
    } else {
      Object.defineProperty(globalThis, "document", {
        configurable: true,
        writable: true,
        value: prevDocument,
      })
    }
  }
}

// ---------------------------------------------------------------------------
// Test Suite
// ---------------------------------------------------------------------------

describe("Slice 75 (Spec 0055): Guided Progressive Custom Umrah Builder Wizard", () => {
  afterEach(() => {
    mockNavState.pathname = "/custom-umrah"
    mockNavState.searchParamsString = ""
    mockSubmitCustomApplication.mockReset()
    registerPublicAnalyticsCaptureHandler(null)
    hookHarness.active = false
    hookHarness.slotsByInstance.clear()
    hookHarness.pendingEffects = []
    hookHarness.contexts.clear()
    vi.restoreAllMocks()
  })

  it("initializes PlannerProvider with unselected defaults and preserves URL prefill + CONST-DOM invariants (covers: AC-1)", () => {
    const restoreWindow = installBrowserWindowMock("/custom-umrah")
    const catalog = buildSampleCatalog()
    let capturedCtx: PlannerContextValue | null = null

    function PlannerStateProbe() {
      capturedCtx = usePlanner()
      return <div data-probe="ok" />
    }

    try {
      window.sessionStorage.clear()
      mockNavState.searchParamsString = ""

      renderToStaticMarkup(
        <PlannerProvider catalog={catalog}>
          <PlannerStateProbe />
        </PlannerProvider>
      )

      expect(capturedCtx).not.toBeNull()
      const ctx = capturedCtx!
      expect(ctx.itinerary.stays.length).toBe(2)
      expect(ctx.itinerary.stays.every((s) => s.hotelId === "")).toBe(true)
      expect(ctx.transport.globalVehicleId).toBe("")
      expect(ctx.derived.leadVehicle).toBeUndefined()
      expect(ctx.ziyarat.selectedPlaceIds).toHaveLength(0)

      // Domain invariants preserved on fresh mount
      expect(ctx.itinerary.citySequence).toBe("makkah_madinah")
      expect(ctx.itinerary.entryAirport).toBe("JED")
      expect(ctx.travellers.bedAndSeatCount).toBe(2)
      expect(ctx.travellers.totalPassportCount).toBe(2)

      // Pure URL prefill hydration (`?preset=transport_only` & `?preset=hotels_only&hotelId=<uuid>`)
      const baseState: ResolvablePlannerState = {
        presetMode: ctx.presetMode,
        pillars: ctx.pillars,
        arrivalDate: ctx.dates.arrivalDate,
        departureDate: ctx.dates.departureDate,
        adults: ctx.travellers.adults,
        children: ctx.travellers.children,
        infants: ctx.travellers.infants,
        citySequence: ctx.itinerary.citySequence,
        entryAirport: ctx.itinerary.entryAirport,
        exitAirport: ctx.itinerary.exitAirport,
        stays: ctx.itinerary.stays,
        flights: ctx.flights,
        ziyaratScope: ctx.ziyarat.scope,
        selectedPlaceIds: ctx.ziyarat.selectedPlaceIds,
        customerCity: ctx.contactDraft.customerCity,
        activeStepId: ctx.activeStepId,
      }

      const transportOnlyResolved = resolvePlannerPrefillState(
        baseState,
        parsePlannerUrlPrefill("?preset=transport_only"),
        catalog
      )
      expect(transportOnlyResolved.presetMode).toBe("transport_only")
      expect(transportOnlyResolved.pillars).toEqual(
        pillarsForPresetMode("transport_only")
      )
      expect(transportOnlyResolved.activeStepId).toBe("transport")

      const hotelsOnlyResolved = resolvePlannerPrefillState(
        baseState,
        parsePlannerUrlPrefill(
          `?preset=hotels_only&hotelId=${MAKKAH_HOTEL_ID}`
        ),
        catalog
      )
      expect(hotelsOnlyResolved.presetMode).toBe("hotels_only")
      expect(hotelsOnlyResolved.pillars).toEqual(
        pillarsForPresetMode("hotels_only")
      )
      expect(hotelsOnlyResolved.activeStepId).toBe("hotels")
      expect(hotelsOnlyResolved.stays[0]?.hotelId).toBe(MAKKAH_HOTEL_ID)
      expect(hotelsOnlyResolved.stays[1]?.hotelId).toBe("")
      expect(hotelsOnlyResolved.entryAirport).toBe("JED")

      // Infants = 0 beds/seats, +1 passport + server-derived visa duration tiers
      const familyPrefill = resolvePlannerPrefillState(
        baseState,
        parsePlannerUrlPrefill("?adults=2&children=1&infants=1"),
        catalog
      )
      expect(familyPrefill.adults).toBe(2)
      expect(familyPrefill.children).toBe(1)
      expect(familyPrefill.infants).toBe(1)

      const shortVisa = calculateVisaTierAndCost(
        "2027-02-01",
        "2027-02-15",
        4,
        { shortTermPricePkr: 42_500, longTermPricePkr: 68_000 }
      )
      const longVisa = calculateVisaTierAndCost(
        "2027-02-01",
        "2027-03-10",
        4,
        { shortTermPricePkr: 42_500, longTermPricePkr: 68_000 }
      )
      expect(shortVisa.tier).toBe("short_term")
      expect(longVisa.tier).toBe("long_term")
      expect(shortVisa.totalVisaCostPkr).toBe(170_000)

      // Self-transfer JED notice renders when Makkah-first and `!pillars.transport`
      const { rerender, reset } = mountInteractiveTree(
        <PlannerProvider catalog={catalog}>
          <PlannerStateProbe />
          <CitySequenceModule />
        </PlannerProvider>
      )
      rerender()
      capturedCtx!.togglePillar("transport")
      const treeWithoutTransport = rerender()
      const alerts = findElements(
        treeWithoutTransport,
        (el) => el.props.role === "status"
      )
      expect(
        alerts.some((a) =>
          extractNodeText(a).includes("Self-Transfer Notice")
        )
      ).toBe(true)
      reset()
    } finally {
      restoreWindow()
    }
  })

  it("renders 4 primary modes, starts Customize included services collapsed, expands on click, and auto-expands for transport_only/custom_mix (covers: AC-2)", () => {
    const restoreWindow = installBrowserWindowMock("/custom-umrah")
    const catalog = buildSampleCatalog()

    try {
      // 1. SSR check of default Complete Umrah state (`aria-expanded="false"` and 4 modes)
      const ssrHtml = renderToStaticMarkup(
        <PlannerProvider catalog={catalog}>
          <ModePresetPills />
          <ServicePillarToggles />
        </PlannerProvider>
      )

      expect(ssrHtml).toContain("Complete Umrah")
      expect(ssrHtml).toContain("Hotels Only")
      expect(ssrHtml).toContain("Visa Only")
      expect(ssrHtml).toContain("Flights Only")
      expect(ssrHtml).not.toContain("VIP Transport Fleet")
      expect(ssrHtml).toMatch(
        /aria-expanded="false"[^>]*>[\s\S]*?Customize included services/
      )

      // 2. Interactive disclosure click + auto-expand for `transport_only` and `custom_mix`
      let plannerCtx: PlannerContextValue | null = null
      function Probe() {
        plannerCtx = usePlanner()
        return null
      }

      const { rerender, reset } = mountInteractiveTree(
        <PlannerProvider catalog={catalog}>
          <Probe />
          <ModePresetPills />
          <ServicePillarToggles />
        </PlannerProvider>
      )

      let tree = rerender()
      const collapsibleBefore = findElements(
        tree,
        (el) => typeof el.props.onOpenChange === "function" && "open" in el.props
      )[0]
      expect(collapsibleBefore).toBeDefined()
      expect(collapsibleBefore?.props.open).toBe(false)

      // Click/toggle disclosure open -> renders all 5 service switches
      ;(
        collapsibleBefore!.props.onOpenChange as (open: boolean) => void
      )(true)
      tree = rerender()

      const collapsibleExpanded = findElements(
        tree,
        (el) => typeof el.props.onOpenChange === "function" && "open" in el.props
      )[0]
      expect(collapsibleExpanded?.props.open).toBe(true)

      const switchLabels = findElements(
        tree,
        (el) =>
          typeof el.props["aria-label"] === "string" &&
          String(el.props["aria-label"]).startsWith("Include ")
      ).map((el) => String(el.props["aria-label"]))

      expect(switchLabels).toEqual([
        "Include Umrah Visa",
        "Include Flights",
        "Include Hotels",
        "Include Transport",
        "Include Ziyarat Tours",
      ])

      // Collapse manually, then switch to `transport_only` -> auto-expands
      ;(
        collapsibleExpanded!.props.onOpenChange as (open: boolean) => void
      )(false)
      tree = rerender()
      const collapsibleCollapsed = findElements(
        tree,
        (el) => typeof el.props.onOpenChange === "function" && "open" in el.props
      )[0]
      expect(collapsibleCollapsed?.props.open).toBe(false)

      plannerCtx!.setPresetMode("transport_only")
      tree = rerender()
      const collapsibleTransport = findElements(
        tree,
        (el) => typeof el.props.onOpenChange === "function" && "open" in el.props
      )[0]
      expect(collapsibleTransport?.props.open).toBe(true)

      // Switching from `complete_umrah` via pillar toggle to `custom_mix` also auto-expands
      plannerCtx!.setPresetMode("complete_umrah")
      tree = rerender()
      const collapsibleComplete = findElements(
        tree,
        (el) => typeof el.props.onOpenChange === "function" && "open" in el.props
      )[0]
      expect(collapsibleComplete?.props.open).toBe(false)

      plannerCtx!.togglePillar("ziyarat")
      tree = rerender()
      expect(plannerCtx!.presetMode).toBe("custom_mix")
      const collapsibleCustomMix = findElements(
        tree,
        (el) => typeof el.props.onOpenChange === "function" && "open" in el.props
      )[0]
      expect(collapsibleCustomMix?.props.open).toBe(true)
      reset()
    } finally {
      restoreWindow()
    }
  })

  it("removes eyebrows, flattens Step 1 headings sequentially without h1->h3 or h5, and removes leading-tight (covers: AC-3)", () => {
    const catalog = buildSampleCatalog()
    const builderHtml = renderToStaticMarkup(
      <CustomJourneyBuilder
        visaRates={catalog.visaRates}
        hotels={catalog.hotels}
        vehicles={catalog.vehicles}
        transportSectors={catalog.transportSectors}
        ziyaratPlaces={catalog.ziyaratPlaces}
        airlines={catalog.airlines}
        departureCities={catalog.departureCities}
        headingLevel="h1"
      />
    )

    expect(builderHtml).not.toContain("Sacred Itinerary Architect")
    expect(builderHtml).not.toContain("Live Itinerary Card")

    const headingMatches = Array.from(builderHtml.matchAll(/<h([1-6])\b/g))
    const levels = headingMatches.map((m) => Number(m[1]))
    expect(levels.length).toBeGreaterThanOrEqual(4)
    expect(levels[0]).toBe(1)
    expect(levels.every((lvl) => lvl <= 4)).toBe(true)

    for (let i = 1; i < levels.length; i += 1) {
      const prev = levels[i - 1]!
      const curr = levels[i]!
      // Sequential descent: never skip a heading level (e.g. h1 -> h3)
      expect(curr - prev).toBeLessThanOrEqual(1)
    }

    const step1Files = [
      "components/planner/mode-preset-pills.tsx",
      "components/planner/service-pillar-toggles.tsx",
      "components/planner/wizard-stepper.tsx",
      "components/planner/dates-and-travellers-bar.tsx",
      "components/planner/city-sequence-module.tsx",
      "components/planner/custom-journey-builder.tsx",
    ]
    for (const relPath of step1Files) {
      const src = readWebFile(relPath)
      expect(src).not.toContain("leading-tight")
      expect(src).not.toContain("Sacred Itinerary Architect")
      expect(src).not.toContain("Live Itinerary Card")
    }
  })

  it("omits duplicate forward CTA on Step 1 LiveSummaryCard, shows Not selected yet, fires onClose on Edit, and purges wholesale copy (covers: AC-4)", () => {
    const catalog = buildSampleCatalog()
    const onCloseSpy = vi.fn()

    const summaryHtml = renderToStaticMarkup(
      <PlannerProvider catalog={catalog}>
        <LiveSummaryCard onClose={onCloseSpy} />
      </PlannerProvider>
    )

    expect(summaryHtml).not.toContain("Proceed to Review & Submit")
    expect(summaryHtml).not.toContain("Proceed to Review &amp; Submit")
    expect(summaryHtml).not.toContain("Proceed to Review & Confirm")
    expect(summaryHtml).not.toContain("Proceed to Review &amp; Confirm")
    expect(summaryHtml).toContain("Not selected yet")
    expect(summaryHtml).toContain(
      "Our Lahore desk confirms verified live rates within 24 hours"
    )

    const liveSummarySrc = readWebFile("components/planner/live-summary-card.tsx")
    expect(liveSummarySrc).not.toMatch(/wholesale/i)
    expect(liveSummarySrc.replace(/\s+/g, " ")).toContain(
      "Our Lahore desk confirms verified live rates within 24 hours"
    )

    // Interactive click on an "Edit" button fires `onClose`
    const { rerender, reset } = mountInteractiveTree(
      <PlannerProvider catalog={catalog}>
        <LiveSummaryCard onClose={onCloseSpy} />
      </PlannerProvider>
    )
    const tree = rerender()
    const editHotelBtn = findElements(
      tree,
      (el) =>
        el.props["aria-label"] === "Edit Hotels" &&
        typeof el.props.onClick === "function"
    )[0]
    expect(editHotelBtn).toBeDefined()
    ;(editHotelBtn!.props.onClick as () => void)()
    expect(onCloseSpy).toHaveBeenCalledTimes(1)
    reset()
  })

  it("renders pinned mobile summary bar with pb-24 lg:pb-12 clearance and opens Sheet side=bottom Journey Summary on View summary click (covers: AC-5)", () => {
    const catalog = buildSampleCatalog()
    const html = renderToStaticMarkup(
      <CustomJourneyBuilder
        visaRates={catalog.visaRates}
        hotels={catalog.hotels}
        vehicles={catalog.vehicles}
        transportSectors={catalog.transportSectors}
        ziyaratPlaces={catalog.ziyaratPlaces}
        airlines={catalog.airlines}
        departureCities={catalog.departureCities}
        headingLevel="h1"
      />
    )

    const sectionMatch = html.match(/<section[^>]*id="custom-journey"[^>]*>/)
    expect(sectionMatch).not.toBeNull()
    expect(sectionMatch?.[0]).toContain("pb-24")
    expect(sectionMatch?.[0]).toContain("lg:pb-12")
    expect(html).toContain("View summary")
    expect(html).toContain("min-h-11")

    const { rerender, reset } = mountInteractiveTree(
      <CustomJourneyBuilder
        visaRates={catalog.visaRates}
        hotels={catalog.hotels}
        vehicles={catalog.vehicles}
        transportSectors={catalog.transportSectors}
        ziyaratPlaces={catalog.ziyaratPlaces}
        airlines={catalog.airlines}
        departureCities={catalog.departureCities}
        headingLevel="h1"
      />
    )

    let tree = rerender()
    const sheetBefore = findElements(
      tree,
      (el) => typeof el.props.onOpenChange === "function" && "open" in el.props
    ).find((el) =>
      findElements(el, (child) => child.props.side === "bottom").length > 0
    )
    expect(sheetBefore).toBeDefined()
    expect(sheetBefore?.props.open).toBe(false)

    const viewSummaryBtn = findElements(
      tree,
      (el) =>
        typeof el.props.onClick === "function" &&
        extractNodeText(el).includes("View summary")
    )[0]
    expect(viewSummaryBtn).toBeDefined()
    expect(String(viewSummaryBtn!.props.className)).toContain("min-h-11")
    ;(viewSummaryBtn!.props.onClick as () => void)()

    tree = rerender()
    const sheetAfter = findElements(
      tree,
      (el) => typeof el.props.onOpenChange === "function" && "open" in el.props
    ).find((el) =>
      findElements(el, (child) => child.props.side === "bottom").length > 0
    )
    expect(sheetAfter?.props.open).toBe(true)

    const sheetContent = findElements(
      sheetAfter,
      (el) => el.props.side === "bottom"
    )[0]
    expect(sheetContent).toBeDefined()
    expect(extractNodeText(sheetContent)).toContain("Journey Summary")
    reset()
  })

  it("guards ReviewAndSubmitStep with Select Hotels/Transport jump buttons, purges wholesale, and emits custom_builder_submitted + data-wa-surface on submit (covers: AC-6)", async () => {
    const restoreWindow = installBrowserWindowMock("/custom-umrah")
    const catalog = buildSampleCatalog()
    const capturedEvents: Array<{
      name: string
      props?: Record<string, unknown>
    }> = []

    const reviewSrc = readWebFile(
      "components/planner/review-and-submit-step.tsx"
    )
    expect(reviewSrc).not.toMatch(/wholesale/i)

    try {
      registerPublicAnalyticsCaptureHandler((name, props) => {
        capturedEvents.push({ name, props })
      })

      let plannerCtx: PlannerContextValue | null = null
      function Probe() {
        plannerCtx = usePlanner()
        return null
      }

      const { rerender, reset } = mountInteractiveTree(
        <PlannerProvider catalog={catalog}>
          <Probe />
          <ReviewAndSubmitStep />
        </PlannerProvider>
      )

      // 1. Complete Umrah with unchosen hotels & transport: renders jump buttons & blocks submit
      let tree = rerender()
      const selectHotelsBtn = findElements(
        tree,
        (el) =>
          typeof el.props.onClick === "function" &&
          extractNodeText(el).trim() === "Select Hotels"
      )[0]
      const selectTransportBtn = findElements(
        tree,
        (el) =>
          typeof el.props.onClick === "function" &&
          extractNodeText(el).trim() === "Select Transport"
      )[0]
      expect(selectHotelsBtn).toBeDefined()
      expect(selectTransportBtn).toBeDefined()
      expect(extractNodeText(tree)).toContain("Not selected yet")

      const guardedForm = findElements(
        tree,
        (el) => el.type === "form" && typeof el.props.onSubmit === "function"
      )[0]
      expect(guardedForm).toBeDefined()
      await (
        guardedForm!.props.onSubmit as (e: {
          preventDefault: () => void
        }) => Promise<void>
      )({
        preventDefault: vi.fn(),
      })
      expect(mockSubmitCustomApplication).not.toHaveBeenCalled()

      // Jump buttons navigate to `hotels` and `transport`
      ;(selectHotelsBtn!.props.onClick as () => void)()
      tree = rerender()
      expect(plannerCtx!.activeStepId).toBe("hotels")

      ;(selectTransportBtn!.props.onClick as () => void)()
      tree = rerender()
      expect(plannerCtx!.activeStepId).toBe("transport")

      // 2. Visa-Only happy submit emits `custom_builder_submitted` & renders `data-wa-surface="custom_builder_success"`
      plannerCtx!.setPresetMode("visa_only")
      plannerCtx!.goToStep("review")
      plannerCtx!.updateContactDraft({
        customerName: "Usman Farooq",
        customerPhone: "03274029701",
        customerCity: "Lahore",
      })
      tree = rerender()

      const brnCheckbox = findElements(
        tree,
        (el) => el.props.id === "lead-visa-brn-confirm"
      )[0]
      expect(brnCheckbox).toBeDefined()
      ;(brnCheckbox!.props.onCheckedChange as (checked: boolean) => void)(true)
      tree = rerender()

      mockSubmitCustomApplication.mockResolvedValueOnce({
        success: true,
        referenceNumber: "ART-20261216-TEST1",
        applicationId: "75000000-0000-4000-8000-000000000999",
        isVisaOnly: true,
        calculatedVisaTier: "short_term",
        calculatedVisaTotalPkr: 85_000,
        totalKsaDays: 14,
        whatsappUrl: "https://wa.me/923274029701?text=ART-20261216-TEST1",
      })

      const visaForm = findElements(
        tree,
        (el) => el.type === "form" && typeof el.props.onSubmit === "function"
      )[0]
      expect(visaForm).toBeDefined()

      await (
        visaForm!.props.onSubmit as (e: {
          preventDefault: () => void
        }) => Promise<void>
      )({
        preventDefault: vi.fn(),
      })

      expect(mockSubmitCustomApplication).toHaveBeenCalledTimes(1)
      const submittedEvent = capturedEvents.find(
        (ev) => ev.name === "custom_builder_submitted"
      )
      expect(submittedEvent).toBeDefined()
      expect(submittedEvent?.props).toMatchObject({
        preset_mode: "visa_only",
        total_ksa_days: 15,
        adults: 2,
        children: 0,
        infants: 0,
        include_visa: true,
        include_flights: false,
        include_hotels: false,
        include_transport: false,
        include_ziyarat: false,
      })

      const successTree = rerender()
      expect(extractNodeText(successTree)).toContain("ART-20261216-TEST1")
      const waSuccessAnchor = findElements(
        successTree,
        (el) =>
          el.type === "a" &&
          el.props["data-wa-surface"] === "custom_builder_success"
      )[0]
      expect(waSuccessAnchor).toBeDefined()
      reset()
    } finally {
      restoreWindow()
    }
  })

  it("enforces HotelCard photo safety and star rating honesty without Economy or Unsplash fallbacks (covers: AC-7)", () => {
    const ogHotelHtml = renderToStaticMarkup(
      <HotelCard
        hotel={buildHotelCardFixture({
          imageUrl: "/brand/og-share-1200x630.png",
          starRating: null as unknown as number,
        })}
        isSelected={false}
        onSelect={vi.fn()}
      />
    )
    expect(ogHotelHtml).not.toContain("<img")
    expect(ogHotelHtml).not.toContain("Economy")

    const unsplashZeroStarHtml = renderToStaticMarkup(
      <HotelCard
        hotel={buildHotelCardFixture({
          imageUrl:
            "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?w=800",
          starRating: 0,
        })}
        isSelected={false}
        onSelect={vi.fn()}
      />
    )
    expect(unsplashZeroStarHtml).not.toContain("<img")
    expect(unsplashZeroStarHtml).not.toContain("Economy")
    expect(unsplashZeroStarHtml).not.toContain("images.unsplash.com")

    const verifiedHtml = renderToStaticMarkup(
      <HotelCard
        hotel={buildHotelCardFixture({
          imageUrl: "https://cdn.alramlahtravels.com/hotels/sample.webp",
          starRating: 5,
        })}
        isSelected={false}
        onSelect={vi.fn()}
      />
    )
    expect(verifiedHtml).toContain("<img")
    expect(verifiedHtml).toContain(
      "https://cdn.alramlahtravels.com/hotels/sample.webp"
    )
    expect(verifiedHtml).toContain("5-Star Luxury")

    expect(readWebFile("components/planner/hotel-card.tsx")).not.toContain(
      "FALLBACK_HOTEL_IMAGE"
    )
    expect(
      readWebFile("components/planner/hotel-selection-module.tsx")
    ).not.toContain("?? cityHotels[0]")
    expect(
      readWebFile("components/planner/transport-selection-module.tsx")
    ).not.toContain("?? roadVehicles[0]")
    expect(readWebFile("components/planner/segment-card.tsx")).not.toContain(
      "?? effectiveVehicles[0]"
    )
  })

  it("purges wholesale across components/planner/* and verifies E2E J2 targets /custom-umrah with active selections (covers: AC-8)", () => {
    const plannerDir = path.resolve(WEB_ROOT, "components/planner")
    const plannerFiles = readdirSync(plannerDir).filter((name) =>
      name.endsWith(".tsx")
    )
    expect(plannerFiles.length).toBeGreaterThanOrEqual(10)

    for (const fileName of plannerFiles) {
      const rawSrc = readFileSync(path.join(plannerDir, fileName), "utf8")
      // Strip single-line & block comments so code/JSX strings are checked strictly
      const codeOnly = rawSrc
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "")
      expect(codeOnly, `wholesale leak in ${fileName}`).not.toMatch(
        /wholesale/i
      )
    }

    const e2eJ1J5 = readWebFile("tests/e2e/j01-j05-public-pilgrim.spec.ts")
    const j2Start = e2eJ1J5.indexOf('test("J2:')
    const j3Start = e2eJ1J5.indexOf('test("J3:')
    expect(j2Start).toBeGreaterThan(-1)
    expect(j3Start).toBeGreaterThan(j2Start)
    const j2Source = e2eJ1J5.slice(j2Start, j3Start)
    expect(j2Source).toContain('await page.goto("/custom-umrah")')
    expect(j2Source).toContain("Select Hotel")
    expect(j2Source).toContain('"aria-pressed", "true"')
  })
})
