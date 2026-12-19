import type { GuideCategoryKey } from "@/lib/seo/guides-catalog"

export type GuideDiagramKind =
  | "split_itinerary_15d"
  | "split_itinerary_21d"
  | "visa_bio_steps"
  | "nusuk_rawdah_gates"
  | "wheelchair_corridors"
  | "family_bed_seat_math"
  | "walking_vs_shuttle_rings"
  | "train_vs_gmc_comparison"
  | "direct_vs_connecting_carriers"
  | "airborne_miqat_path"
  | "group_vs_custom_pillars"
  | "nusuk_brn_checklist"
  | "seasonal_calendar_bands"
  | "diaspora_hub_convergence"
  | "agency_verification_shield"

export interface GuideVisualProfile {
  coverImage: string
  coverAlt: string
  coverCaption: string
  diagramKind: GuideDiagramKind
  highlightTag: string
}

export const GUIDE_MEDIA_BY_SLUG: Readonly<Record<string, GuideVisualProfile>> =
  {
    "15-days-umrah-from-lahore-itinerary-and-cost-guide": {
      coverImage: "/brand/makkah-haram.webp",
      coverAlt:
        "Aerial view of pilgrims performing Tawaf around the Holy Kaaba in Masjid al-Haram, Makkah",
      coverCaption:
        "Masjid al-Haram Mataf courtyard in Makkah — anchor of the standard 7+7 night 15-day Umrah schedule from Lahore.",
      diagramKind: "split_itinerary_15d",
      highlightTag: "7 Makkah + 7 Madinah Nights",
    },
    "21-days-economy-umrah-from-pakistan-budget-planner": {
      coverImage: "/ziyarat/masjid-quba.webp",
      coverAlt:
        "Historic white domes and courtyard of Masjid Quba in Al-Madinah al-Munawwarah",
      coverCaption:
        "Masjid Quba in Madinah — unhurried Ziyarat and three Fridays become effortless on a 21-day economy itinerary.",
      diagramKind: "split_itinerary_21d",
      highlightTag: "20 Nights Value Split",
    },
    "saudi-visa-bio-app-fingerprint-guide-pakistan": {
      coverImage: "/guides/masjid-haram-mataf-courtyard.webp",
      coverAlt:
        "Close courtyard view of the Holy Kaaba, Maqam Ibrahim, and Hijr Ismail on the white marble Mataf",
      coverCaption:
        "Clean smartphone biometric capture on Saudi Visa Bio links directly to your MOFA e-visa record before departing Pakistan.",
      diagramKind: "visa_bio_steps",
      highlightTag: "NFC & 4+4+2 Biometrics",
    },
    "nusuk-rawdah-permit-booking-guide-pakistani-pilgrims": {
      coverImage: "/guides/masjid-nabawi-green-dome.webp",
      coverAlt:
        "Elevated view of the Green Dome, minarets, and courtyard shading umbrellas of Masjid an-Nabawi in Madinah",
      coverCaption:
        "Al-Masjid an-Nabawi and its Green Dome in Madinah — Rawdah entry operates strictly via free QR permits in Nusuk.",
      diagramKind: "nusuk_rawdah_gates",
      highlightTag: "Scheduled vs Instant Track",
    },
    "umrah-with-elderly-parents-wheelchair-haram-guide": {
      coverImage: "/brand/madinah-nabawi.webp",
      coverAlt:
        "Golden hour view across the flat marble courtyard toward the Green Dome of Masjid an-Nabawi",
      coverCaption:
        "Level Markaziyah marble plazas in Madinah allow elderly parents to settle peacefully before entering Ihram for Makkah.",
      diagramKind: "wheelchair_corridors",
      highlightTag: "Step-Free Senior Access",
    },
    "family-umrah-with-kids-and-infants-packing-and-bed-rules": {
      coverImage: "/fleet/executive-van-staria.webp",
      coverAlt:
        "Hyundai Staria executive family MPV used for private Jeddah, Makkah, and Madinah airport and intercity transfers",
      coverCaption:
        "Low step-in private Hyundai Staria vans keep families, strollers, and luggage together across Saudi transfers.",
      diagramKind: "family_bed_seat_math",
      highlightTag: "Adults + Kids Bed & Seat Rules",
    },
    "walking-distance-vs-shuttle-hotels-makkah-madinah": {
      coverImage: "/guides/abraj-al-bait-clock-tower.webp",
      coverAlt:
        "Abraj Al Bait Royal Clock Tower rising directly above the Masjid al-Haram courtyard piazza in Makkah",
      coverCaption:
        "Abraj Al Bait Clock Tower piazza — zero-meter courtyard access contrasted against outer shuttle corridors in Makkah.",
      diagramKind: "walking_vs_shuttle_rings",
      highlightTag: "Door-to-Carpet Time Bands",
    },
    "haramain-high-speed-train-vs-private-gmc-staria-transfer": {
      coverImage: "/fleet/haramain-high-speed-train.webp",
      coverAlt:
        "Haramain High-Speed Railway passenger train serving Jeddah Airport, Makkah, and Madinah",
      coverCaption:
        "The 300 km/h Haramain High-Speed Train connects Jeddah Terminal 1, Makkah, and Madinah stations in 2h 20m.",
      diagramKind: "train_vs_gmc_comparison",
      highlightTag: "300 km/h Rail vs Private SUV",
    },
    "direct-saudia-pia-airblue-vs-connecting-umrah-flights-lahore": {
      coverImage: "/brand/haramain-flights.webp",
      coverAlt:
        "Commercial jetliner cruising above sunlit clouds on a direct Lahore-to-Saudi Arabia Umrah flight",
      coverCaption:
        "Non-stop 5-hour flights from Lahore (LHE) spare families connecting terminal fatigue and mid-trip Ihram changes.",
      diagramKind: "direct_vs_connecting_carriers",
      highlightTag: "LHE Direct vs 1-Stop Routing",
    },
    "lahore-airport-ihram-and-airborne-miqat-yalamlam-guide": {
      coverImage: "/ziyarat/masjid-aisha.webp",
      coverAlt:
        "Exterior arches and courtyard facade of Masjid Aisha at Al-Tan'eem in Makkah",
      coverCaption:
        "Masjid Aisha (Tan'eem) in Makkah — while airborne Makkah-first flights cross Yalamlam or Qarn al-Manazil 30 minutes before landing.",
      diagramKind: "airborne_miqat_path",
      highlightTag: "Airborne Miqat & Ihram Protocol",
    },
    "group-umrah-package-vs-custom-umrah-itinerary-comparison": {
      coverImage: "/fleet/luxury-suv-yukon.webp",
      coverAlt:
        "GMC Yukon Denali full-size SUV representing private custom-itinerary family transport across Saudi Arabia",
      coverCaption:
        "Custom 5-pillar itineraries unlock private GMC Yukon transfers, exact dates, and bespoke hotel distance pairings.",
      diagramKind: "group_vs_custom_pillars",
      highlightTag: "Fixed PKR vs 5-Pillar Live Rate",
    },
    "umrah-visa-only-nusuk-brn-rules-for-pakistanis-2026-2027": {
      coverImage: "/guides/allama-iqbal-airport-lahore.webp",
      coverAlt:
        "Pakistan International Airlines Boeing 777-200ER boarding at Allama Iqbal International Airport apron in Lahore",
      coverCaption:
        "International departure apron at Allama Iqbal International Airport (LHE) — return PNRs and Nusuk Hotel BRNs verify before takeoff.",
      diagramKind: "nusuk_brn_checklist",
      highlightTag: "1-30d vs 31-90d BRN Rules",
    },
    "best-months-for-umrah-from-pakistan-weather-and-crowds": {
      coverImage: "/ziyarat/mount-uhud.webp",
      coverAlt:
        "Mount Uhud desert ridge and open skyline north of Al-Madinah al-Munawwarah",
      coverCaption:
        "Mount Uhud and Madinah's valley climate shift sharply from mild 15 C winter mornings to warm summer afternoons.",
      diagramKind: "seasonal_calendar_bands",
      highlightTag: "Weather, Crowds & Ashra Tiers",
    },
    "overseas-pakistani-nicop-diaspora-family-umrah-coordination": {
      coverImage: "/ziyarat/taif-highlands.webp",
      coverAlt:
        "Scenic Al-Hada mountain highway winding through the Taif highlands above Makkah",
      coverCaption:
        "Converging corridors — uniting UK, US, Canadian, and UAE diaspora arrivals with parents departing Lahore or Islamabad.",
      diagramKind: "diaspora_hub_convergence",
      highlightTag: "Multi-Origin Family Sync",
    },
    "how-to-verify-registered-umrah-travel-agency-in-lahore": {
      coverImage: "/ziyarat/masjid-qiblatayn.webp",
      coverAlt:
        "Twin-domed white facade and courtyard of Masjid al-Qiblatayn in Al-Madinah al-Munawwarah",
      coverCaption:
        "Transparent credentials, verifiable Askari 10 office presence, and barcode-checked visas protect Pakistani families.",
      diagramKind: "agency_verification_shield",
      highlightTag: "7-Point Lahore Safety Audit",
    },
  } as const

