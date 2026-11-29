import "../setup/hermetic-env"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { useQuery } from "@tanstack/react-query"
import { describe, expect, it } from "vitest"
import {
  createAppQueryClient,
  QueryProvider,
  useSafeQueryClient,
} from "@/components/providers/query-provider"
import {
  createDataTableColumnHelper,
  DataTable,
  DataTableColumnHeader,
} from "@/components/ui/data-table"
import { GroupOccupancyCard } from "@/components/admin/dashboard/group-occupancy-card"
import { AirlineLogo } from "@/components/public/airline-logo"
import {
  formatAirlineShortName,
  formatHotelDisplayName,
  formatPublicUmrahTitle,
} from "@/lib/umrah/display-formatters"

const UNIT_DIR = path.dirname(fileURLToPath(import.meta.url))
const WEB_DIR = path.resolve(UNIT_DIR, "../..")

interface SampleTicketRow {
  id: string
  sector: string
  airline: string
  seats: number
  farePkr: number
}

const helper = createDataTableColumnHelper<SampleTicketRow>()

const sampleColumns = helper.columns([
  helper.accessor("sector", {
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Sector" />
    ),
    cell: ({ row }) => (
      <span className="font-mono">{row.original.sector}</span>
    ),
  }),
  helper.accessor("airline", {
    header: "Airline",
  }),
  helper.accessor("seats", {
    header: "Seats",
  }),
  helper.accessor("farePkr", {
    header: "Fare (PKR)",
    cell: ({ row }) => (
      <span className="tabular-nums">
        PKR {row.original.farePkr.toLocaleString("en-PK")}
      </span>
    ),
  }),
])

function IsolatedQueryProbe() {
  const queryClient = useSafeQueryClient()
  const { data } = useQuery(
    {
      queryKey: ["probe-safe-client"],
      queryFn: async () => "live",
      initialData: "ssr-ready",
    },
    queryClient
  )
  return <span data-probe={data}>{data}</span>
}

