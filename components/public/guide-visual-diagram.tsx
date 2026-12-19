import * as React from "react"
import NextImage, { type ImageProps } from "next/image"
import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  Clock,
  Plane,
  ShieldCheck,
  Sparkles,
  TrainFront,
  Users,
} from "lucide-react"
import { AirlineLogo } from "@/components/public/airline-logo"
import type { GuideDiagramKind } from "@/lib/domain/guides-media"

const Image = (
  typeof NextImage === "object" &&
  NextImage !== null &&
  "default" in NextImage &&
  (NextImage as { default?: React.ComponentType<ImageProps> }).default
    ? (NextImage as { default: React.ComponentType<ImageProps> }).default
    : NextImage
) as React.ComponentType<ImageProps>

export interface GuideVisualDiagramProps {
  diagramKind: GuideDiagramKind
  guideTitle: string
}

interface DiagramMeta {
  title: string
  subtitle: string
  tag: string
}

const DIAGRAM_META: Readonly<Record<GuideDiagramKind, DiagramMeta>> = {
  split_itinerary_15d: {
    title: "15-Day Lahore Umrah Route & Night Split",
    subtitle:
      "Four operational phases across 14 Saudi hotel nights with mandatory Jeddah arrival for Makkah-first groups.",
    tag: "7 Makkah + 7 Madinah",
  },
  split_itinerary_21d: {
    title: "21-Day Economy Saver Timeline & Budget Levers",
    subtitle:
      "How 20 Saudi hotel nights amortize fixed airfare and visa tariffs while keeping Friday prayers balanced.",
    tag: "20-Night Value Split",
  },
  visa_bio_steps: {
    title: "Saudi Visa Bio Smartphone Enrollment Sequence",
    subtitle:
      "Four camera and NFC checkpoints completed at home before MOFA e-visa issuance.",
    tag: "4-Step Biometric Flow",
  },
  nusuk_rawdah_gates: {
    title: "Masjid an-Nabawi Courtyard Gates & Nusuk Windows",
    subtitle:
      "Gate separation and instant permit release windows inside Al-Masjid an-Nabawi.",
    tag: "Gate 25 vs Gate 37",
  },
  wheelchair_corridors: {
    title: "Senior Mobility & Step-Free Haram Access Corridors",
    subtitle:
      "Level approach routes, mezzanine Tawaf/Sa'i scooters, and wide-door curbside drop-off.",
    tag: "Zero-Step Priority",
  },
  family_bed_seat_math: {
    title: "Family Bed, Coach Seat & Infant Tariff Matrix",
    subtitle:
      "How Saudi hotel occupancy and transport operators count adults, children, and infants under two.",
    tag: "Room & Seat Accounting",
  },
  walking_vs_shuttle_rings: {
    title: "Haram Proximity Bands & Prayer Turnaround Time",
    subtitle:
      "Comparing clock-tower frontage against flat pedestrian walks and 24/7 shuttle properties.",
    tag: "Door-to-Carpet Bands",
  },
  train_vs_gmc_comparison: {
    title: "Haramain High-Speed Rail vs Private GMC & Staria",
    subtitle:
      "Direct visual trade-off between 300 km/h station transfers and hotel door-to-door family SUVs.",
    tag: "Intercity Transit Choice",
  },
  direct_vs_connecting_carriers: {
    title: "Lahore (LHE) Carrier Comparison: Non-Stop vs 1-Stop",
    subtitle:
      "Flight duration, baggage allowance, and Zamzam check-in handling across primary Saudi and Gulf carriers.",
    tag: "Carrier Matrix",
  },
  airborne_miqat_path: {
    title: "Airborne Miqat & Ihram Protocol: JED vs MED Arrival",
    subtitle:
      "Where Niyyah and Talbiyah happen in the air for Makkah-first flights versus land entry from Madinah.",
    tag: "Miqat Flight Schematic",
  },
  group_vs_custom_pillars: {
    title: "Fixed Group Batch vs 5-Pillar Custom Umrah",
    subtitle:
      "Side-by-side comparison of bundled PKR group departures and tailored family itineraries.",
    tag: "Booking Architecture",
  },
  nusuk_brn_checklist: {
    title: "MOFA & Nusuk BRN Compliance Gate",
    subtitle:
      "Three mandatory reservation anchors verified before Saudi e-visa QR issuance.",
    tag: "3-Pillar Visa Gate",
  },
  seasonal_calendar_bands: {
    title: "Haramain Seasonal Weather & Crowd Matrix",
    subtitle:
      "How Hijri months shift Makkah daytime temperatures, courtyard density, and room demand.",
    tag: "4-Season Calendar",
  },
  diaspora_hub_convergence: {
    title: "Overseas Diaspora & Pakistan Family Convergence",
    subtitle:
      "Synchronizing UK, North America, and UAE arrivals with Lahore or Islamabad parents into one Haram stay.",
    tag: "Multi-Origin Sync",
  },
  agency_verification_shield: {
    title: "4-Check Lahore Umrah Agency Verification Scorecard",
    subtitle:
      "Essential credentials and document checks before transferring PKR booking deposits.",
    tag: "Pilgrim Protection",
  },
}

