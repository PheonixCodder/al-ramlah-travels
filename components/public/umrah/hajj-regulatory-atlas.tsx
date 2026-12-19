"use client"

import * as React from "react"
import { useEffect, useState } from "react"
import NextImage, { type ImageProps } from "next/image"
import { Globe2, ShieldCheck, Tent } from "lucide-react"
import { MotionPillIndicator } from "@/components/motion"
import { ArabicText } from "@/components/public/arabic-text"
import {
  ResponsiveDataCell,
  ResponsiveDataTable,
  ResponsiveTableBody,
  ResponsiveTableHead,
  ResponsiveTableHeader,
  ResponsiveTableRow,
} from "@/components/public/responsive-data-table"
import type { PublicHajjPackageDto } from "@/lib/seo/public-queries"
import { cn } from "@/lib/utils"

type AtlasTabKey = "zones" | "pathways" | "mora"

const Image = (
  typeof NextImage === "object" &&
  NextImage !== null &&
  "default" in NextImage &&
  (NextImage as { default?: React.ComponentType<ImageProps> }).default
    ? (NextImage as { default: React.ComponentType<ImageProps> }).default
    : NextImage
) as React.ComponentType<ImageProps>

const MANASIK_ROUTE_STAGES: ReadonlyArray<{
  step: string
  dayLabel: string
  place: string
  arabicPlace: string
  summary: string
  imageSrc: string | null
  imageAlt: string
}> = [
  {
    step: "01",
    dayLabel: "8 Dhul Hijjah",
    place: "Mina Tent City",
    arabicPlace: "منى",
    summary: "Tarwiyah night & 5 prayers inside your Maktab camp.",
    imageSrc: "/hajj/mina-tent-city.webp",
    imageAlt: "White air-conditioned tent valley across Mina",
  },
  {
    step: "02",
    dayLabel: "9 Dhul Hijjah",
    place: "Plain of Arafat",
    arabicPlace: "عرفات",
    summary: "Wuquf prayer & Dua from Zuhr until Maghrib sunset.",
    imageSrc: "/ziyarat/mashair-arafat.webp",
    imageAlt: "Mount Arafat and pilgrims gathered on the plain",
  },
  {
    step: "03",
    dayLabel: "Night 9–10",
    place: "Muzdalifah",
    arabicPlace: "مزدلفة",
    summary: "Maghrib + Isha combined under open sky & pebble collection.",
    imageSrc: null,
    imageAlt: "Muzdalifah open night stay diagram",
  },
  {
    step: "04",
    dayLabel: "10–12 Dhul Hijjah",
    place: "Jamarat & Tawaf",
    arabicPlace: "الجمرات",
    summary: "Rami stoning, Qurbani, Halq & Tawaf al-Ifadah in Makkah.",
    imageSrc: "/hajj/jamarat-mashair.webp",
    imageAlt: "Multi-level Jamarat Bridge walkways in Mina",
  },
  {
    step: "05",
    dayLabel: "Pre or Post Hajj",
    place: "Madinah Stay",
    arabicPlace: "المدينة المنورة",
    summary: "Peaceful prayers at Masjid an-Nabawi & Rawdah visits.",
    imageSrc: "/brand/madinah-nabawi.webp",
    imageAlt: "Masjid an-Nabawi courtyard and Green Dome in Madinah",
  },
] as const