describe("shadcn/ui v4 Haramain Preset, QueryProvider & TanStack Table v9 Foundation", () => {
  it("defines official base-nova + stone Haramain preset in components.json, globals.css, and public/r/haramain.json", () => {
    const componentsJson = JSON.parse(
      fs.readFileSync(path.join(WEB_DIR, "components.json"), "utf8")
    ) as {
      style: string
      menuColor: string
      menuAccent: string
      tailwind: { baseColor: string }
    }
    expect(componentsJson.style).toBe("base-nova")
    expect(componentsJson.tailwind.baseColor).toBe("stone")
    expect(componentsJson.menuColor).toBe("default")
    expect(componentsJson.menuAccent).toBe("subtle")

    const globalsCss = fs.readFileSync(
      path.join(WEB_DIR, "app/globals.css"),
      "utf8"
    )
    expect(globalsCss).toContain("--font-heading: var(--font-sans)")
    expect(globalsCss).toContain("--color-primary-hover: var(--primary-hover);")
    expect(globalsCss).toContain("--color-surface: var(--surface);")
    expect(globalsCss).toContain("--primary-hover:")
    expect(globalsCss).toContain("--surface:")

    const inputOtpSrc = fs.readFileSync(
      path.join(WEB_DIR, "components/ui/input-otp.tsx"),
      "utf8"
    )
    expect(inputOtpSrc).not.toContain("cn-input-otp")

    const rootLayoutSrc = fs.readFileSync(
      path.join(WEB_DIR, "app/layout.tsx"),
      "utf8"
    )
    expect(rootLayoutSrc).toContain("<QueryProvider>")
    expect(rootLayoutSrc).toContain("<Toaster>")

    const presetJson = JSON.parse(
      fs.readFileSync(path.join(WEB_DIR, "public/r/haramain.json"), "utf8")
    ) as {
      name: string
      type: string
      config: { style: string; menuColor: string; tailwind: { baseColor: string } }
      cssVars: { theme: Record<string, string>; light: Record<string, string> }
    }
    expect(presetJson.name).toBe("haramain")
    expect(presetJson.type).toBe("registry:base")
    expect(presetJson.config.style).toBe("base-nova")
    expect(presetJson.config.menuColor).toBe("default")
    expect(presetJson.config.tailwind.baseColor).toBe("stone")
    expect(presetJson.cssVars.theme["--font-heading"]).toBe("var(--font-sans)")
    expect(presetJson.cssVars.light.primary).toContain("oklch(")
  })

  it("renders useSafeQueryClient safely both inside QueryProvider and in isolated SSR renderToStaticMarkup trees", () => {
    const client = createAppQueryClient()
    expect(client.getDefaultOptions().queries?.staleTime).toBe(60_000)

    const isolatedHtml = renderToStaticMarkup(<IsolatedQueryProbe />)
    expect(isolatedHtml).toContain('data-probe="ssr-ready"')

    const wrappedHtml = renderToStaticMarkup(
      <QueryProvider>
        <IsolatedQueryProbe />
      </QueryProvider>
    )
    expect(wrappedHtml).toContain('data-probe="ssr-ready"')
  })

  it("renders TanStack Table v9 DataTable rows, sortable headers, pagination summary, and Empty state", () => {
    const rows: SampleTicketRow[] = [
      {
        id: "t-1",
        sector: "LHE - JED",
        airline: "Saudia",
        seats: 24,
        farePkr: 162000,
      },
      {
        id: "t-2",
        sector: "ISB - MED",
        airline: "PIA",
        seats: 15,
        farePkr: 158000,
      },
    ]

    const populatedHtml = renderToStaticMarkup(
      <DataTable
        data={rows}
        columns={sampleColumns}
        getRowId={(r) => r.id}
        searchPlaceholder="Search ticket sectors..."
      />
    )
    expect(populatedHtml).toContain("LHE - JED")
    expect(populatedHtml).toContain("ISB - MED")
    expect(populatedHtml).toContain("PKR 162,000")
    expect(populatedHtml).toContain("Showing 2 of 2 record(s)")
    expect(populatedHtml).toContain("Columns")

    const emptyHtml = renderToStaticMarkup(
      <DataTable
        data={[]}
        columns={sampleColumns}
        emptyTitle="No ticket blocks found"
        emptyDescription="Sync vendor inventory to populate blocks."
      />
    )
    expect(emptyHtml).toContain("No ticket blocks found")
    expect(emptyHtml).toContain("Sync vendor inventory to populate blocks.")
  })

  it("enforces RSC boundary safety: zero Server Components pass inline functions to Client UI primitives (GroupOccupancyCard regression)", () => {
    const occupancySrc = fs.readFileSync(
      path.join(WEB_DIR, "components/admin/dashboard/group-occupancy-card.tsx"),
      "utf8"
    )
    expect(occupancySrc.startsWith('"use client"')).toBe(true)

    const populatedOccupancyHtml = renderToStaticMarkup(
      <GroupOccupancyCard
        departures={[
          {
            id: "dep-1",
            batchCode: "ART-LHE-01",
            departureDate: "2026-12-10",
            returnDate: "2026-12-25",
            totalSeats: 40,
            bookedSeats: 32,
            status: "filling_fast",
            package: {
              title: "15 Days Courtyard Gold",
              tier: "gold",
              durationDays: 15,
            },
          },
        ]}
      />
    )
    expect(populatedOccupancyHtml).toContain("80% Filled")
    expect(populatedOccupancyHtml).toContain("Booked: 32 / 40 Seats")

    function collectTsx(dirRel: string, out: string[] = []): string[] {
      for (const entry of fs.readdirSync(path.join(WEB_DIR, dirRel), {
        withFileTypes: true,
      })) {
        const nextRel = `${dirRel}/${entry.name}`
        if (entry.isDirectory()) {
          collectTsx(nextRel, out)
        } else if (entry.name.endsWith(".tsx")) {
          out.push(nextRel)
        }
      }
      return out
    }

    const allTsx = [...collectTsx("app"), ...collectTsx("components")]
    for (const rel of allTsx) {
      const src = fs.readFileSync(path.join(WEB_DIR, rel), "utf8")
      const isClient = /^["']use client["']/m.test(src.slice(0, 200))
      if (isClient) continue
      expect(
        src,
        `${rel} is a Server Component and must not pass render-prop functions into ProgressValue`
      ).not.toMatch(/<ProgressValue[^>]*>\s*\{\s*\(/)
    }
  })

  it("verifies all 15 local airline logos, official brand backdrop, and hospitality display formatters", () => {
    const expectedAirlineCodes = [
      "sv",
      "pk",
      "pa",
      "er",
      "pf",
      "9p",
      "ek",
      "qr",
      "fz",
      "g9",
      "xy",
      "f3",
      "ov",
      "j9",
      "rx",
    ]
    for (const code of expectedAirlineCodes) {
      expect(
        fs.existsSync(path.join(WEB_DIR, "public/airlines", `${code}.png`)),
        `Missing public/airlines/${code}.png`
      ).toBe(true)
    }
    expect(
      fs.existsSync(path.join(WEB_DIR, "public/brand/haramain-banner-bg.webp"))
    ).toBe(true)

    const logoHtml = renderToStaticMarkup(
      <AirlineLogo iataCode="PF" airlineName="AirSial" size="md" />
    )
    expect(logoHtml).toContain('src="/airlines/pf.png"')

    expect(formatHotelDisplayName("HOTEL NUMBER ONE 3")).toBe(
      "Hotel Number One 3"
    )
    expect(formatHotelDisplayName("RETAJ AL MADINA")).toBe("Retaj Al Madina")
    expect(formatHotelDisplayName("Swissôtel Al Maqam Makkah")).toBe(
      "Swissôtel Al Maqam Makkah"
    )
    expect(formatAirlineShortName("Pakistan International Airlines (PIA)")).toBe(
      "PIA"
    )
    expect(
      formatPublicUmrahTitle({
        title:
          "21 Days Umrah Package from Lahore (Pakistan International Airlines PK 759)",
        durationDays: 21,
        gatewayCityName: "Lahore",
        packageMode: "with_flight",
      })
    ).toBe("21 Days Umrah Package from Lahore")
  })
})