interface StageItem {
  step: string
  title: string
  detail: string
  meta: string
  imageSrc?: string
  imageAlt?: string
}

const ITINERARY_15D_STAGES: readonly StageItem[] = [
  {
    step: "Phase 01",
    title: "Day 1: LHE to Jeddah (JED)",
    detail: "Board in Ihram; cross airborne Miqat ~35 min before touchdown.",
    meta: "75 min JED to Makkah",
  },
  {
    step: "Phase 02",
    title: "Days 1 to 7: Makkah Stay",
    detail: "Perform Umrah Tawaf & Sa'i, Jumuah at Haram, and Makkah Ziyarat.",
    meta: "7 Nights Hotel",
    imageSrc: "/brand/makkah-haram.webp",
    imageAlt: "Masjid al-Haram courtyard in Makkah",
  },
  {
    step: "Phase 03",
    title: "Day 8: Haramain Transfer",
    detail:
      "Check out 12:00 PM AST; travel north via 300 km/h rail or private SUV.",
    meta: "2h 20m Rail / 4.5h Road",
    imageSrc: "/fleet/haramain-high-speed-train.webp",
    imageAlt: "Haramain High-Speed Train linking Makkah and Madinah",
  },
  {
    step: "Phase 04",
    title: "Days 8 to 15: Madinah & Home",
    detail:
      "7 nights near Masjid an-Nabawi, Rawdah permit, return MED or JED to LHE.",
    meta: "7 Nights + 5L Zamzam",
    imageSrc: "/brand/madinah-nabawi.webp",
    imageAlt: "Green Dome courtyard of Masjid an-Nabawi in Madinah",
  },
]

const ITINERARY_21D_STAGES: readonly StageItem[] = [
  {
    step: "Days 1 to 11",
    title: "11 Nights Makkah Base",
    detail:
      "Longer Makkah stay lowers nightly room rates on shuttle or mid-ring hotels.",
    meta: "2 Makkah Fridays",
  },
  {
    step: "Day 12",
    title: "Hijrah Highway Shift",
    detail:
      "Afternoon coach or private family MPV along the 450 km Makkah-Madinah corridor.",
    meta: "4.5 to 5 hrs Road",
  },
  {
    step: "Days 12 to 20",
    title: "9 Nights Madinah Markaziyah",
    detail: "Unhurried Quba, Uhud, and Rawdah visits across nine calm nights.",
    meta: "1 Madinah Friday",
  },
  {
    step: "Day 21",
    title: "Return to Pakistan",
    detail:
      "Morning airport transfer to MED or JED with Zamzam counter check-in.",
    meta: "20 Nights Total",
  },
]

const BUDGET_21D_BARS: ReadonlyArray<{
  label: string
  share: string
  widthClass: string
  note: string
}> = [
  {
    label: "Return Airfare (LHE)",
    share: "42%",
    widthClass: "w-[42%]",
    note: "Fixed regardless of 15d vs 21d stay",
  },
  {
    label: "Makkah 11-Night Hotel",
    share: "26%",
    widthClass: "w-[26%]",
    note: "Sharing/Quad rate optimizes cost per night",
  },
  {
    label: "Madinah 9-Night Hotel",
    share: "20%",
    widthClass: "w-[20%]",
    note: "Markaziyah walking value",
  },
  {
    label: "Visa, Insurance & Ground",
    share: "12%",
    widthClass: "w-[12%]",
    note: "Single visa covers up to 30 KSA days",
  },
]

const VISA_BIO_STEPS: readonly StageItem[] = [
  {
    step: "Step 01",
    title: "MRZ Passport Scan",
    detail:
      "Photograph the machine-readable bottom lines under bright, shadow-free indoor light.",
    meta: "Flat dark table",
  },
  {
    step: "Step 02",
    title: "NFC Chip Read",
    detail:
      "Hold Pakistani biometric passport cover flat against the top back of your phone.",
    meta: "Wait 5s steady",
  },
  {
    step: "Step 03",
    title: "Matte Wall Selfie",
    detail:
      "Neutral expression against a plain white or off-white wall; remove glasses.",
    meta: "No shadows",
  },
  {
    step: "Step 04",
    title: "10-Finger Scan",
    detail:
      "4 left fingers, 4 right fingers, then 2 thumbs in front of a dark background.",
    meta: "4+4+2 Capture",
  },
]

const WHEELCHAIR_ITEMS: ReadonlyArray<{
  zone: string
  heading: string
  metric: string
  detail: string
}> = [
  {
    zone: "Makkah Piazza",
    heading: "0 to 250m Flat Approach",
    metric: "Step-Free Marble",
    detail:
      "Clock Tower, Jabal Omar lower escalators, and Shubaikah plaza avoid steep uphill climbs.",
  },
  {
    zone: "Tawaf & Sa'i",
    heading: "Mezzanine Electric Scooters",
    metric: "Dedicated Track",
    detail:
      "Official single and two-seat mobility carts operate on the smooth upper Tawaf and Safa-Marwah mezzanine.",
  },
  {
    zone: "Madinah Gates",
    heading: "Markaziyah Curbside Drop",
    metric: "Direct Wheelchair Access",
    detail:
      "Northern and Southern Markaziyah gates open onto flat shaded marble with minimal push distance.",
  },
]