function MuzdalifahDiagramVisual(): React.ReactElement {
  return (
    <div className="relative flex h-full w-full items-center justify-center bg-primary text-primary-foreground">
      <svg
        viewBox="0 0 240 150"
        fill="none"
        className="h-full w-full"
        aria-hidden="true"
      >
        <rect width="240" height="150" fill="currentColor" />
        <path
          d="M0 108 Q65 92 125 104 T240 96 L240 150 L0 150 Z"
          className="fill-sidebar-accent"
        />
        <path
          d="M0 120 Q80 112 160 122 T240 116 L240 150 L0 150 Z"
          className="fill-primary-hover"
        />
        <path
          d="M174 32 A18 18 0 1 0 194 56 A14 14 0 1 1 174 32 Z"
          className="fill-gold"
        />
        <circle cx="52" cy="36" r="2" className="fill-gold" />
        <circle cx="94" cy="24" r="1.5" className="fill-gold/80" />
        <circle cx="132" cy="42" r="2" className="fill-gold/70" />
        <circle cx="72" cy="58" r="1.5" className="fill-gold/60" />
        <circle cx="88" cy="118" r="4" className="fill-gold/90" />
        <circle cx="101" cy="122" r="3" className="fill-gold/75" />
        <circle cx="113" cy="116" r="3.5" className="fill-gold/85" />
        <circle cx="126" cy="121" r="3" className="fill-gold/70" />
        <circle cx="138" cy="118" r="4" className="fill-gold/90" />
        <circle cx="151" cy="123" r="3" className="fill-gold/75" />
        <circle cx="163" cy="117" r="3.5" className="fill-gold/85" />
      </svg>
    </div>
  )
}

const ATLAS_TABS: ReadonlyArray<{
  key: AtlasTabKey
  label: string
  tabId: string
  panelId: string
}> = [
  {
    key: "zones",
    label: "Mina Camp Zones",
    tabId: "hajj-atlas-tab-zones",
    panelId: "hajj-atlas-panel-zones",
  },
  {
    key: "pathways",
    label: "Pakistan MoRA vs Overseas Nusuk",
    tabId: "hajj-atlas-tab-pathways",
    panelId: "hajj-atlas-panel-pathways",
  },
  {
    key: "mora",
    label: "1Link Payment Safety",
    tabId: "hajj-atlas-tab-mora",
    panelId: "hajj-atlas-panel-mora",
  },
]

const CLEAN_MAKTAB_ZONES = [
  {
    zone: "Maktab A+",
    camp: "Air-conditioned gypsum suites with private washrooms.",
    walk: "250m to 600m to Jamarat (closest zone).",
    hotelPlan: "Stay in 5-star Haram courtyard hotels all Hajj.",
    transit: "Mashair Metro or VIP coach.",
  },
  {
    zone: "Maktab A",
    camp: "Upgraded air-conditioned tents with sofa-cum-beds.",
    walk: "600m to 1,100m via direct tunnel.",
    hotelPlan: "5-star hotels plus executive Aziziya stay during Manasik.",
    transit: "Mashair Metro or Maktab A shuttle.",
  },
  {
    zone: "Maktab B",
    camp: "Standard air-conditioned tents with hot buffet meals.",
    walk: "1.2 km to 2.2 km shaded walkways.",
    hotelPlan: "Walkable Makkah & Madinah hotels plus Aziziya base.",
    transit: "Official Maktab B loop buses.",
  },
  {
    zone: "Maktab C",
    camp: "Standard Ministry tents in Muaisim / outer Mina.",
    walk: "2.5 km to 3.8 km shaded tunnels.",
    hotelPlan: "Long-stay Aziziya residence with 24/7 Haram shuttle.",
    transit: "Scheduled Maktab C group buses.",
  },
] as const

const CLEAN_PATHWAY_ROWS = [
  {
    topic: "Who Applies",
    gov: "Pakistani passport holders inside Pakistan.",
    hgo: "Pakistani passport & NICOP holders via enrolled HGOs.",
    nusuk: "UK, US, Canada, EU & Australia passport holders.",
  },
  {
    topic: "How Seats Open",
    gov: "MoRA ballot via designated Pakistani banks.",
    hgo: "Annual HGO cluster quotas approved by MoRA.",
    nusuk: "Direct digital booking on Nusuk Hajj portal.",
  },
  {
    topic: "Package Choice",
    gov: "Fixed 20 to 25 day short or 38 to 42 day long packages.",
    hgo: "Choose Maktab A+ to C and Double, Triple, or Quad rooms.",
    nusuk: "Tiered A+ to C packages with foreign gateway flights.",
  },
  {
    topic: "How We Help",
    gov: "Document prep, Saudi Visa Bio, and post-Hajj Umrah.",
    hgo: "Free priority list, Maktab guidance, and Lahore briefings.",
    nusuk: "Match hotel dates so overseas families reunite with parents.",
  },
] as const

