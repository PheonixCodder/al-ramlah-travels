import type { FaqJsonLdItem } from "@/lib/seo/json-ld"
import type { PublicGroupPackageDto } from "@/lib/seo/public-queries"

export const RAMADAN_2027_METADATA = {
  path: "/ramadan-umrah-2027",
  title: "Ramadan 2027 Umrah Packages Pakistan | Al Ramlah Travels",
  description:
    "Book confirmed Ramadan 2027 Umrah packages from Lahore, Karachi & Islamabad for 1st Ashra and Last 10 Days I'tikaf with Haramain hotels & e-visa in PKR.",
} as const

export const RAMADAN_2027_WHATSAPP_PREFILL =
  "Assalamu Alaikum Al Ramlah Travels, I would like a confirmed Ramadan 2027 Umrah package quote from Pakistan."

export const RAMADAN_2027_PACKAGE_CAP = 6
export const RAMADAN_2027_MIN_DIRECT_MATCHES = 2

export type RamadanSelectablePackage = Pick<
  PublicGroupPackageDto,
  "id" | "slug" | "title" | "isActive" | "isFeatured" | "sortOrder"
>

export interface RamadanPackageSelection<
  T extends RamadanSelectablePackage = PublicGroupPackageDto,
> {
  package: T
  isCustomizableFallback: boolean
}

function comparePackagesByFeatureAndOrder(
  a: RamadanSelectablePackage,
  b: RamadanSelectablePackage
): number {
  return (
    Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)) ||
    a.sortOrder - b.sortOrder
  )
}

function matchesRamadanPackage(pkg: RamadanSelectablePackage): boolean {
  return /ramadan/i.test(pkg.slug) || /ramadan/i.test(pkg.title)
}

/**
 * Selects up to 6 active Ramadan 2027 packages from live catalog inventory.
 * Matches `/ramadan/i` on `slug` or `title`; if fewer than 2 match, appends top
 * active packages sorted `isFeatured DESC, sortOrder ASC` (deduplicated by `id`)
 * tagged with `isCustomizableFallback: true`.
 */
export function selectRamadan2027Packages<
  T extends RamadanSelectablePackage = PublicGroupPackageDto,
>(packages: ReadonlyArray<T>): RamadanPackageSelection<T>[] {
  const dedupedActive: T[] = []
  const seenInputIds = new Set<string>()

  for (const pkg of packages) {
    if (!pkg.isActive) continue
    if (seenInputIds.has(pkg.id)) continue
    seenInputIds.add(pkg.id)
    dedupedActive.push(pkg)
  }

  const sortedActive = dedupedActive
    .slice()
    .sort(comparePackagesByFeatureAndOrder)

  const ramadanMatches = sortedActive.filter(matchesRamadanPackage)
  const selected: RamadanPackageSelection<T>[] = ramadanMatches
    .slice(0, RAMADAN_2027_PACKAGE_CAP)
    .map((pkg) => ({
      package: pkg,
      isCustomizableFallback: false,
    }))

  if (ramadanMatches.length < RAMADAN_2027_MIN_DIRECT_MATCHES) {
    const selectedIds = new Set(selected.map((entry) => entry.package.id))
    for (const pkg of sortedActive) {
      if (selected.length >= RAMADAN_2027_PACKAGE_CAP) break
      if (selectedIds.has(pkg.id)) continue
      selectedIds.add(pkg.id)
      selected.push({
        package: pkg,
        isCustomizableFallback: true,
      })
    }
  }

  return selected
}

export interface Ramadan2027AshraRow {
  window: string
  indicativeHijriTiming: string
  crowdAndPermitProfile: string
  recommendedBookingWindow: string
  bestFit: string
}

export const RAMADAN_2027_ASHRA_ROWS: readonly Ramadan2027AshraRow[] = [
  {
    window: "1st Ashra (Days 1 to 10)",
    indicativeHijriTiming:
      "1 to 10 Ramadan 1448 AH (indicative ~8 to 17 Feb 2027, subject to moon sighting)",
    crowdAndPermitProfile:
      "Moderate Haramain occupancy with calmer Mataf Tawaf flow, accessible Rawdah permit windows, and smoother hotel shuttle schedules.",
    recommendedBookingWindow: "8 to 12 weeks ahead (Nov to Dec 2026)",
    bestFit:
      "First-time pilgrims, elderly parents, and families seeking peaceful early-Ramadan Taraweeh.",
  },
  {
    window: "2nd Ashra (Days 11 to 20)",
    indicativeHijriTiming:
      "11 to 20 Ramadan 1448 AH (indicative ~18 to 27 Feb 2027, subject to moon sighting)",
    crowdAndPermitProfile:
      "Steadily rising occupancy across Makkah Clock Tower and Madinah Markaziyah as Last 10 Days groups start arriving.",
    recommendedBookingWindow: "10 to 14 weeks ahead (Nov to Dec 2026)",
    bestFit:
      "Mid-month spiritual stays balancing vibrant Haram congregation with shorter check-in queues.",
  },
  {
    window: "Last 10 Days & I'tikaf (Days 21 to Eid)",
    indicativeHijriTiming:
      "21 to 29/30 Ramadan 1448 AH through Eid al-Fitr (indicative ~28 Feb to 9 Mar 2027, subject to moon sighting)",
    crowdAndPermitProfile:
      "Peak global Haramain crowd; mandatory full 10-night hotel blocks, strict prayer-hour road closures, and official mosque I'tikaf registration.",
    recommendedBookingWindow: "3 to 5 months ahead (lock seats by Dec 2026)",
    bestFit:
      "Laylat al-Qadr worshippers, I'tikaf applicants, and families celebrating Eid in Makkah or Madinah.",
  },
] as const