const WALKING_RINGS: ReadonlyArray<{
  band: string
  distance: string
  turnaround: string
  barWidth: string
  fit: string
}> = [
  {
    band: "Ring 01: Courtyard Frontage",
    distance: "0 to 150 m",
    turnaround: "3 to 6 min door to carpet",
    barWidth: "w-[22%]",
    fit: "Best for elderly parents, strollers, and returning between every Salah.",
  },
  {
    band: "Ring 02: Flat Pedestrian Belt",
    distance: "150 to 450 m",
    turnaround: "7 to 12 min door to carpet",
    barWidth: "w-[48%]",
    fit: "Balanced value on Ajyad, Ibrahim Al Khalil, and Central Markaziyah.",
  },
  {
    band: "Ring 03: 24/7 Shuttle Corridors",
    distance: "800 m+",
    turnaround: "18 to 35 min incl. bus wait",
    barWidth: "w-[85%]",
    fit: "Economy PKR savings for healthy adults outside peak Ramadan exit waves.",
  },
]

const DIRECT_CARRIERS: ReadonlyArray<{
  iata: string
  name: string
  time: string
  baggage: string
}> = [
  {
    iata: "SV",
    name: "Saudia",
    time: "~5h 10m Direct",
    baggage: "2x23 kg + 5L Zamzam",
  },
  {
    iata: "PK",
    name: "PIA",
    time: "~5h 15m Direct",
    baggage: "40 kg + 5L Zamzam",
  },
  {
    iata: "PA",
    name: "Airblue",
    time: "~5h 20m Direct",
    baggage: "30 kg + 5L Zamzam",
  },
  {
    iata: "PF",
    name: "AirSial",
    time: "~5h 25m Direct",
    baggage: "30 to 40 kg + Zamzam",
  },
  {
    iata: "9P",
    name: "Fly Jinnah",
    time: "~5h 20m Direct",
    baggage: "Tiered KG + Zamzam",
  },
]

const CONNECTING_CARRIERS: ReadonlyArray<{
  iata: string
  name: string
  hub: string
  note: string
}> = [
  {
    iata: "QR",
    name: "Qatar Airways",
    hub: "via Doha (DOH)",
    note: "8 to 11h total, full-service cabin",
  },
  {
    iata: "EK",
    name: "Emirates",
    hub: "via Dubai (DXB)",
    note: "8 to 12h total, Terminal 3 transit",
  },
  {
    iata: "FZ",
    name: "Flydubai",
    hub: "via Dubai (DXB)",
    note: "Frequent LHE departures, check meal/bag tier",
  },
  {
    iata: "GF",
    name: "Gulf Air",
    hub: "via Bahrain (BAH)",
    note: "Compact transit hub, competitive off-peak fares",
  },
  {
    iata: "OV",
    name: "SalamAir",
    hub: "via Muscat (MCT)",
    note: "Economy saver fares, verify baggage inclusion",
  },
]

const SEASONAL_BANDS: ReadonlyArray<{
  season: string
  months: string
  temp: string
  crowdLabel: string
  crowdWidth: string
  summary: string
}> = [
  {
    season: "Quiet Value",
    months: "Shawwal to Muharram",
    temp: "32 to 43 C",
    crowdLabel: "Low to Moderate",
    crowdWidth: "w-[35%]",
    summary:
      "Calmest Mataf floors and lowest 5-star courtyard room rates of the year.",
  },
  {
    season: "Winter Sweet Spot",
    months: "Rabi al-Thani to Jumada (Nov to Feb)",
    temp: "18 to 26 C",
    crowdLabel: "Balanced Peak",
    crowdWidth: "w-[62%]",
    summary:
      "Crisp mornings for Ziyarat and comfortable outdoor Tawaf for senior parents.",
  },
  {
    season: "Pre-Ramadan Surge",
    months: "Rajab & Shaban",
    temp: "24 to 33 C",
    crowdLabel: "High Demand",
    crowdWidth: "w-[80%]",
    summary:
      "Rising Pakistani school-break demand; lock LHE direct seats early.",
  },
  {
    season: "Ramadan Sacred Peak",
    months: "1st, 2nd & Last Ashra",
    temp: "28 to 37 C",
    crowdLabel: "Maximum Density",
    crowdWidth: "w-[98%]",
    summary:
      "Highest spiritual reward; Last Ashra requires months-ahead courtyard booking.",
  },
]

const VERIFICATION_CHECKS: readonly StageItem[] = [
  {
    step: "Check 01",
    title: "Physical Lahore Office",
    detail:
      "Verify street-level office hours, landline, and face-to-face family consultation.",
    meta: "Askari 10 Desk",
  },
  {
    step: "Check 02",
    title: "DTS & MoRA Inspection",
    detail:
      "Ask to inspect active Tourism Services & Ministry registration certificates on site.",
    meta: "Never Fabricated",
  },
  {
    step: "Check 03",
    title: "Itemized ART Worksheet",
    detail:
      "Confirm hotel nights, room occupancy, flight sector, and PKR total in writing.",
    meta: "Written Scope",
  },
  {
    step: "Check 04",
    title: "Airline PNR & Visa QR",
    detail:
      "Cross-check airline PNR on carrier portal and Saudi e-visa barcode via MOFA.",
    meta: "Independent Proof",
  },
]