const CLEAN_MORA_STEPS = [
  {
    step: "01",
    title: "Official Intent Registration",
    tag: "hajj.mora.gov.pk",
    detail:
      "Register initial Hajj intent on the official MoRA portal or Pak Hajj App with zero registration fee.",
  },
  {
    step: "02",
    title: "Pay Only via 1Link / PSID",
    tag: "1Link / PSID",
    detail:
      "Confirmed Hajj dues flow strictly through official 1Link PSID bank slips tied to your MoRA record.",
  },
  {
    step: "03",
    title: "Passport Valid Through Nov 2027+",
    tag: "Nov 2027+ Validity",
    detail:
      "Use CNIC or NICOP for initial intent, then submit a passport valid through November 2027 for confirmation.",
  },
] as const

const CLEAN_CAMP_COMPARISON = [
  {
    feature: "Mina Tents",
    vip: "Gypsum suites & upgraded A/C tents with private washrooms.",
    standard: "Standard Ministry air-conditioned tents in Mina & Muaisim.",
  },
  {
    feature: "Jamarat Walk",
    vip: "Closest 250m to 1,100m pedestrian approach with Metro access.",
    standard: "1.2 km to 3.8 km shaded corridors paired with group coaches.",
  },
  {
    feature: "Sleeping Setup",
    vip: "Orthopedic sofa-cum-beds with spacious aisle space.",
    standard: "Gender-segregated camp beds or mats arranged by group.",
  },
  {
    feature: "Meals & Tea",
    vip: "Expanded buffet meals plus 24-hour tea, coffee, and chilled water.",
    standard: "Three daily hot Pakistani meals with tea and bottled water.",
  },
] as const

export interface HajjRegulatoryAtlasProps {
  packages: ReadonlyArray<PublicHajjPackageDto>
}