const CATEGORY_FALLBACK_VISUAL_PROFILES: Readonly<
  Record<GuideCategoryKey, GuideVisualProfile>
> = {
  lahore_departures: {
    coverImage: "/guides/allama-iqbal-airport-lahore.webp",
    coverAlt:
      "Wide-body passenger aircraft boarding at Allama Iqbal International Airport (LHE) in Lahore",
    coverCaption:
      "Departing from Allama Iqbal International Airport (LHE) with verified airline routing and clear KSA entry sequencing.",
    diagramKind: "split_itinerary_15d",
    highlightTag: "Lahore Gateway Operations",
  },
  visa_and_nusuk: {
    coverImage: "/guides/masjid-haram-mataf-courtyard.webp",
    coverAlt:
      "Courtyard view of the Holy Kaaba and white marble Mataf at Masjid al-Haram in Makkah",
    coverCaption:
      "Compliant Saudi Umrah e-visa filing, Visa Bio biometrics, and Nusuk Hotel BRN governance for Pakistani pilgrims.",
    diagramKind: "nusuk_brn_checklist",
    highlightTag: "Saudi Visa & Nusuk Compliance",
  },
  hotels_and_transport: {
    coverImage: "/guides/abraj-al-bait-clock-tower.webp",
    coverAlt:
      "Abraj Al Bait Clock Tower overlooking the Masjid al-Haram courtyard piazza in Makkah",
    coverCaption:
      "Comparing Haramain hotel walking rings, high-speed rail links, and private ground transport across Makkah and Madinah.",
    diagramKind: "walking_vs_shuttle_rings",
    highlightTag: "Haramain Hotels & Transit",
  },
  family_and_diaspora: {
    coverImage: "/guides/masjid-nabawi-green-dome.webp",
    coverAlt:
      "Green Dome and shaded marble courtyards of Masjid an-Nabawi in Al-Madinah al-Munawwarah",
    coverCaption:
      "Family-first planning for elderly parents, infants, and overseas Pakistani diaspora reunions in the Two Holy Cities.",
    diagramKind: "wheelchair_corridors",
    highlightTag: "Senior, Family & Diaspora Care",
  },
}

const DEFAULT_GUIDE_VISUAL_PROFILE: GuideVisualProfile =
  CATEGORY_FALLBACK_VISUAL_PROFILES.lahore_departures

export function resolveGuideVisualProfile(
  slug: string,
  category?: GuideCategoryKey
): GuideVisualProfile {
  const normalizedSlug = (slug || "").trim().toLowerCase()
  if (normalizedSlug && normalizedSlug in GUIDE_MEDIA_BY_SLUG) {
    return GUIDE_MEDIA_BY_SLUG[normalizedSlug]
  }
  if (category && category in CATEGORY_FALLBACK_VISUAL_PROFILES) {
    return CATEGORY_FALLBACK_VISUAL_PROFILES[category]
  }
  return DEFAULT_GUIDE_VISUAL_PROFILE
}