function VisaBioSvg({ stepIndex }: { stepIndex: number }): React.ReactElement {
  return (
    <svg
      viewBox="0 0 64 44"
      className="h-10 w-14 shrink-0 text-primary"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="2"
        y="3"
        width="60"
        height="38"
        rx="6"
        className="fill-card stroke-border"
        strokeWidth="1.5"
      />
      {stepIndex === 0 ? (
        <>
          <rect
            x="8"
            y="9"
            width="16"
            height="16"
            rx="2"
            className="fill-secondary stroke-primary/40"
            strokeWidth="1.2"
          />
          <line
            x1="29"
            y1="12"
            x2="55"
            y2="12"
            className="stroke-primary/60"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="29"
            y1="18"
            x2="49"
            y2="18"
            className="stroke-muted-foreground/50"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="8"
            y1="31"
            x2="55"
            y2="31"
            className="stroke-gold-text"
            strokeWidth="2"
            strokeDasharray="3 2"
            strokeLinecap="round"
          />
          <line
            x1="8"
            y1="35"
            x2="55"
            y2="35"
            className="stroke-gold-text"
            strokeWidth="2"
            strokeDasharray="3 2"
            strokeLinecap="round"
          />
        </>
      ) : null}
      {stepIndex === 1 ? (
        <>
          <rect
            x="20"
            y="6"
            width="24"
            height="32"
            rx="4"
            className="fill-secondary stroke-primary"
            strokeWidth="1.5"
          />
          <circle
            cx="32"
            cy="22"
            r="5"
            className="stroke-gold-text"
            strokeWidth="1.5"
          />
          <path
            d="M32 13a9 9 0 0 1 9 9"
            className="stroke-gold-text"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M32 10a12 12 0 0 1 12 12"
            className="stroke-primary/50"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </>
      ) : null}
      {stepIndex === 2 ? (
        <>
          <rect
            x="21"
            y="6"
            width="22"
            height="32"
            rx="4"
            className="fill-secondary stroke-primary"
            strokeWidth="1.5"
          />
          <circle
            cx="32"
            cy="18"
            r="4.5"
            className="fill-card stroke-primary"
            strokeWidth="1.5"
          />
          <path
            d="M24 31c1.8-4 14.2-4 16 0"
            className="stroke-primary"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M25 11h3M36 11h3M25 33h3M36 33h3"
            className="stroke-gold-text"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </>
      ) : null}
      {stepIndex === 3 ? (
        <>
          <path
            d="M18 33V20M25 33V14M32 33V11M39 33V15M46 31V22"
            className="stroke-primary"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="32" cy="11" r="2" className="fill-gold" />
          <line
            x1="12"
            y1="24"
            x2="52"
            y2="24"
            className="stroke-gold-text"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
        </>
      ) : null}
    </svg>
  )
}

