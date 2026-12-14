import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"
import { buildNodePgPoolConfig } from "@/db"
import { buildGroupTicketsHubJsonLd } from "@/lib/seo/json-ld"

const WEB_ROOT = process.cwd()

describe("Slice 72 (Spec 0052): Core Web Vitals, Singapore (sin1) Co-Location, Edge ISR & INP Hardening", () => {
  it("Spec 0052 AC-1: pins Vercel serverless functions to Singapore (sin1) and bounds Aiven Vercel pools to max=1, idleTimeoutMillis=2000", () => {
    // covers: AC-1
    const vercelCfg = JSON.parse(
      readFileSync(resolve(WEB_ROOT, "vercel.json"), "utf8")
    ) as { regions?: string[] }
    expect(vercelCfg.regions).toEqual(["sin1"])

    const prevVercel = process.env.VERCEL
    const prevPoolMax = process.env.PG_POOL_MAX
    try {
      delete process.env.PG_POOL_MAX
      process.env.VERCEL = "1"
      const aivenVercelCfg = buildNodePgPoolConfig(
        "postgresql://user:pass@pg-demo.f.aivencloud.com:11487/defaultdb?sslmode=require"
      )
      expect(aivenVercelCfg.max).toBe(1)
      expect(aivenVercelCfg.idleTimeoutMillis).toBe(2_000)

      delete process.env.VERCEL
      const aivenNonVercelCfg = buildNodePgPoolConfig(
        "postgresql://user:pass@pg-demo.f.aivencloud.com:11487/defaultdb?sslmode=require"
      )
      expect(aivenNonVercelCfg.max).toBe(2)
      expect(aivenNonVercelCfg.idleTimeoutMillis).toBe(5_000)

      const localCfg = buildNodePgPoolConfig(
        "postgresql://postgres:postgres@127.0.0.1:54329/alramlah_audit"
      )
      expect(localCfg.max).toBe(10)
    } finally {
      if (prevVercel === undefined) delete process.env.VERCEL
      else process.env.VERCEL = prevVercel
      if (prevPoolMax === undefined) delete process.env.PG_POOL_MAX
      else process.env.PG_POOL_MAX = prevPoolMax
    }
  })

  it("Spec 0052 AC-2 & AC-3: preserves Edge ISR across /umrah-packages and spokes, hydrates URL filters in Suspense, and guards degraded snapshots from emitting noindex", () => {
    // covers: AC-2, AC-3
    const isrPages = [
      "app/(public)/umrah-packages/page.tsx",
      "app/(public)/umrah-packages/[slug]/page.tsx",
      "app/(public)/umrah-packages/from-[city]/page.tsx",
      "app/(public)/umrah-packages/[slug]/[facet]/page.tsx",
    ]
    for (const relPath of isrPages) {
      const src = readFileSync(resolve(WEB_ROOT, relPath), "utf8")
      expect(src).toMatch(/export const revalidate\s*=\s*\d+/)
      expect(src).not.toMatch(/await\s+(?:props\?\.)?searchParams/)
    }

    const boardSrc = readFileSync(
      resolve(WEB_ROOT, "components/public/umrah/umrah-flight-board.tsx"),
      "utf8"
    )
    expect(boardSrc).toContain("UmrahBoardUrlHydrator")
    expect(boardSrc).toContain("useSearchParams")
    expect(boardSrc).toContain("Suspense")

    const matrixSrc = readFileSync(
      resolve(WEB_ROOT, "lib/umrah/flight-matrix-engine.ts"),
      "utf8"
    )
    expect(matrixSrc).toContain("isDegradedFallback: true")
    expect(matrixSrc).toContain("isDegradedFallback: false")

    const facetsSrc = readFileSync(
      resolve(WEB_ROOT, "lib/seo/umrah-facets.ts"),
      "utf8"
    )
    expect(facetsSrc).toContain("snapshot.isDegradedFallback")
  })

  it("Spec 0052 AC-4: caps Group Tickets CollectionPage JSON-LD itemListElement at 40 representative corridors while keeping truthful numberOfItems and INP/rage-click guards", () => {
    // covers: AC-4
    const corridors = [
      ["LHE", "JED"],
      ["ISB", "JED"],
      ["KHI", "JED"],
      ["MUX", "JED"],
      ["LHE", "DXB"],
      ["LHE", "RUH"],
    ] as const

    const tickets = Array.from({ length: 75 }, (_, i) => {
      const [originCode, destinationCode] = corridors[i % corridors.length]!
      return {
        id: `t-${i + 1}`,
        slug: `ticket-${i + 1}`,
        title: `${originCode} to ${destinationCode} Group Ticket #${i + 1}`,
        sectorCategory: "umrah" as const,
        originCode,
        destinationCode,
        departureDate: "2027-01-15",
        returnDate: "2027-01-30",
        adultPricePkr: 135000 + i * 500,
        seatsRemaining: 10,
        status: "open" as const,
        airlineName: "Saudia",
      }
    })

    const graph = buildGroupTicketsHubJsonLd(tickets)
    const itemList = graph.find(
      (node) => node["@type"] === "ItemList"
    ) as
      | {
          numberOfItems?: number
          itemListElement?: Array<{ position?: number; item?: { name?: string } }>
        }
      | undefined

    expect(itemList).toBeDefined()
    expect(itemList?.numberOfItems).toBe(75)
    expect(itemList?.itemListElement).toHaveLength(40)

    const explorerSrc = readFileSync(
      resolve(WEB_ROOT, "components/public/group-tickets-explorer.tsx"),
      "utf8"
    )
    expect(explorerSrc).toMatch(/PAGE_BATCH_SIZE\s*=\s*20/)
    expect(explorerSrc).toContain("startTransition")
    expect(explorerSrc).toContain("useDeferredValue")
    expect(explorerSrc).toContain("cardsContainerRef")
  })

  it("Spec 0052 AC-5: hardens UmrahFlightBoard INP transitions and reserves explicit mobile hero layout dimensions on / without deprecated next/image priority", () => {
    // covers: AC-5
    const boardSrc = readFileSync(
      resolve(WEB_ROOT, "components/public/umrah/umrah-flight-board.tsx"),
      "utf8"
    )
    expect(boardSrc).toContain("startTransition")
    expect(boardSrc).toContain("useDeferredValue")
    expect(boardSrc).toContain("window.history.replaceState")

    const heroSrc = readFileSync(
      resolve(WEB_ROOT, "components/public/home/home-search-hero.tsx"),
      "utf8"
    )
    expect(heroSrc).toContain("preload={idx === 0}")
    expect(heroSrc).not.toMatch(/\bpriority(?:=|\s|\})/)
    expect(heroSrc).toContain("min-h-[680px]")
  })
})
