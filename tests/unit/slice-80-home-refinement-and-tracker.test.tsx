// covers: AC-1, AC-2, AC-3, AC-4, AC-5
import "../setup/hermetic-env"
import { readFileSync } from "node:fs"
import path from "node:path"
import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"

const { mockUsePathname } = vi.hoisted(() => ({
  mockUsePathname: vi.fn(() => "/"),
}))

vi.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
}))

import { PublicHeader } from "@/components/layout/public-header"
import { HomeSearchHero } from "@/components/public/home/home-search-hero"
import { StatusTracker } from "@/components/public/status-tracker"

const WEB_ROOT = process.cwd()

function readWebFile(relPath: string): string {
  return readFileSync(path.resolve(WEB_ROOT, relPath), "utf8")
}

describe("Slice 80 (Spec 0060): Home Page Refinement, Scroll Header, Unified Tracker & SEO Copy", () => {
  afterEach(() => {
    mockUsePathname.mockReturnValue("/")
    vi.restoreAllMocks()
  })

  it("renders transparent fixed header on / with passive scroll restore and solid sticky header on inner routes (covers: AC-1)", () => {
    const headerSource = readWebFile("components/layout/public-header.tsx")
    expect(headerSource).toContain("window.addEventListener(\"scroll\"")
    expect(headerSource).toContain("passive: true")
    expect(headerSource).toContain("window.scrollY > 20")
    expect(headerSource).toContain("bg-sidebar/95")
    expect(headerSource).toContain("backdrop-blur-xl")
    expect(headerSource).not.toContain("transition-all")
    expect(headerSource).not.toContain("dark:")

    mockUsePathname.mockReturnValue("/")
    const homeHtml = renderToStaticMarkup(<PublicHeader />)
    expect(homeHtml).toContain("fixed inset-x-0 top-0")
    expect(homeHtml).toContain("border-transparent bg-transparent shadow-none")

    mockUsePathname.mockReturnValue("/umrah-packages")
    const innerHtml = renderToStaticMarkup(<PublicHeader />)
    expect(innerHtml).toContain("sticky top-0")
    expect(innerHtml).toContain("bg-sidebar")
    expect(innerHtml).not.toContain("bg-transparent")

    const heroSource = readWebFile("components/public/home/home-search-hero.tsx")
    expect(heroSource).toContain("min-h-[680px]")
    expect(heroSource).toContain("h-32")
    expect(heroSource).toContain("from-sidebar/85")
    expect(heroSource).toContain("pt-28")
    expect(heroSource).toContain("Umrah Packages from Pakistan")

    const heroHtml = renderToStaticMarkup(<HomeSearchHero />)
    expect(heroHtml).toContain("Umrah Packages from Pakistan")
    expect(heroHtml).toContain("pt-28")
  })

  it("unifies home content sections on Warm Canvas, keeps 2 Featured Hotels header links, moves Ziyarat links below the grid, and replaces AI-slop copy (covers: AC-2, AC-3, AC-5)", () => {
    const homeSource = readWebFile("app/(public)/page.tsx")

    // Single Warm Canvas across content sections (Band 2 quick strip stays bg-card)
    expect(homeSource).toContain('surfaceClassName="bg-background"')
    expect(homeSource).not.toMatch(/<section[\s\S]{0,220}bg-surface/)
    expect(homeSource).not.toContain("transition-all")
    expect(homeSource).not.toContain("dark:")

    // Featured Hotels header has strictly 2 hotel links; Ziyarat strip sits below the grid
    const hotelsStart = homeSource.indexOf('aria-labelledby="featured-hotels-heading"')
    const hotelsEnd = homeSource.indexOf('aria-labelledby="three-steps-heading"')
    expect(hotelsStart).toBeGreaterThan(-1)
    expect(hotelsEnd).toBeGreaterThan(hotelsStart)
    const hotelsSection = homeSource.slice(hotelsStart, hotelsEnd)
    const gridMarker = hotelsSection.indexOf("hotelsToShow.map")
    expect(gridMarker).toBeGreaterThan(-1)
    const hotelsHeader = hotelsSection.slice(0, gridMarker)
    const hotelsFooter = hotelsSection.slice(gridMarker)

    expect(hotelsHeader).toContain('href="/hotels/makkah"')
    expect(hotelsHeader).toContain('href="/hotels/madinah"')
    expect(hotelsHeader).not.toContain('href="/ziyarat/makkah"')
    expect(hotelsHeader).not.toContain('href="/ziyarat/madinah"')

    expect(hotelsFooter).toContain("Planning Ziyarat too?")
    expect(hotelsFooter).toContain('href="/ziyarat/makkah"')
    expect(hotelsFooter).toContain('href="/ziyarat/madinah"')

    // Plain-English SEO-first copy replacements
    expect(homeSource).toContain("Upcoming Umrah Packages")
    expect(homeSource).toContain("Makkah, Madinah &amp; Popular Flight Routes")
    expect(homeSource).toContain("Airlines &amp; Flight Partners")
    expect(homeSource).toContain("Featured Makkah &amp; Madinah Hotels")
    expect(homeSource).toContain("All Umrah &amp; Hajj FAQs")
    expect(homeSource).not.toContain("Haramain Sanctuaries")
    expect(homeSource).not.toContain("5-pillar")
    expect(homeSource).not.toContain("scholar-led Ziyarat convenience")
    expect(homeSource).not.toContain("Categorized Umrah")

    // Preserved locked assertions
    expect(homeSource).toContain("Booking Takes Three Steps")
    expect(homeSource).toMatch(/Licensed\s+Lahore\s+Agency/)
    expect(homeSource).toContain("Before You Book")
    const faqSection = homeSource.slice(homeSource.indexOf('id="faq"'))
    expect(faqSection).toContain("lg:items-start")
    expect(faqSection).toContain("lg:sticky lg:top-24")
    expect(homeSource).toContain("Tailored step-by-step")
    expect(homeSource).toContain("Maktab guidance")
    expect(homeSource).toContain("opacity-10")

    // Track page leaked jargon removed while keeping heading
    const trackSource = readWebFile("app/(public)/track/page.tsx")
    expect(trackSource).not.toContain("E.164")
    expect(trackSource).toContain("Track Your Booking Dossier")

    // Seed hero slides aligned
    const seedSource = readWebFile("db/seed.ts")
    expect(seedSource).toContain('title: "Umrah Packages from Pakistan"')
    expect(seedSource).toContain(
      'title: "Hotels Near Masjid al-Haram & Masjid an-Nabawi"'
    )
    expect(seedSource).toContain(
      'title: "Group Flights, Umrah Visas & Hajj 2027"'
    )
  })

  it("renders StatusTracker as a two-tone petrol/white anchor on / with unified neutral dossier styling and plain copy (covers: AC-4, AC-5)", () => {
    const trackerSource = readWebFile("components/public/status-tracker.tsx")
    expect(trackerSource).not.toContain("E.164")
    expect(trackerSource).not.toContain("Being Computed")
    expect(trackerSource).not.toContain("Senior Quoting Director")
    expect(trackerSource).not.toContain("wholesale ticketing desk")
    expect(trackerSource).not.toContain("border-2 border-gold-border bg-status-success-bg")
    expect(trackerSource).not.toContain("border-2 border-gold")
    expect(trackerSource).not.toContain("bg-accent/60")
    expect(trackerSource).not.toContain("transition-all")
    expect(trackerSource).not.toContain("dark:")

    const homeTrackerHtml = renderToStaticMarkup(<StatusTracker />)
    expect(homeTrackerHtml).toContain('id="track-status"')
    expect(homeTrackerHtml).toContain('id="tracker-ref"')
    expect(homeTrackerHtml).toContain('id="tracker-phone"')
    expect(homeTrackerHtml).toContain("Track Application Status")
    expect(homeTrackerHtml).toContain("Track Your Booking &amp; Quote")
    expect(homeTrackerHtml).toContain("bg-primary")
    expect(homeTrackerHtml).toContain("rounded-3xl")
    expect(homeTrackerHtml).toContain("max-w-7xl")
    expect(homeTrackerHtml).not.toContain("E.164")

    const standaloneHtml = renderToStaticMarkup(
      <StatusTracker variant="standalone" />
    )
    expect(standaloneHtml).toContain("Lookup Reference &amp; Phone")
    expect(standaloneHtml).toContain("Track Application Status")
    expect(standaloneHtml).not.toContain("E.164")
  })
})