export interface ConfirmedHotelPledgeItem {
  key: "hotel-name" | "haram-distance" | "airline-routing" | "nusuk-brn"
  title: string
  badge: string
  detail: string
  commitment: string
}

export const CONFIRMED_HOTEL_PLEDGE_ITEMS: readonly ConfirmedHotelPledgeItem[] =
  [
    {
      key: "hotel-name",
      title: "Confirmed Hotel Name Before Payment",
      badge: "Written Dossier",
      detail:
        "Every Ramadan 2027 quote states the exact Makkah and Madinah property names, occupancy split (Quad, Triple, Double, or Quint), and check-in dates before you pay any booking advance.",
      commitment:
        "Zero vague 'or similar hotel' substitutions after receipt verification.",
    },
    {
      key: "haram-distance",
      title: "Verified Haram Distance & Shuttle Terms",
      badge: "Exact Meters",
      detail:
        "We publish honest walking meters from your hotel lobby to the Masjid al-Haram courtyard or Madinah Markaziyah gates, and clearly label properties that rely on 24/7 shuttle buses.",
      commitment:
        "Clear incline and Ramadan Taraweeh road-closure guidance for senior pilgrims.",
    },
    {
      key: "airline-routing",
      title: "Direct vs Connecting Airline Disclosed Upfront",
      badge: "Clear Routing",
      detail:
        "Confirmed carrier name, direct non-stop vs layover sector, checked baggage allowance, and Jeddah (JED) or Madinah (MED) arrival airport appear on your itinerary prior to ticketing.",
      commitment:
        "Makkah-first packages explicitly enter via Jeddah (JED) with coordinated transfer.",
    },
    {
      key: "nusuk-brn",
      title: "Official Nusuk BRN & E-Visa Tracking",
      badge: "Live Verification",
      detail:
        "Pakistani Umrah e-visa filings route strictly with a confirmed Nusuk Hotel Booking Reference Number (BRN), Saudi medical insurance, and Saudi Visa Bio smartphone guidance.",
      commitment:
        "Track live application status, PKR payments, and QR voucher release on /track.",
    },
  ] as const

export const RAMADAN_2027_FAQS: readonly FaqJsonLdItem[] = [
  {
    question:
      "How do 1st Ashra, 2nd Ashra, and Last 10 Days I'tikaf Umrah packages differ in Ramadan 2027?",
    answer:
      "1st Ashra (approx 1 to 10 Ramadan 1448 AH) offers calmer Haram courtyards and greater hotel flexibility, 2nd Ashra bridges mid-month arrivals, and the Last 10 Days (21 Ramadan through Eid al-Fitr, subject to moon sighting) carry peak global demand with mandatory 10-night hotel blocks in Makkah and Madinah.",
  },
  {
    question:
      "How do pilgrims apply for Ramadan 2027 I'tikaf and Nusuk Rawdah permits?",
    answer:
      "Official I'tikaf registration inside Masjid al-Haram and Masjid an-Nabawi, as well as Rawdah (Riyadh ul-Jannah) prayer appointments, are issued exclusively through Saudi Arabia's Nusuk channels once your Umrah visa activates. Our Lahore desk guides families on account setup and slot windows before departure.",
  },
  {
    question:
      "When should families in Pakistan book Ramadan 2027 Umrah packages?",
    answer:
      "Because Ramadan 1448 AH is projected from early February to early March 2027 (subject to crescent moon sighting), families targeting Last 10 Days or Clock Tower walking hotels should lock airline seats and hotel rooms between November and December 2026, and at least 8 to 12 weeks ahead for 1st Ashra.",
  },
  {
    question:
      "Should elderly pilgrims choose walking-distance hotels over shuttle properties in Ramadan?",
    answer:
      "Yes, whenever possible. During Ramadan Maghrib, Isha, Taraweeh, and Last 10 Days Tahajjud hours, Makkah traffic authorities temporarily close inner ring roads, pausing shuttle buses. Flat walking hotels on Clock Tower, Ibrahim Al Khalil, or Madinah Markaziyah protect elderly parents from long waits.",
  },
  {
    question:
      "What does Al Ramlah's Confirmed Hotel & Direct Flight Pledge guarantee before payment?",
    answer:
      "Before collecting any payment, Al Ramlah Travels puts the confirmed Makkah and Madinah hotel names, verified distance or shuttle terms, airline routing (direct vs connecting from LHE, KHI, or ISB), and official Nusuk Hotel BRN linkage into your numbered PKR quotation dossier.",
  },
  {
    question:
      "Can we customize a Ramadan 2027 family or overseas diaspora Umrah itinerary?",
    answer:
      "Yes. Use our Custom 5-Pillar Umrah Builder or WhatsApp our Askari 10, Lahore Cantt desk to combine specific Ashra dates, Madinah-first (MED) arrivals, or UK/US/UAE family meetups. Makkah-first itineraries enter via Jeddah (JED), and infants under 2 years occupy 0 hotel beds and 0 coach seats.",
  },
] as const