function DiagramBody({
  diagramKind,
}: {
  diagramKind: GuideDiagramKind
}): React.ReactElement {
  switch (diagramKind) {
    case "split_itinerary_15d":
      return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ITINERARY_15D_STAGES.map((stage) => (
            <div
              key={stage.step}
              className="flex flex-col overflow-hidden rounded-xl border border-border bg-background"
            >
              {stage.imageSrc ? (
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-secondary">
                  <Image
                    src={stage.imageSrc}
                    alt={stage.imageAlt ?? stage.title}
                    fill
                    sizes="(max-width: 1024px) 50vw, 220px"
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="flex aspect-[16/10] w-full items-center justify-center border-b border-border bg-secondary/70 px-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-primary tabular-nums">
                    <span>LHE</span>
                    <Plane
                      className="size-4 text-gold-text"
                      aria-hidden="true"
                    />
                    <span>JED</span>
                  </div>
                </div>
              )}
              <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-xs font-semibold text-gold-text tabular-nums">
                    {stage.step}
                  </span>
                  <p className="text-sm font-bold text-primary">
                    {stage.title}
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {stage.detail}
                  </p>
                </div>
                <span className="inline-flex w-fit rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs font-medium text-foreground tabular-nums">
                  {stage.meta}
                </span>
              </div>
            </div>
          ))}
        </div>
      )

    case "split_itinerary_21d":
      return (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {ITINERARY_21D_STAGES.map((stage) => (
              <div
                key={stage.step}
                className="flex flex-col justify-between gap-2 rounded-xl border border-border bg-background p-3.5"
              >
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-xs font-semibold text-gold-text tabular-nums">
                    {stage.step}
                  </span>
                  <p className="text-sm font-bold text-primary">
                    {stage.title}
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {stage.detail}
                  </p>
                </div>
                <span className="inline-flex w-fit rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs font-medium text-primary tabular-nums">
                  {stage.meta}
                </span>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background p-4">
            <p className="text-xs font-bold text-primary">
              Typical 21-Day Cost Driver Distribution (Amortized per Night)
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {BUDGET_21D_BARS.map((bar) => (
                <div key={bar.label} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-foreground">
                      {bar.label}
                    </span>
                    <span className="font-mono font-bold text-primary tabular-nums">
                      {bar.share}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className={`h-full rounded-full bg-primary ${bar.widthClass}`}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {bar.note}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )

    case "visa_bio_steps":
      return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {VISA_BIO_STEPS.map((item, idx) => (
            <div
              key={item.step}
              className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-gold-text tabular-nums">
                  {item.step}
                </span>
                <VisaBioSvg stepIndex={idx} />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-bold text-primary">{item.title}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {item.detail}
                </p>
              </div>
              <span className="inline-flex w-fit rounded-md border border-gold-border/60 bg-accent/50 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                {item.meta}
              </span>
            </div>
          ))}
        </div>
      )

    case "nusuk_rawdah_gates":
      return (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-gold-text">
                  Eastern Courtyard
                </span>
                <span className="rounded-full border border-gold-border bg-accent/60 px-2.5 py-0.5 text-xs font-bold text-primary tabular-nums">
                  Gate 25
                </span>
              </div>
              <p className="text-sm font-bold text-primary">
                Ladies Rawdah Entry Corridor
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Queue outside Eastern Piazza Gate 25 (Uthman ibn Affan side) 25
                minutes before your Nusuk QR slot. Morning and post-Isha shifts
                run strictly on female-only rosters.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-gold-text">
                  Southern Courtyard
                </span>
                <span className="rounded-full border border-primary/30 bg-secondary px-2.5 py-0.5 text-xs font-bold text-primary tabular-nums">
                  Gate 37
                </span>
              </div>
              <p className="text-sm font-bold text-primary">
                Mens Rawdah Entry Corridor
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Approach via the Southern Courtyard near Bab Makkah (Gate 37)
                with active green Nusuk QR verification and original
                hotel/passport credentials on phone.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <p className="text-xs font-bold text-primary">
                Scheduled vs 20-Minute Instant Track Release Windows
              </p>
              <p className="text-xs text-muted-foreground">
                Refresh Nusuk at the top of each 20-minute cycle once inside
                Madinah geofence.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[":00", ":20", ":40"].map((minute) => (
                <span
                  key={minute}
                  className="inline-flex items-center gap-1 rounded-lg border border-gold-border/70 bg-secondary px-3 py-1.5 text-xs font-bold text-primary tabular-nums"
                >
                  <Clock
                    className="size-3.5 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>HH{minute}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )

    case "wheelchair_corridors":
      return (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          {WHEELCHAIR_ITEMS.map((item) => (
            <div
              key={item.heading}
              className="flex flex-col justify-between gap-2 rounded-xl border border-border bg-background p-4"
            >
              <div className="flex flex-col gap-1">
                <span className="font-mono text-xs font-semibold text-gold-text">
                  {item.zone}
                </span>
                <p className="text-sm font-bold text-primary">{item.heading}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {item.detail}
                </p>
              </div>
              <span className="inline-flex w-fit rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs font-medium text-primary">
                {item.metric}
              </span>
            </div>
          ))}
          <div className="flex flex-col gap-4 overflow-hidden rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-center lg:col-span-3">
            <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-lg border border-border bg-secondary sm:w-48">
              <Image
                src="/fleet/executive-van-staria.webp"
                alt="Hyundai Staria low-step executive van for elderly pilgrim transfers"
                fill
                sizes="(max-width: 640px) 100vw, 192px"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-gold-text">
                Curbside Fleet Match
              </span>
              <p className="text-sm font-bold text-primary">
                Wide-Door Hyundai Staria &amp; GMC Yukon Curbside Drop-Off
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Low cabin step-in height lets elderly parents board comfortably
                with folding wheelchairs and medical bags stored flat behind the
                rear bench.
              </p>
            </div>
          </div>
        </div>
      )

    case "family_bed_seat_math":
      return (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gold-text tabular-nums">
                Ages 12+ Years
              </span>
              <Users className="size-4 text-primary" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-bold text-primary">Adults (12+ yrs)</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Full adult package or custom room bed share plus dedicated
                airline and coach seat.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 border-t border-border pt-2.5 text-xs font-semibold text-primary tabular-nums">
              <span className="rounded-md bg-secondary px-2 py-0.5">1 Bed</span>
              <span className="rounded-md bg-secondary px-2 py-0.5">
                1 Seat
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gold-text tabular-nums">
                Ages 2 to 11 Years
              </span>
              <BedDouble className="size-4 text-primary" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-bold text-primary">
                Children (2 to 11 yrs)
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Always requires a flight and bus seat; choose With Bed or
                Child-Without-Bed sharing parent room.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 border-t border-border pt-2.5 text-xs font-semibold text-primary tabular-nums">
              <span className="rounded-md bg-secondary px-2 py-0.5">
                0 or 1 Bed
              </span>
              <span className="rounded-md bg-secondary px-2 py-0.5">
                1 Seat
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-gold-border/80 bg-background p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gold-text tabular-nums">
                Under 24 Months
              </span>
              <Sparkles className="size-4 text-gold-text" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-bold text-primary">
                Infants (Under 2 yrs)
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Counts for Saudi e-visa issuance, rides on parent lap, and uses
                existing room bedding.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 border-t border-border pt-2.5 text-xs font-semibold text-primary tabular-nums">
              <span className="rounded-md bg-accent px-2 py-0.5">0 Beds</span>
              <span className="rounded-md bg-accent px-2 py-0.5">
                0 Vehicle Seats
              </span>
              <span className="rounded-md bg-secondary px-2 py-0.5">
                Infant Air/Visa
              </span>
            </div>
          </div>
        </div>
      )

    case "walking_vs_shuttle_rings":
      return (
        <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-12">
          <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-background p-4 lg:col-span-5">
            <svg
              viewBox="0 0 260 220"
              className="h-44 w-full max-w-[260px]"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="130"
                cy="110"
                r="96"
                className="fill-secondary/60 stroke-border"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <circle
                cx="130"
                cy="110"
                r="66"
                className="fill-background stroke-gold-border"
                strokeWidth="1.5"
              />
              <circle
                cx="130"
                cy="110"
                r="36"
                className="fill-accent/60 stroke-primary"
                strokeWidth="1.5"
              />
              <rect
                x="120"
                y="100"
                width="20"
                height="20"
                rx="3"
                className="fill-primary stroke-gold"
                strokeWidth="1.5"
              />
              <text
                x="130"
                y="88"
                textAnchor="middle"
                className="fill-primary text-xs font-bold"
              >
                0 to 150m
              </text>
              <text
                x="130"
                y="163"
                textAnchor="middle"
                className="fill-gold-text text-xs font-bold"
              >
                150 to 450m Walk
              </text>
              <text
                x="130"
                y="196"
                textAnchor="middle"
                className="fill-muted-foreground text-xs font-semibold"
              >
                800m+ 24/7 Shuttle
              </text>
            </svg>
          </div>
          <div className="flex flex-col gap-3 lg:col-span-7">
            {WALKING_RINGS.map((ring) => (
              <div
                key={ring.band}
                className="flex flex-col gap-1.5 rounded-xl border border-border bg-background p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-primary">
                    {ring.band}
                  </span>
                  <span className="font-mono text-xs font-bold text-gold-text tabular-nums">
                    {ring.distance}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className={`h-full rounded-full bg-primary ${ring.barWidth}`}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">{ring.fit}</span>
                  <span className="font-mono font-semibold text-primary tabular-nums">
                    {ring.turnaround}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )

    case "train_vs_gmc_comparison":
      return (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-background">
            <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-secondary">
              <Image
                src="/fleet/haramain-high-speed-train.webp"
                alt="Haramain High-Speed Train at station platform"
                fill
                sizes="(max-width: 768px) 100vw, 380px"
                className="object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col gap-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-primary">
                  Haramain High-Speed Rail
                </span>
                <TrainFront
                  className="size-4 text-gold-text"
                  aria-hidden="true"
                />
              </div>
              <ul className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                <li className="font-semibold text-foreground tabular-nums">
                  300 km/h Station-to-Station (2h 15m transit)
                </li>
                <li>
                  Strict 1-checked-bag (25 kg) + 1 cabin limit per passenger
                </li>
                <li>Requires separate taxi from station to hotel lobby</li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-background">
            <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-secondary">
              <Image
                src="/fleet/luxury-suv-yukon.webp"
                alt="GMC Yukon Denali private family SUV for Haramain intercity travel"
                fill
                sizes="(max-width: 768px) 100vw, 380px"
                className="object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col gap-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-primary">
                  Private GMC Yukon / Staria
                </span>
                <CheckCircle2
                  className="size-4 text-gold-text"
                  aria-hidden="true"
                />
              </div>
              <ul className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                <li className="font-semibold text-foreground tabular-nums">
                  Hotel Door-to-Door (4h 30m highway cruise)
                </li>
                <li>
                  Full family suitcases, strollers, and Zamzam carried together
                </li>
                <li>
                  Includes flexible Abyar Ali Miqat stop when Madinah-first
                </li>
              </ul>
            </div>
          </div>
        </div>
      )

    case "direct_vs_connecting_carriers":
      return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background p-4">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-sm font-bold text-primary">
                Non-Stop LHE to JED / MED
              </span>
              <span className="text-xs font-semibold text-gold-text tabular-nums">
                ~5h Direct
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {DIRECT_CARRIERS.map((carrier) => (
                <div
                  key={carrier.iata}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-secondary/45 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <AirlineLogo
                      iataCode={carrier.iata}
                      airlineName={carrier.name}
                      size="xs"
                    />
                    <span className="truncate text-xs font-bold text-primary">
                      {carrier.name}
                    </span>
                  </div>
                  <div className="shrink-0 text-right font-mono text-xs tabular-nums">
                    <p className="font-semibold text-foreground">
                      {carrier.time}
                    </p>
                    <p className="text-muted-foreground">{carrier.baggage}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background p-4">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-sm font-bold text-primary">
                1-Stop Gulf Hub Routing
              </span>
              <span className="text-xs font-semibold text-gold-text tabular-nums">
                8 to 12h Total
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {CONNECTING_CARRIERS.map((carrier) => (
                <div
                  key={carrier.iata}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-secondary/45 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <AirlineLogo
                      iataCode={carrier.iata}
                      airlineName={carrier.name}
                      size="xs"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-primary">
                        {carrier.name}
                      </p>
                      <p className="font-mono text-xs text-gold-text">
                        {carrier.hub}
                      </p>
                    </div>
                  </div>
                  <span className="max-w-[165px] text-right text-xs text-muted-foreground">
                    {carrier.note}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )

    case "airborne_miqat_path":
      return (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4">
            <span className="font-mono text-xs font-bold text-gold-text">
              Track A: Lahore (LHE) to Jeddah (JED) Makkah-First Flight
            </span>
            <svg
              viewBox="0 0 680 116"
              className="h-auto w-full"
              fill="none"
              aria-hidden="true"
            >
              <line
                x1="75"
                y1="48"
                x2="605"
                y2="48"
                className="stroke-gold-border"
                strokeWidth="2.5"
                strokeDasharray="6 4"
              />
              <circle cx="75" cy="48" r="10" className="fill-primary" />
              <circle
                cx="340"
                cy="48"
                r="12"
                className="fill-accent stroke-gold-text"
                strokeWidth="2.5"
              />
              <circle cx="605" cy="48" r="10" className="fill-primary" />
              <text
                x="75"
                y="22"
                textAnchor="middle"
                className="fill-primary text-xs font-bold"
              >
                1. LHE Terminal
              </text>
              <text
                x="75"
                y="82"
                textAnchor="middle"
                className="fill-muted-foreground text-xs"
              >
                Wear Ihram at home/LHE
              </text>
              <text
                x="340"
                y="22"
                textAnchor="middle"
                className="fill-gold-text text-xs font-bold"
              >
                2. Airborne Miqat (~35 min pre-JED)
              </text>
              <text
                x="340"
                y="82"
                textAnchor="middle"
                className="fill-primary text-xs font-semibold"
              >
                Qarn al-Manazil / Yalamlam: Niyyah + Talbiyah
              </text>
              <text
                x="605"
                y="22"
                textAnchor="middle"
                className="fill-primary text-xs font-bold"
              >
                3. Jeddah (JED)
              </text>
              <text
                x="605"
                y="82"
                textAnchor="middle"
                className="fill-muted-foreground text-xs"
              >
                Land already in Ihram
              </text>
            </svg>
          </div>

          <div className="flex flex-col gap-1.5 rounded-xl border border-gold-border/70 bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-0.5">
              <span className="font-mono text-xs font-bold text-gold-text">
                Track B: Lahore (LHE) to Madinah (MED) Arrival Contrast
              </span>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Fly in normal stitched clothes to Madinah; change into Ihram at
                your hotel or Abyar Ali (Dhul-Hulayfah) on the road to Makkah.
              </p>
            </div>
            <span className="shrink-0 rounded-lg border border-border bg-secondary px-3 py-1.5 text-xs font-bold text-primary">
              No Flight Ihram Needed
            </span>
          </div>
        </div>
      )

    case "group_vs_custom_pillars":
      return (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background p-4">
            <div className="flex flex-col gap-2">
              <span className="inline-flex w-fit rounded-md border border-border bg-secondary px-2.5 py-0.5 text-xs font-bold text-primary">
                Fixed Group Departure
              </span>
              <p className="text-sm font-bold text-primary">
                Locked PNR Dates &amp; Bundled PKR Tariff
              </p>
              <ul className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                <li>Fixed 14, 15, or 21-day airline group dates</li>
                <li>Bundled visa, shared coach, and standard hotel pairing</li>
                <li>Supports Sharing, Quint, Quad, Triple, or Double tiers</li>
              </ul>
            </div>
            <span className="border-t border-border pt-2.5 text-xs font-semibold text-gold-text">
              Best for fixed PKR economy predictability
            </span>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-gold-border bg-background p-4">
            <div className="flex flex-col gap-2">
              <span className="inline-flex w-fit rounded-md border border-gold-border/70 bg-accent/60 px-2.5 py-0.5 text-xs font-bold text-primary">
                5-Pillar Custom Umrah
              </span>
              <p className="text-sm font-bold text-primary">
                Tailored Dates, Meters &amp; Private Fleet
              </p>
              <ul className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                <li>
                  Pick exact travel dates, stay length, and JED/MED arrival
                </li>
                <li>
                  Choose exact Haram meter distance &amp; private GMC/Staria
                </li>
                <li>
                  Synchronize multi-country diaspora &amp; Pakistan travelers
                </li>
              </ul>
            </div>
            <span className="border-t border-border pt-2.5 text-xs font-semibold text-primary">
              Live Rate confirmed by Askari 10 desk
            </span>
          </div>
        </div>
      )

    case "nusuk_brn_checklist":
      return (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {[
              {
                code: "Anchor 01",
                title: "Verified Nusuk Hotel BRN",
                detail:
                  "Licensed Makkah and Madinah property reservation matching passport nights.",
              },
              {
                code: "Anchor 02",
                title: "Confirmed Ground Transport BRN",
                detail:
                  "Registered Saudi carrier booking linking JED/MED airport, Makkah, and Madinah.",
              },
              {
                code: "Anchor 03",
                title: "Return Ticket & Insurance",
                detail:
                  "Confirmed round-trip PNR plus mandatory Saudi emergency medical policy.",
              },
            ].map((pillar) => (
              <div
                key={pillar.code}
                className="flex flex-col gap-1.5 rounded-xl border border-border bg-background p-4"
              >
                <span className="font-mono text-xs font-bold text-gold-text">
                  {pillar.code}
                </span>
                <p className="text-sm font-bold text-primary">{pillar.title}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {pillar.detail}
                </p>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-gold-border/80 bg-background px-4 py-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck
                className="size-5 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <span className="text-xs font-bold text-primary sm:text-sm">
                All 3 BRN &amp; Policy Anchors Verified for Saudi Umrah E-Visa
                QR Issuance
              </span>
            </div>
            <span className="hidden text-xs font-semibold text-gold-text sm:inline">
              MOFA Ready
            </span>
          </div>
        </div>
      )

    case "seasonal_calendar_bands":
      return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SEASONAL_BANDS.map((band) => (
            <div
              key={band.season}
              className="flex flex-col justify-between gap-2.5 rounded-xl border border-border bg-background p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-gold-text">
                    {band.months}
                  </span>
                  <p className="text-sm font-bold text-primary">
                    {band.season}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs font-semibold text-primary tabular-nums">
                  <CalendarDays
                    className="size-3 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{band.temp}</span>
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    Haram Crowd Level
                  </span>
                  <span className="font-semibold text-foreground">
                    {band.crowdLabel}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className={`h-full rounded-full bg-primary ${band.crowdWidth}`}
                  />
                </div>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {band.summary}
              </p>
            </div>
          ))}
        </div>
      )

    case "diaspora_hub_convergence":
      return (
        <div className="grid grid-cols-1 items-center gap-3 lg:grid-cols-12">
          <div className="flex flex-col gap-2.5 lg:col-span-4">
            <div className="rounded-xl border border-border bg-background p-3.5">
              <span className="text-xs font-bold text-gold-text">
                Diaspora Hubs
              </span>
              <p className="mt-0.5 text-sm font-bold text-primary">
                London / Manchester / Toronto / Dubai
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                NICOP &amp; foreign passport visa or transit e-visa aligned to
                arrival date.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background p-3.5">
              <span className="text-xs font-bold text-gold-text">
                Pakistan Hubs
              </span>
              <p className="mt-0.5 text-sm font-bold text-primary">
                Lahore (LHE) / Islamabad / Karachi
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Parents depart direct with Askari 10 desk briefing &amp; luggage
                tags.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center lg:col-span-1">
            <ArrowRight
              className="size-5 rotate-90 text-gold-text lg:rotate-0"
              aria-hidden="true"
            />
          </div>

          <div className="rounded-xl border border-gold-border/80 bg-background p-4 lg:col-span-3">
            <span className="text-xs font-bold text-gold-text">
              Synchronized Arrival
            </span>
            <p className="mt-1 text-sm font-bold text-primary">
              Same 2-Hour Window at JED or MED
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Private GMC or Staria greets both flights outside Terminal 1 or
              Madinah arrivals.
            </p>
          </div>

          <div className="flex items-center justify-center lg:col-span-1">
            <ArrowRight
              className="size-5 rotate-90 text-gold-text lg:rotate-0"
              aria-hidden="true"
            />
          </div>

          <div className="rounded-xl border border-border bg-background p-4 lg:col-span-3">
            <span className="text-xs font-bold text-gold-text">
              One Haram Suite
            </span>
            <p className="mt-1 text-sm font-bold text-primary">
              Adjoining Makkah &amp; Madinah Rooms
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Single family voucher unites all passports under coordinated
              check-in and Ziyarat.
            </p>
          </div>
        </div>
      )

    case "agency_verification_shield":
      return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {VERIFICATION_CHECKS.map((item) => (
            <div
              key={item.step}
              className="flex flex-col justify-between gap-2.5 rounded-xl border border-border bg-background p-4"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-gold-text tabular-nums">
                    {item.step}
                  </span>
                  <ShieldCheck
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-sm font-bold text-primary">{item.title}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {item.detail}
                </p>
              </div>
              <span className="inline-flex w-fit rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs font-medium text-primary">
                {item.meta}
              </span>
            </div>
          ))}
        </div>
      )
  }
}

export function GuideVisualDiagram({
  diagramKind,
  guideTitle,
}: GuideVisualDiagramProps): React.ReactElement {
  const meta = DIAGRAM_META[diagramKind]

  return (
    <section
      aria-label={`${meta.title} visual guide for ${guideTitle}`}
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3.5">
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-lg font-bold tracking-[-0.015em] text-primary sm:text-xl">
            {meta.title}
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {meta.subtitle}
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center rounded-full border border-gold-border/75 bg-background px-3 py-1 font-mono text-xs font-semibold text-gold-text tabular-nums">
          {meta.tag}
        </span>
      </div>

      <DiagramBody diagramKind={diagramKind} />
    </section>
  )
}