export function HajjRegulatoryAtlas({
  packages,
}: HajjRegulatoryAtlasProps): React.ReactElement {
  const [activeTab, setActiveTab] = useState<AtlasTabKey>("zones")

  useEffect(() => {
    function syncFromHash(hash: string) {
      if (hash === "#mora-hajj-policy") {
        setActiveTab("mora")
      } else if (hash === "#maktab-zone-comparison") {
        setActiveTab("zones")
      }
    }

    syncFromHash(window.location.hash)

    function handleHashChange() {
      syncFromHash(window.location.hash)
    }

    function handleDocumentClick(event: MouseEvent) {
      const target = event.target
      if (!(target instanceof Element)) return
      const anchor = target.closest(
        'a[href="#maktab-zone-comparison"], a[href="#mora-hajj-policy"]'
      )
      if (!anchor) return
      const href = anchor.getAttribute("href")
      if (!href) return
      syncFromHash(href)
      const targetId = href.slice(1)
      window.requestAnimationFrame(() => {
        document.getElementById(targetId)?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        })
      })
    }

    window.addEventListener("hashchange", handleHashChange)
    document.addEventListener("click", handleDocumentClick)
    return () => {
      window.removeEventListener("hashchange", handleHashChange)
      document.removeEventListener("click", handleDocumentClick)
    }
  }, [])

  return (
    <section
      aria-labelledby="hajj-regulatory-atlas-heading"
      data-package-count={packages.length}
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
    >
      <div className="mb-6 flex max-w-2xl flex-col gap-1.5">
        <h2
          id="hajj-regulatory-atlas-heading"
          className="font-heading text-xl font-bold tracking-[-0.02em] text-primary sm:text-2xl"
        >
          Hajj 2027 Planning Reference
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Compare Mina camp zones (<ArabicText>مشعر منى</ArabicText>), Pakistan
          vs overseas application channels, and 1Link payment rules.
        </p>
      </div>

      {/* Visual 5-Day Manasik & Mashair Route Strip */}
      <div
        aria-label="5-Day Manasik and Mashair Route Overview"
        className="mb-6 flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-heading text-base font-bold text-primary sm:text-lg">
              5-Day Manasik &amp; Mashair Route
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Where each Maktab camp, Mashair train stop, and Madinah stay fits
              across Dhul Hijjah.
            </p>
          </div>
          <ArabicText className="text-sm font-semibold text-gold-text">
            مناسك الحج والمشاعر
          </ArabicText>
        </div>

        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {MANASIK_ROUTE_STAGES.map((stage) => (
            <li
              key={stage.step}
              className="flex flex-col overflow-hidden rounded-xl border border-border bg-background"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-secondary">
                {stage.imageSrc ? (
                  <Image
                    src={stage.imageSrc}
                    alt={stage.imageAlt}
                    fill
                    sizes="(min-width: 1024px) 18vw, (min-width: 640px) 46vw, 92vw"
                    className="object-cover"
                  />
                ) : (
                  <MuzdalifahDiagramVisual />
                )}
                <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-1.5">
                  <span className="rounded-full bg-background/95 px-2 py-0.5 font-mono text-xs font-bold text-primary tabular-nums">
                    {stage.step}
                  </span>
                  <span className="rounded-full bg-background/95 px-2.5 py-0.5 text-xs font-semibold text-primary">
                    {stage.dayLabel}
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-1 p-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-bold text-primary">
                    {stage.place}
                  </span>
                  <ArabicText className="text-xs font-semibold text-gold-text">
                    {stage.arabicPlace}
                  </ArabicText>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {stage.summary}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="border-b border-border bg-secondary/35 p-3 sm:p-4">
          <div
            role="tablist"
            aria-label="Hajj 2027 regulatory and camp reference tabs"
            className="grid grid-cols-1 gap-1.5 rounded-xl border border-border bg-background p-1 md:grid-cols-3"
          >
            {ATLAS_TABS.map((tab) => {
              const isActive = activeTab === tab.key
              return (
                <button
                  key={tab.key}
                  id={tab.tabId}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={tab.panelId}
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    "relative inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2 text-center text-sm font-semibold transition-colors active:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none",
                    isActive
                      ? "text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  )}
                >
                  {isActive && (
                    <MotionPillIndicator
                      layoutId="hajj-atlas-tab-pill"
                      className="absolute inset-0 rounded-lg bg-primary"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-2">
                    {tab.key === "zones" && (
                      <Tent
                        className={cn(
                          "size-4 shrink-0",
                          isActive ? "text-gold" : "text-gold-text"
                        )}
                        aria-hidden="true"
                      />
                    )}
                    {tab.key === "pathways" && (
                      <Globe2
                        className={cn(
                          "size-4 shrink-0",
                          isActive ? "text-gold" : "text-gold-text"
                        )}
                        aria-hidden="true"
                      />
                    )}
                    {tab.key === "mora" && (
                      <ShieldCheck
                        className={cn(
                          "size-4 shrink-0",
                          isActive ? "text-gold" : "text-gold-text"
                        )}
                        aria-hidden="true"
                      />
                    )}
                    <span>{tab.label}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Tab 1: Mina Camp Zones (`#maktab-zone-comparison`, always mounted for SEO) */}
        <div
          id="hajj-atlas-panel-zones"
          role="tabpanel"
          aria-labelledby="hajj-atlas-tab-zones"
          className={cn(activeTab !== "zones" && "hidden")}
        >
          <div id="maktab-zone-comparison" className="scroll-mt-24">
            <ResponsiveDataTable
              className="md:min-w-[680px] lg:min-w-0"
              caption="Comparison of Maktab A+, A, B, and C Mina camp standards, Jamarat walking distance, hotel plan, and transit"
            >
              <ResponsiveTableHeader className="bg-secondary/45">
                <ResponsiveTableRow className="border-border hover:bg-secondary/45">
                  <ResponsiveTableHead className="text-xs font-semibold md:py-3.5 md:pl-6">
                    Maktab
                  </ResponsiveTableHead>
                  <ResponsiveTableHead className="text-xs font-semibold md:py-3.5">
                    Mina Camp
                  </ResponsiveTableHead>
                  <ResponsiveTableHead className="text-xs font-semibold md:py-3.5">
                    Jamarat Walk
                  </ResponsiveTableHead>
                  <ResponsiveTableHead className="text-xs font-semibold md:py-3.5">
                    Hotel Plan
                  </ResponsiveTableHead>
                  <ResponsiveTableHead className="text-xs font-semibold md:py-3.5 md:pr-6">
                    Mashair Transit
                  </ResponsiveTableHead>
                </ResponsiveTableRow>
              </ResponsiveTableHeader>
              <ResponsiveTableBody>
                {CLEAN_MAKTAB_ZONES.map((row) => (
                  <ResponsiveTableRow
                    key={row.zone}
                    className="border-border align-top hover:bg-secondary/25"
                  >
                    <ResponsiveDataCell
                      isRowHeader
                      className="text-sm font-bold text-primary md:py-4 md:pl-6"
                    >
                      {row.zone}
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Mina Camp"
                      mobileLayout="stacked"
                      className="md:py-4"
                      valueClassName="text-sm leading-relaxed text-foreground"
                    >
                      {row.camp}
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Jamarat Walk"
                      mobileLayout="stacked"
                      className="md:py-4"
                      valueClassName="text-sm leading-relaxed text-foreground tabular-nums"
                    >
                      {row.walk}
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Hotel Plan"
                      mobileLayout="stacked"
                      className="md:py-4"
                      valueClassName="text-sm leading-relaxed text-foreground"
                    >
                      {row.hotelPlan}
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Mashair Transit"
                      mobileLayout="stacked"
                      className="md:py-4 md:pr-6"
                      valueClassName="text-sm leading-relaxed text-muted-foreground"
                    >
                      {row.transit}
                    </ResponsiveDataCell>
                  </ResponsiveTableRow>
                ))}
              </ResponsiveTableBody>
            </ResponsiveDataTable>
          </div>
        </div>

        {/* Tab 2: Pakistan MoRA vs Overseas Nusuk (always mounted for SEO) */}
        <div
          id="hajj-atlas-panel-pathways"
          role="tabpanel"
          aria-labelledby="hajj-atlas-tab-pathways"
          className={cn(activeTab !== "pathways" && "hidden")}
        >
          <ResponsiveDataTable
            className="md:min-w-[680px] lg:min-w-0"
            caption="Comparison of Hajj 2027 channels across Pakistan MoRA Scheme, Private HGO quota, and Overseas Nusuk Hajj"
          >
            <ResponsiveTableHeader className="bg-secondary/45">
              <ResponsiveTableRow className="border-border hover:bg-secondary/45">
                <ResponsiveTableHead className="text-xs font-semibold md:py-3.5 md:pl-6">
                  Topic
                </ResponsiveTableHead>
                <ResponsiveTableHead className="text-xs font-semibold md:py-3.5">
                  Pakistan Gov (MoRA)
                </ResponsiveTableHead>
                <ResponsiveTableHead className="text-xs font-semibold md:py-3.5">
                  Private HGO Quota
                </ResponsiveTableHead>
                <ResponsiveTableHead className="text-xs font-semibold md:py-3.5 md:pr-6">
                  Overseas (Nusuk Hajj)
                </ResponsiveTableHead>
              </ResponsiveTableRow>
            </ResponsiveTableHeader>
            <ResponsiveTableBody>
              {CLEAN_PATHWAY_ROWS.map((row) => (
                <ResponsiveTableRow
                  key={row.topic}
                  className="border-border align-top hover:bg-secondary/25"
                >
                  <ResponsiveDataCell
                    isRowHeader
                    className="text-sm font-bold text-primary md:py-4 md:pl-6"
                  >
                    {row.topic}
                  </ResponsiveDataCell>
                  <ResponsiveDataCell
                    label="Pakistan Gov (MoRA)"
                    mobileLayout="stacked"
                    className="md:py-4"
                    valueClassName="text-sm leading-relaxed text-foreground"
                  >
                    {row.gov}
                  </ResponsiveDataCell>
                  <ResponsiveDataCell
                    label="Private HGO Quota"
                    mobileLayout="stacked"
                    className="md:py-4"
                    valueClassName="text-sm leading-relaxed text-foreground"
                  >
                    {row.hgo}
                  </ResponsiveDataCell>
                  <ResponsiveDataCell
                    label="Overseas (Nusuk Hajj)"
                    mobileLayout="stacked"
                    className="md:py-4 md:pr-6"
                    valueClassName="text-sm leading-relaxed text-foreground"
                  >
                    {row.nusuk}
                  </ResponsiveDataCell>
                </ResponsiveTableRow>
              ))}
            </ResponsiveTableBody>
          </ResponsiveDataTable>
        </div>

        {/* Tab 3: 1Link Payment Safety (`#mora-hajj-policy`, always mounted for SEO) */}
        <div
          id="hajj-atlas-panel-mora"
          role="tabpanel"
          aria-labelledby="hajj-atlas-tab-mora"
          className={cn(activeTab !== "mora" && "hidden")}
        >
          <div
            id="mora-hajj-policy"
            className="grid grid-cols-1 items-start gap-6 p-5 sm:p-6 lg:grid-cols-12"
          >
            <ol className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-background lg:col-span-6">
              {CLEAN_MORA_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="flex items-start gap-3.5 px-4 py-4"
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-xs font-bold text-primary tabular-nums">
                    {item.step}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-primary">
                        {item.title}
                      </h3>
                      <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold text-gold-text">
                        {item.tag}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-background lg:col-span-6">
              <ResponsiveDataTable
                className="md:min-w-[420px] lg:min-w-0"
                caption="Summary comparison of Category A / VIP and Category B & C camp amenities"
              >
                <ResponsiveTableHeader className="bg-secondary/45">
                  <ResponsiveTableRow className="border-border hover:bg-secondary/45">
                    <ResponsiveTableHead className="text-xs font-semibold">
                      Camp Feature
                    </ResponsiveTableHead>
                    <ResponsiveTableHead className="text-xs font-semibold">
                      Category A / VIP
                    </ResponsiveTableHead>
                    <ResponsiveTableHead className="text-xs font-semibold">
                      Category B &amp; C
                    </ResponsiveTableHead>
                  </ResponsiveTableRow>
                </ResponsiveTableHeader>
                <ResponsiveTableBody>
                  {CLEAN_CAMP_COMPARISON.map((row) => (
                    <ResponsiveTableRow
                      key={row.feature}
                      className="border-border align-top hover:bg-secondary/25"
                    >
                      <ResponsiveDataCell
                        isRowHeader
                        className="text-sm font-bold text-primary"
                      >
                        {row.feature}
                      </ResponsiveDataCell>
                      <ResponsiveDataCell
                        label="Category A / VIP"
                        mobileLayout="stacked"
                        valueClassName="text-sm leading-relaxed text-foreground"
                      >
                        {row.vip}
                      </ResponsiveDataCell>
                      <ResponsiveDataCell
                        label="Category B & C"
                        mobileLayout="stacked"
                        valueClassName="text-sm leading-relaxed text-muted-foreground"
                      >
                        {row.standard}
                      </ResponsiveDataCell>
                    </ResponsiveTableRow>
                  ))}
                </ResponsiveTableBody>
              </ResponsiveDataTable>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
