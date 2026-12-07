import type { MetadataRoute } from "next"
import { CANONICAL_ORIGIN } from "@/lib/seo/metadata"

export type GuideCategoryKey =
  | "lahore_departures"
  | "visa_and_nusuk"
  | "hotels_and_transport"
  | "family_and_diaspora"

export type GuideSpokeKey =
  | "lahore"
  | "visa"
  | "hotels"
  | "ziyarat"
  | "packages"

export interface GuideCategoryMeta {
  key: GuideCategoryKey
  label: string
  shortLabel: string
  description: string
  primaryHref: string
  primaryLabel: string
}

export interface GuideArabicTerm {
  arabic: string
  transliteration: string
  meaning: string
}

export interface GuideComparisonTable {
  caption: string
  columns: readonly string[]
  rows: ReadonlyArray<readonly string[]>
}

export interface GuideSection {
  id: string
  heading: string
  paragraphs: readonly string[]
  checklist?: readonly string[]
  table?: GuideComparisonTable
}

export interface GuideFaqItem {
  question: string
  answer: string
}

export interface GuideContextualLink {
  href: string
  label: string
  contextNote: string
}

export interface UmrahAuthorityGuide {
  slug: string
  title: string
  breadcrumbTitle: string
  seoTitle: string
  seoDescription: string
  category: GuideCategoryKey
  spokeKeys: readonly GuideSpokeKey[]
  readingMinutes: number
  publishedAt: string
  updatedAt: string
  featured?: boolean
  summary: string
  arabicTerm?: GuideArabicTerm
  keyTakeaways: readonly string[]
  sections: readonly GuideSection[]
  faqs: readonly GuideFaqItem[]
  contextualLinks: readonly GuideContextualLink[]
}

export const GUIDE_CATEGORY_META: Readonly<
  Record<GuideCategoryKey, GuideCategoryMeta>
> = {
  lahore_departures: {
    key: "lahore_departures",
    label: "Lahore & Pakistan Flight Departures",
    shortLabel: "Lahore Departures",
    description:
      "Detailed itinerary budgets, carrier comparisons, terminal Ihram procedures, and airborne Miqat timings from Allama Iqbal International Airport (LHE) and regional Pakistani gateways.",
    primaryHref: "/umrah-packages/from-lahore",
    primaryLabel: "Explore Umrah Packages from Lahore",
  },
  visa_and_nusuk: {
    key: "visa_and_nusuk",
    label: "Saudi Umrah E-Visa & Nusuk Governance",
    shortLabel: "Visa & Nusuk",
    description:
      "Step-by-step instructions for Saudi Visa Bio smartphone fingerprints, Nusuk Rawdah prayer reservations, Hotel BRN compliance rules, and Lahore agency due diligence.",
    primaryHref: "/umrah-visa",
    primaryLabel: "Check Saudi Umrah E-Visa Rules",
  },
  hotels_and_transport: {
    key: "hotels_and_transport",
    label: "Haramain Hotels, Rail & Seasonal Planning",
    shortLabel: "Hotels & Transport",
    description:
      "Ground-truth comparisons between Clock Tower walking stays and 24/7 shuttle properties, Haramain High-Speed Railway vs private road fleet, group vs custom structures, and seasonal weather.",
    primaryHref: "/hotels/makkah",
    primaryLabel: "Compare Makkah Haramain Hotels",
  },
  family_and_diaspora: {
    key: "family_and_diaspora",
    label: "Elderly, Family & Overseas Diaspora Travel",
    shortLabel: "Family & Diaspora",
    description:
      "Wheelchair-accessible Haram corridors for senior parents, child and infant bed accounting rules, and synchronized multi-origin arrivals for UK, US, Canada, and UAE NICOP households.",
    primaryHref: "/custom-umrah",
    primaryLabel: "Design Custom Family Umrah",
  },
}

export const UMRAH_AUTHORITY_GUIDES: readonly UmrahAuthorityGuide[] = [
  {
    slug: "15-days-umrah-from-lahore-itinerary-and-cost-guide",
    title: "15 Days Umrah from Lahore: Complete Itinerary & PKR Cost Guide",
    breadcrumbTitle: "15 Days Umrah from Lahore Guide",
    seoTitle: "15-Day Umrah from Lahore Cost Guide",
    seoDescription:
      "Plan a 15-day Umrah from Lahore (LHE) with day-by-day Makkah and Madinah splits, Sharing to Double PKR budget drivers, JED entry rules, and flight tips.",
    category: "lahore_departures",
    spokeKeys: ["lahore", "packages"],
    readingMinutes: 8,
    publishedAt: "2026-11-18",
    updatedAt: "2026-12-06",
    featured: true,
    summary:
      "A practical 15-day Umrah schedule from Allama Iqbal International Airport (LHE) typically allocates 7 nights in Makkah and 7 nights in Madinah (14 nights / 15 calendar days in Saudi Arabia), anchored by a mandatory Jeddah (JED) arrival for Makkah-first itineraries and transparent room-sharing tiers.",
    arabicTerm: {
      arabic: "عُمْرَةٌ مَقْبُولَةٌ بِإِذْنِ اللَّهِ",
      transliteration: "Umratun Maqbulatun bi-idhnillah",
      meaning: "An accepted Umrah by the permission of Allah",
    },
    keyTakeaways: [
      "Airline group blocks sold in Pakistan as 15-day Umrah departures usually span 14 nights of hotel accommodation (15 inclusive KSA days), fitting cleanly inside the Short-Term Saudi Umrah Visa window (up to 30 inclusive days).",
      "Makkah has no civilian airport: every Makkah-first 15-day itinerary from Lahore lands at King Abdulaziz International Airport, Jeddah (JED), followed by a 75-minute private car or Haramain High-Speed Train transfer.",
      "Total PKR per-adult cost depends mainly on three levers: direct vs 1-stop LHE airfare, Haramain hotel distance band (0m to 350m walking vs 24/7 shuttle), and room occupancy (Sharing, Quint, Quad, Triple, or Double).",
      "Infants under 2 years count toward total Saudi visa passports but occupy 0 hotel beds and 0 coach seats, keeping multi-generational family totals predictable.",
    ],
    sections: [
      {
        id: "why-15-days-lahore-benchmark",
        heading: "Why 15 Days Is the Benchmark Umrah Window from Lahore",
        paragraphs: [
          "For salaried professionals, business owners, and school-going households across Lahore, Gujranwala, Sheikhupura, Kasur, and Sialkot, fifteen calendar days offers the ideal spiritual rhythm without exhausting annual leave. Departing from Allama Iqbal International Airport (LHE) allows families living in Cantt, DHA, Gulberg, Model Town, or Askari sectors to leave home just four hours prior to international boarding, avoiding intercity fatigue before a five-hour flight.",
          "Most 15-day airline group blocks allocate fourteen Saudi hotel nights split evenly between Makkah al-Mukarramah and Al-Madinah al-Munawwarah, or structured as 8 nights Makkah and 6 nights Madinah when Friday Jumuah priorities fall in the first half of the fortnight. Because total stay days count both the KSA arrival day and departure day, a 14-night stay registers as 15 inclusive KSA days and remains well inside the Saudi Short-Term Umrah E-Visa tier of 1 to 30 days.",
        ],
      },
      {
        id: "day-by-day-makkah-madinah-split",
        heading: "Recommended 14-Night Day-by-Day Lahore Itinerary Structure",
        paragraphs: [
          "Starting in Makkah works smoothly for healthy adults and younger families because you enter Ihram before boarding at LHE, land at Jeddah (JED), transfer straight to your Makkah hotel, rest briefly, and perform Umrah Tawaf and Sa'i during cooler evening hours. By contrast, elderly parents or families with toddlers often prefer flying LHE to Madinah (MED) first so they settle peacefully near Masjid an-Nabawi before wearing Ihram at Dhul-Hulayfah (Abyar Ali) on Day 8.",
        ],
        table: {
          caption:
            "Sample 15-day (14-night) Lahore Umrah itinerary splits and logistics",
          columns: [
            "Trip Phase",
            "Nights & Base",
            "Operational Milestones",
            "Airport & Transfer Leg",
          ],
          rows: [
            [
              "Days 1 to 7",
              "7 Nights Makkah",
              "Arrival rest, first Umrah Tawaf & Sa'i, Jumuah prayer, optional second Umrah from Masjid Aisha (Tan'eem), morning Makkah Ziyarat",
              "LHE to Jeddah (JED), 75 min private GMC/HiAce or HHR rail to Makkah",
            ],
            [
              "Day 8 Transit",
              "Intercity Shift",
              "Zuhr in Masjid al-Haram, luggage checkout at 12:00 PM AST, afternoon departure along Hijrah Highway (~450 km)",
              "Makkah to Madinah via 4.5 to 5 hr private coach or 2 hr 20 min Haramain Train",
            ],
            [
              "Days 8 to 14",
              "7 Nights Madinah",
              "Salam at Al-Rawdah (with Nusuk permit), Masjid Quba on Saturday morning, Uhud & Khandaq Ziyarat, Baqi prayers",
              "Curbside Markaziyah drop-off near Northern or Southern courtyard gates",
            ],
            [
              "Day 15 Return",
              "KSA Departure",
              "Final Fajr at Masjid an-Nabawi, 5L boxed Zamzam allowance verification at airport check-in, flight back to LHE",
              "Direct MED to LHE departure (25 min transfer) or return via JED",
            ],
          ],
        },
      },
      {
        id: "pkr-cost-drivers-explained",
        heading: "What Drives Your Final 15-Day PKR Cost per Pilgrim",
        paragraphs: [
          "Pakistani Umrah prices move dynamically across three core pillars rather than a single flat number. First, room occupancy changes per-person hotel cost dramatically: Sharing (4 to 5 unrelated gender-segregated beds) and Economy Quad rooms spread room tariffs across four or five adults, whereas private Double rooms double the nightly hotel charge per person. Whenever a published package lists 0 or blank on Sharing or Quint, our Lahore quoting desk leaves that tier marked On Request rather than guessing.",
          "Second, distance from the mosque boundary dictates whether you pay courtyard premiums or value shuttle savings. Clock Tower, Jabal Omar, and Ajyad hotels within 0 to 350 meters allow wheelchair users and seniors to return between prayers in minutes, while Kudai or Aziziya properties with 24/7 dedicated air-conditioned shuttles lower accommodation budgets considerably outside Ramadan.",
          "Third, airline routing from Lahore splits into non-stop Saudia (SV), PIA (PK), Airblue (PA), or AirSial (PF) flights versus one-stop Gulf carriers (Emirates, Qatar Airways, Flydubai, SalamAir). Fixed group packages include confirmed seat blocks with published PKR rates, while bespoke 5-pillar itineraries built on the Custom Umrah Planner receive an itemized Live Rate confirmation within 24 hours.",
        ],
      },
      {
        id: "lahore-packing-and-documentation",
        heading: "Askari 10 Pre-Departure Readiness Checklist",
        paragraphs: [
          "Before leaving Lahore for Allama Iqbal Airport, assemble physical and digital copies of every travel credential in cabin baggage rather than checked suitcases. Saudi immigration officers verify return flight PNRs and Nusuk-linked hotel BRNs on arrival, while Pakistani FIA counters check polio and ACWY-135 meningitis vaccination certificates.",
        ],
        checklist: [
          "Machine-readable Pakistani passport valid for at least 6 months beyond your KSA return date, plus colour copies of CNIC or B-Form.",
          "Printed Saudi Umrah e-visa displaying MOFA barcode and mandatory Kingdom medical insurance details.",
          "Completed Saudi Visa Bio smartphone biometric confirmation for every applicant aged 6 years and above.",
          "NADRA-integrated Polio and Meningitis (ACWY-135) vaccination certificate completed at least 10 days before flying.",
          "Confirmed Makkah and Madinah hotel vouchers showing Nusuk BRN codes and exact Check-In / Check-Out dates.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "How many actual hotel nights are included in a 15-day Umrah package from Lahore?",
        answer:
          "A standard 15-day Umrah package from Lahore covers 14 hotel nights in Saudi Arabia (commonly 7 nights in Makkah and 7 nights in Madinah, or 8 nights Makkah and 6 nights Madinah) plus departure and return flight transit days, totaling 15 inclusive KSA calendar days.",
      },
      {
        question:
          "Does a 15-day Lahore Umrah itinerary qualify for the Short-Term Saudi Umrah Visa?",
        answer:
          "Yes. Because total KSA stay days count arrival plus departure dates, a 14-night (15-day) schedule fits comfortably inside the Short-Term Umrah Visa limit of 1 to 30 inclusive days without triggering Long-Term 31 to 90 day visa fees.",
      },
      {
        question:
          "Can my Lahore flight land directly in Makkah for a 15-day package?",
        answer:
          "No. Makkah has no civilian airport. Every Makkah-first flight from Lahore (LHE) lands at King Abdulaziz International Airport in Jeddah (JED), followed by an immediate ~75-minute road or Haramain High-Speed Rail transfer to your Makkah hotel.",
      },
      {
        question:
          "How are infants under 2 years charged on a 15-day Umrah trip?",
        answer:
          "Infants under 2 years require a Pakistani passport, Saudi Umrah e-visa, and lap-infant airfare, so they pay only the published infant PKR tariff while taking 0 hotel beds and 0 ground transport seats.",
      },
    ],
    contextualLinks: [
      {
        href: "/umrah-packages/from-lahore/15-days",
        label: "15-Day Umrah Packages from Lahore (LHE)",
        contextNote:
          "Inspect live 13-to-16 day Lahore flight batches, hotel distances, and PKR room tiers.",
      },
      {
        href: "/umrah-packages/from-lahore",
        label: "All Lahore Umrah Departures",
        contextNote:
          "Filter every upcoming LHE airline schedule across Economy, Silver, Gold, and VIP tiers.",
      },
      {
        href: "/group-tickets/lahore-to-jeddah",
        label: "Lahore to Jeddah Group Air Tickets",
        contextNote:
          "Check standalone LHE to JED flight blocks with baggage and confirmed seats.",
      },
      {
        href: "/umrah-visa",
        label: "Saudi Umrah E-Visa PKR Rates",
        contextNote:
          "Calculate automated 1 to 30 day Short-Term visa rates in Pakistani Rupees.",
      },
      {
        href: "/custom-umrah",
        label: "Build Custom 15-Day Lahore Umrah",
        contextNote:
          "Configure bespoke Makkah and Madinah hotels, private transport, and Ziyarat.",
      },
    ],
  },
  {
    slug: "21-days-economy-umrah-from-pakistan-budget-planner",
    title: "21 Days Economy Umrah from Pakistan: Complete Budget Planner",
    breadcrumbTitle: "21 Days Economy Umrah Planner",
    seoTitle: "21-Day Economy Umrah Budget Planner",
    seoDescription:
      "Maximize spiritual stay in Makkah and Madinah with a 21-day economy Umrah from Pakistan: 10+10 night splits, shuttle vs walking trade-offs, and PKR tips.",
    category: "lahore_departures",
    spokeKeys: ["lahore", "packages", "hotels"],
    readingMinutes: 8,
    publishedAt: "2026-11-19",
    updatedAt: "2026-12-06",
    featured: true,
    summary:
      "Choosing a 21-day economy Umrah from Pakistan lowers your effective daily travel cost because fixed airfare and Saudi e-visa overhead spread across 20 hotel nights (commonly 10 nights Makkah and 10 nights Madinah), allowing two full Jumuah Fridays in each Sacred City.",
    arabicTerm: {
      arabic: "وَأَتِمُّوا الْحَجَّ وَالْعُمْرَةَ لِلَّهِ",
      transliteration: "Wa atimmul-Hajja wal-Umrata lillah",
      meaning: "And complete the Hajj and Umrah for Allah",
    },
    keyTakeaways: [
      "Twenty hotel nights in KSA (21 inclusive days) fits comfortably inside the 30-day Short-Term Saudi Umrah Visa bracket, avoiding Long-Term (31 to 90 day) visa fees.",
      "Fixed costs (return LHE/KHI/ISB airline ticket plus Umrah e-visa) remain almost identical between 15-day and 21-day departures, making 21 days far higher value per night.",
      "Kudai, Al-Hijrah, and Mahbas Al-Jinn shuttle hotels combined with Quad or Sharing beds represent the primary lever keeping 21-day Economy budgets accessible.",
      "Booking an open-jaw LHE to JED arrival with a MED to LHE departure saves nearly five hours of return highway travel on Day 21.",
    ],
    sections: [
      {
        id: "economics-of-21-day-umrah",
        heading: "Why 21 Days Offers Superior Value per Night in PKR",
        paragraphs: [
          "For retirees, extended families from Southern and Central Punjab, and pilgrims seeking deeper spiritual immersion in the Two Holy Mosques, 21 days is Pakistan's most cost-efficient pilgrimage duration. Return airfare and the mandatory Saudi Umrah e-visa with Kingdom medical insurance typically represent half or more of an economy package budget, and neither expense increases when you extend from 14 nights to 20 nights.",
          "Across a 20-night schedule, pilgrims usually experience three Fridays across Makkah and Madinah, complete multiple optional Umrahs after visiting Miqat Masjid Aisha (Al-Tan'eem) or Al-Ji'ranah, and enjoy unhurried morning Ziyarat circuits without rushing rest breaks. Furthermore, 21 inclusive calendar days keeps you nine full days clear of the 30-day Short-Term visa boundary, leaving a healthy operational buffer against minor airline rescheduling.",
        ],
      },
      {
        id: "occupancy-and-hotel-tradeoffs",
        heading: "Comparing 21-Day Economy Tiers: Sharing, Quint, Quad & Shuttle",
        paragraphs: [
          "Economy 21-day travelers control accommodation spend through two practical levers: occupancy count and shuttle distance. Sharing beds group four to five single male or female travelers into separate gender-aligned rooms, while family groups of four or five book private Quad or Quint rooms so relatives stay together in one suite. Always verify whether a room includes en-suite bathroom access and elevator redundancy before confirming.",
        ],
        table: {
          caption:
            "21-Day Economy Umrah structural trade-offs for Pakistani households",
          columns: [
            "Budget Dimension",
            "Economy Shuttle Strategy",
            "Mid-Range Walking Strategy",
            "Impact on Daily Worship",
          ],
          rows: [
            [
              "Makkah Location",
              "Kudai, Al-Hijrah, or Mahbas Al-Jinn (900m to 2,200m)",
              "Ibrahim Al Khalil or Ajyad (350m to 650m)",
              "Shuttle takes 10 to 18 min door-to-courtyard; walking saves bus queues at Maghrib",
            ],
            [
              "Madinah Location",
              "Outer Markaziyah / Salam perimeter (350m to 600m)",
              "Northern Markaziyah near Gate 25 (80m to 250m)",
              "Madinah terrain is flat; 450m walks remain comfortable for fit adults",
            ],
            [
              "Room Configuration",
              "Sharing Bed or Family Quint / Quad",
              "Private Quad or Triple Room",
              "Private Quad avoids stranger sharing for mixed-gender families",
            ],
            [
              "Intercity Transfer",
              "Scheduled AC Luxury Group Coach",
              "Private Staria / HiAce or Haramain Rail",
              "Group buses follow fixed checkout timings; private fleet departs on your schedule",
            ],
          ],
        },
      },
      {
        id: "managing-meals-and-daily-sar",
        heading: "Realistic Daily SAR Pocket Money Budgeting for 20 Nights",
        paragraphs: [
          "Because 21-day Economy packages generally include room-only hotel stays rather than expensive five-star hotel buffets, budgeting realistic Saudi Riyal (SAR) out-of-pocket expenses prevents mid-trip stress. Makkah and Madinah host dozens of Pakistani, Afghani, and Arab eateries around Ibrahim Al Khalil Road, Clock Tower food courts, and Madinah's Southern and Western alleys serving familiar tandoori rotis, karahi, biryani, and Al-Baik meals.",
          "Plan roughly SAR 45 to SAR 75 per adult per day for wholesome breakfasts, lunches, dinners, bottled water, and local laundry services, plus an optional reserve for Saudi STC/Mobily tourist eSIM data plans and private Ziyarat tips. Carrying an active Pakistani international debit card alongside crisp SAR cash in small 10, 50, and 100 Riyal notes keeps daily payments smooth.",
        ],
        checklist: [
          "Pack an extra pair of cushioned walking sandals or orthopedic slip-ons inside a drawstring shoe bag for every mosque entry.",
          "Bring lightweight cotton Ihram belts with zippered pockets for hotel key cards and small SAR denominations.",
          "Schedule laundry at neighborhood Makkah and Madinah shops rather than hotel express pressing to save up to 70 percent.",
          "Download Nusuk well before arrival in Lahore so Rawdah slots can be monitored throughout your 10 Madinah nights.",
        ],
      },
      {
        id: "gateway-savings-pakistan",
        heading: "Departure City Options: Lahore, Islamabad, Karachi & Multan",
        paragraphs: [
          "While Lahore (LHE) hosts the deepest supply of 21-day Economy group departures on Saudia, PIA, Airblue, and SereneAir, families across Southern Punjab or KP can compare Islamabad (ISB), Multan (MUX), Sialkot (SKT), and Karachi (KHI) blocks. Occasionally a 1-stop Gulf flight departing midweek Tuesday or Wednesday drops total ticket pricing enough to fund a closer walking hotel in Madinah.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "Does a 21-day Umrah package require the Long-Term 90-day Saudi visa?",
        answer:
          "No. Twenty-one inclusive days in Saudi Arabia falls cleanly within the Short-Term Umrah Visa bracket (1 to 30 inclusive KSA calendar days). Long-Term visa pricing applies only when your stay reaches 31 to 90 days.",
      },
      {
        question:
          "Are meals included in 21-day economy Umrah packages from Pakistan?",
        answer:
          "Most Economy Umrah packages in Pakistan are structured on a room-only basis so families have freedom to eat affordably at Pakistani and Arab restaurants near the Haramain, though breakfast or half-board upgrades can be added in Custom Umrah requests.",
      },
      {
        question:
          "How often do Makkah shuttle buses run during a 21-day Economy stay?",
        answer:
          "Authorized Kudai, Aziziyah, and Mahbas Al-Jinn shuttle hotels run continuous 24/7 air-conditioned buses dropping pilgrims near Haram outer bus terminals, though bus boarding pauses briefly 20 to 30 minutes around peak prayer congestion.",
      },
      {
        question:
          "Can seniors book a 21-day Economy package safely?",
        answer:
          "Healthy, mobile seniors do well in 21-day packages with ample rest days, but parents needing wheelchairs or facing knee pain should upgrade at least the Makkah leg to a flat walking hotel within 0m to 350m instead of relying on shuttle bus steps.",
      },
    ],
    contextualLinks: [
      {
        href: "/umrah-packages/from-lahore/21-days",
        label: "21-Day Umrah Packages from Lahore (LHE)",
        contextNote:
          "Compare live 19-to-23 day Lahore flight departures and economy hotel options.",
      },
      {
        href: "/umrah-packages/from-karachi",
        label: "Umrah Packages from Karachi (KHI)",
        contextNote:
          "Explore 21-day economy and silver blocks departing Jinnah International Airport.",
      },
      {
        href: "/umrah-packages/from-islamabad",
        label: "Umrah Packages from Islamabad (ISB)",
        contextNote:
          "Check Twin Cities and KP group schedules for 20-night stays.",
      },
      {
        href: "/hotels/makkah",
        label: "Makkah Shuttle vs Walking Hotels",
        contextNote:
          "Verify exact Haram meter distances before choosing an economy property.",
      },
      {
        href: "/custom-umrah",
        label: "Custom 21-Day Budget Planner",
        contextNote:
          "Combine a short-term visa with custom hotels and coach or rail transfers.",
      },
    ],
  },
  {
    slug: "saudi-visa-bio-app-fingerprint-guide-pakistan",
    title: "Saudi Visa Bio App Guide for Pakistani Pilgrims (Step by Step)",
    breadcrumbTitle: "Saudi Visa Bio App Guide",
    seoTitle: "Saudi Visa Bio App Guide Pakistan",
    seoDescription:
      "Enroll fingerprints and NFC passport scans at home in Pakistan using the Saudi Visa Bio app: fix camera glare, age exemptions (under 6 & 80+), and desk tips.",
    category: "visa_and_nusuk",
    spokeKeys: ["visa", "lahore"],
    readingMinutes: 7,
    publishedAt: "2026-11-20",
    updatedAt: "2026-12-06",
    featured: true,
    summary:
      "Pakistani Umrah applicants aged 6 years and older can complete mandatory fingerprint and facial biometric enrollment remotely from home via the official Saudi Visa Bio smartphone app, eliminating routine queues at Etimad or Tasheer centers when passport chips and lighting are captured correctly.",
    arabicTerm: {
      arabic: "تَأْشِيرَةُ الْعُمْرَةِ الْإِلِكْتِرُونِيَّةُ",
      transliteration: "Ta'shirat al-Umrah al-Iliktruniyyah",
      meaning: "Electronic Umrah Entry Visa",
    },
    keyTakeaways: [
      "Saudi Visa Bio enrollment links directly to your Umrah visa application filed by an authorized operator; install only the official Ministry of Foreign Affairs app on Android or iPhone.",
      "Applicants under 6 years old and senior pilgrims aged 80 years or older qualify for standard biometric exemptions, though clear passport photo submissions remain required.",
      "Place your Pakistani passport flat on a matte dark surface under indirect daylight (zero overhead bulb glare) when capturing the MRZ barcode and scanning the NFC chip.",
      "Families visiting Askari 10, Lahore Cantt receive complimentary in-person lighting and NFC scan assistance on our desk tablets for elderly parents.",
    ],
    sections: [
      {
        id: "who-needs-saudi-visa-bio",
        heading: "Who Must Enroll on Saudi Visa Bio in Pakistan",
        paragraphs: [
          "The Kingdom of Saudi Arabia collects ten-finger prints and facial liveness images from international Umrah visa applicants before issuing MOFA approval or accelerating port clearance in Jeddah and Madinah. Rather than requiring every family across Lahore, Multan, Sialkot, Karachi, or Peshawar to book in-person biometric center appointments, the official Saudi Visa Bio mobile application uses your smartphone camera and Near-Field Communication (NFC) reader to capture biometric credentials remotely.",
          "Under standard consular practice, children under 6 years old and elderly citizens aged 80 years and above do not submit fingerprint scans via Saudi Visa Bio. All travelers aged 6 through 79 holding standard Pakistani machine-readable or e-passports must complete a clean enrollment before visa issuance finalizes. Note that downloading the app alone does not issue an e-visa: your authorized agency still processes the underlying Masar/Nusuk Hotel BRN and MOFA dossier.",
        ],
      },
      {
        id: "four-step-smartphone-walkthrough",
        heading: "4-Step Saudi Visa Bio Smartphone Enrollment Walkthrough",
        paragraphs: [
          "Use a newer iPhone (iPhone 8 or later running current iOS) or an Android handset equipped with verified NFC hardware and an unobstructed rear camera. Remove bulky metallic or MagSafe phone cases before attempting the NFC passport chip step so the antenna makes clean contact.",
        ],
        table: {
          caption:
            "Saudi Visa Bio enrollment sequence and common Pakistani troubleshooting fixes",
          columns: [
            "Enrollment Step",
            "Exact Phone Action",
            "Common Rejection / Failure Cause",
            "Verified Fix at Lahore Desk",
          ],
          rows: [
            [
              "Step 1: Email & Visa Order",
              "Register the exact email address submitted on your agency visa form and scan the visa reference barcode",
              "Typing a second personal Gmail address that mismatches your MOFA dossier",
              "Copy your exact email ID from the agency WhatsApp summary",
            ],
            [
              "Step 2: Passport MRZ Scan",
              "Align the bio-data page inside the green frame until the 2 bottom MRZ lines lock automatically",
              "Ceiling fan bulb reflecting off laminated Pakistani passport plastic",
              "Move beside a shaded daytime window on a dark matte table",
            ],
            [
              "Step 3: NFC Chip Verification",
              "Hold the back top edge of your phone steady against the closed passport cover for 5 to 10 seconds",
              "Older non-NFC budget Android phone or thick magnetic phone cover",
              "Switch to a relative's NFC phone or visit our Askari 10 counter",
            ],
            [
              "Step 4: Face & 4+4+2 Fingerprints",
              "Align face in neutral expression, then photograph left four fingers, right four fingers, and two thumbs over neutral backdrop",
              "Shadow across fingertips, henna discoloration, or dry cracked skin lines",
              "Wash hands with moisturizer 10 min prior and angle fingers evenly",
            ],
          ],
        },
      },
      {
        id: "fixing-elderly-fingerprint-issues",
        heading: "Helping Elderly Parents with Faded Fingerprints or Dry Skin",
        paragraphs: [
          "Many Pakistani senior citizens aged 65 to 79 experience faded fingerprint ridges from decades of manual work or dry skin, causing the Saudi Visa Bio camera to reject repeated left-hand or thumb captures. Never try to photograph fingerprints under harsh flash or hold fingers too close to the lens, which blurs ridge contrast.",
          "Instead, gently apply a tiny drop of plain non-greasy hand lotion ten minutes before enrollment, wipe hands dry with a clean towel, hold fingers slightly apart against a matte dark cloth or wooden tabletop at arm's length, and ensure uniform natural daylight from the side. If repeated phone attempts still fail due to worn ridges or a damaged passport chip, our Lahore desk guides you promptly toward an alternate biometric center escalation so your departure date stays protected.",
        ],
        checklist: [
          "Confirm your phone model has active NFC turned on inside Settings before starting the enrollment session.",
          "Inspect the bottom two machine-readable lines of your Pakistani passport for ink smudges or lamination peeling.",
          "Screenshot the green confirmation reference screen upon completion and forward it to your Al Ramlah WhatsApp coordinator.",
          "Ensure women wearing hijab keep the full facial oval (forehead hairline to chin) visible without shadows during selfie liveness.",
        ],
      },
      {
        id: "linking-visa-bio-to-moFA",
        heading: "From Biometric Completion to Printable Saudi E-Visa",
        paragraphs: [
          "Once Saudi Visa Bio displays a green completion confirmation, the biometric token attaches automatically to your pending passport record inside Saudi Ministry of Foreign Affairs systems. Combined with our verified Nusuk Hotel Booking Reference Number (BRN) and confirmed return airline sector, MOFA e-visa approval typically clears promptly outside peak Ramadan bottlenecks.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "Can I use one smartphone to complete Saudi Visa Bio for my entire family in Pakistan?",
        answer:
          "Yes. One NFC-enabled smartphone can enroll multiple family members by completing each applicant's visa order separately using the email address linked to their respective MOFA visa request.",
      },
      {
        question:
          "What should I do if my Pakistani passport does not have an NFC chip?",
        answer:
          "Standard older non-electronic machine-readable Pakistani passports without an embedded biometric NFC chip skip or bypass NFC reading according to app prompts, or may require manual biometric verification at a designated center if prompted by MOFA.",
      },
      {
        question:
          "Are children under 6 and grandparents over 80 exempt from Saudi Visa Bio fingerprints?",
        answer:
          "Yes. Under standard Saudi consular exemptions, children under 6 years old and elderly pilgrims aged 80 years and older are exempt from smartphone fingerprint scans while still needing valid passports, e-visas, and digital photos.",
      },
      {
        question:
          "Does completing Saudi Visa Bio automatically grant my Umrah e-visa?",
        answer:
          "No. Saudi Visa Bio only submits your biometric identity record. Your Umrah e-visa still requires operator filing with mandatory Saudi medical insurance, confirmed return flights, and a linked Nusuk Hotel BRN.",
      },
    ],
    contextualLinks: [
      {
        href: "/umrah-visa",
        label: "Saudi Umrah E-Visa Rates & Checklist",
        contextNote:
          "Review fixed Short-Term and Long-Term PKR visa pricing and health insurance coverage.",
      },
      {
        href: "/custom-umrah?preset=visa_only",
        label: "Start Fixed-PKR Visa-Only Request",
        contextNote:
          "Compute exact per-passport PKR rates from your KSA arrival and departure dates.",
      },
      {
        href: "/umrah-packages/from-lahore",
        label: "Lahore Umrah Batches with Desk Support",
        contextNote:
          "Get free in-person Saudi Visa Bio assistance at our Askari 10 Lahore Cantt office.",
      },
      {
        href: "/faq",
        label: "Complete Saudi Visa & Travel FAQs",
        contextNote:
          "Read verified answers on NADRA vaccination cards, Mahram rules, and passport validity.",
      },
    ],
  },
  {
    slug: "nusuk-rawdah-permit-booking-guide-pakistani-pilgrims",
    title: "Nusuk Rawdah Permit Booking Guide for Pakistani Pilgrims",
    breadcrumbTitle: "Nusuk Rawdah Permit Guide",
    seoTitle: "Nusuk Rawdah Permit Booking Guide",
    seoDescription:
      "Book Al-Rawdah al-Sharifah permits on the official Nusuk app from Pakistan: 365-day rule vs Instant Track windows, Ladies Gate timings, and entry tips.",
    category: "visa_and_nusuk",
    spokeKeys: ["visa", "hotels", "ziyarat"],
    readingMinutes: 7,
    publishedAt: "2026-11-21",
    updatedAt: "2026-12-06",
    summary:
      "Entry into Al-Rawdah al-Sharifah (Riyadh ul-Jannah) inside Masjid an-Nabawi is strictly regulated through digital QR permits issued inside the official Nusuk mobile app, with separate men's and women's time blocks, a 365-day cooldown on standard bookings, and frequent Instant Track releases once near Madinah.",
    arabicTerm: {
      arabic: "الرَّوْضَةُ الشَّرِيفَةُ",
      transliteration: "Al-Rawdah al-Sharifah",
      meaning: "The Noble Garden inside Masjid an-Nabawi",
    },
    keyTakeaways: [
      "Create your Nusuk account only AFTER your Saudi Umrah e-visa is issued so your visa number, border/entry record, and Pakistani passport match cleanly.",
      "Standard Scheduled Permits carry a once-per-365-days rule per passport; keep your QR window carefully protected against accidental cancellations.",
      "If scheduled slots show full before departure, Nusuk's Instant Track releases fresh same-hour cancellations every 20 minutes once your phone enters Madinah proximity.",
      "Men enter through dedicated Southern / Gate 37 courtyard lanes, while women access designated Ladies courtyard corridors near Northern Gate 25 and Gate 38.",
    ],
    sections: [
      {
        id: "how-nusuk-rawdah-accounts-work",
        heading: "Setting Up Your Nusuk Account Before Leaving Pakistan",
        paragraphs: [
          "The official Nusuk mobile application (developed by Saudi authorities for Haramain pilgrims) manages every entry appointment to Al-Rawdah al-Sharifah, the sacred space between the blessed pulpit and the Prophet's Chamber inside Masjid an-Nabawi. Because Nusuk validates your identity directly against active Ministry of Foreign Affairs (MOFA) visa records, trying to register before your Umrah e-visa is issued produces a mismatch error.",
          "As soon as Al Ramlah Travels delivers your approved PDF e-visa, download Nusuk on the traveler's personal smartphone, select Visitor / International Pilgrim, enter your Pakistani passport number, nationality (Pakistan), visa number, and date of birth, and verify via OTP email. Elderly parents without smartphones may be added as companions under a son's or daughter's primary Nusuk account so one family member presents QR passes for parents at the courtyard checkpoint.",
        ],
      },
      {
        id: "scheduled-vs-instant-track-timing",
        heading: "Scheduled Permits vs Instant Track Windows in Madinah",
        paragraphs: [
          "Nusuk releases regular Scheduled Permits periodically on Fridays and at the start of Hijri weeks. When a slot fills up weeks before Ramadan or winter school holidays, many Pakistani families panic unnecessarily. In practice, Nusuk operates a live Instant Track feature that recycles unused or canceled permits every twenty minutes once GPS confirms you are physically within Madinah.",
        ],
        table: {
          caption:
            "Comparison of Nusuk Rawdah booking pathways and operational rules",
          columns: [
            "Permit Channel",
            "When Slots Open",
            "Eligibility Rule",
            "Best Strategy for Families",
          ],
          rows: [
            [
              "Scheduled Nusuk Permit",
              "Weekly / bi-weekly calendar drops (~12:00 PM to 4:00 PM AST)",
              "Strict 1 permit per 365 days once scanned at gate",
              "Monitor every Friday afternoon after e-visa issuance",
            ],
            [
              "Instant Track (GPS Near Mosque)",
              "Refreshes dynamically every 20 minutes while in Madinah",
              "Available if no active 365-day Rawdah visit was scanned",
              "Check app 5 min past every :00, :20, and :40 mark inside hotel Wi-Fi",
            ],
            [
              "Senior & Wheelchair Lane",
              "Requires valid Nusuk QR permit for exact time slot",
              "Push-wheelchair / motorized scooter allowed via designated ramp",
              "Book Northern Markaziyah hotel near Gate 25 for effortless roll-in",
            ],
          ],
        },
      },
      {
        id: "mens-vs-womens-rawdah-etiquette",
        heading: "Separate Men's & Women's Gate Corridors and Timing Windows",
        paragraphs: [
          "Masjid an-Nabawi separates men's and women's Rawdah visiting blocks by day and night schedules so every pilgrim receives unhurried prayer space. Women's Rawdah entry windows typically operate during mid-morning hours (roughly 6:00 AM to 11:00 AM AST) and late night periods (roughly 9:30 PM until Fajr), whereas men's windows occupy remaining daytime and overnight blocks between congregational prayers.",
          "Female travelers and families should strongly consider Madinah hotels in the Northern Markaziyah zone near Ladies Gate 25 (Bab Uthman / Gate 38 courtyard approaches) so sisters and elderly mothers walk less than 150 meters along level marble tiles straight to the Rawdah staging lanes. Arrive 30 minutes ahead of your QR timestamp with your phone screen brightness turned up and passport PDF saved offline in case courtyard cellular networks slow down.",
        ],
        checklist: [
          "Do not cancel a booked Rawdah permit lightly: repeated last-minute cancellations can temporarily restrict rebooking.",
          "Carry a spare power bank and keep Nusuk logged in before entering outer mosque security gates.",
          "Never trust third-party WhatsApp sellers claiming to sell paid Rawdah permits: official Nusuk Rawdah permits are 100 percent free.",
          "Use calm silence inside the carpeted green zone and keep two short rak'ahs brief so fellow pilgrims also get space to pray.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "How much does a Nusuk Rawdah permit cost for Pakistani pilgrims?",
        answer:
          "Official Al-Rawdah al-Sharifah permits booked through the Nusuk app are completely free of charge. Never pay third parties claiming to sell guaranteed Rawdah QR passes.",
      },
      {
        question:
          "Can one phone carry Nusuk Rawdah permits for elderly parents?",
        answer:
          "Yes. You can link parents or spouses as companions inside your primary Nusuk account using their visa and passport numbers, allowing you to show QR permits together when entering the same gender gate or separately by forwarding screenshots.",
      },
      {
        question:
          "How often can a pilgrim visit Al-Rawdah al-Sharifah with a Nusuk permit?",
        answer:
          "Standard Nusuk rules enforce a 365-day cooldown after a scanned scheduled Rawdah entry, though short-notice Instant Track availability inside Madinah should always be checked directly inside the official app.",
      },
      {
        question:
          "Can pilgrims in wheelchairs enter Al-Rawdah al-Sharifah?",
        answer:
          "Yes. Wheelchair users holding a valid Nusuk QR permit for their gender's active window are guided along dedicated accessible lanes into the Rawdah floor.",
      },
    ],
    contextualLinks: [
      {
        href: "/hotels/madinah",
        label: "Madinah Markaziyah & Gate 25 Hotels",
        contextNote:
          "Compare hotels steps away from Masjid an-Nabawi Ladies Gate 25 and Rawdah lanes.",
      },
      {
        href: "/ziyarat/madinah",
        label: "Sacred Madinah Ziyarat Guide",
        contextNote:
          "Plan Masjid Quba, Mount Uhud, and Seven Mosques visits around your Rawdah time slot.",
      },
      {
        href: "/umrah-visa",
        label: "Saudi Umrah E-Visa Timeline",
        contextNote:
          "Get your MOFA visa issued early so your Nusuk Rawdah calendar unlocks before departure.",
      },
      {
        href: "/custom-umrah",
        label: "Plan Madinah-First Custom Umrah",
        contextNote:
          "Land directly at Madinah Airport (MED) when prioritizing early Rawdah access.",
      },
    ],
  },
  {
    slug: "umrah-with-elderly-parents-wheelchair-haram-guide",
    title: "Umrah with Elderly Parents: Wheelchair & Haram Access Guide",
    breadcrumbTitle: "Umrah with Elderly Parents",
    seoTitle: "Umrah with Elderly Parents Guide",
    seoDescription:
      "Protect elderly parents on Umrah: pick 0m flat courtyard hotels over hillside walks, electric Haram wheelchairs, Madinah-first MED routing, and private SUVs.",
    category: "family_and_diaspora",
    spokeKeys: ["hotels", "lahore", "ziyarat"],
    readingMinutes: 8,
    publishedAt: "2026-11-22",
    updatedAt: "2026-12-06",
    summary:
      "Planning Umrah for aging parents requires prioritizing flat courtyard proximity (0m to 200m) over misleading straight-line map distances, flying Madinah-first into MED for gentle acclimation, booking electric two-seater Haram carts on upper Tawaf floors, and pairing private GMC or Staria vans with low step-in heights.",
    arabicTerm: {
      arabic: "وَبِالْوَالِدَيْنِ إِحْسَانًا",
      transliteration: "Wa bil-walidayni ihsana",
      meaning: "And show utmost excellence and kindness to parents",
    },
    keyTakeaways: [
      "Makkah topography is hilly: a 400-meter hotel up steep Ajyad Al-Sadd or Al-Hafayer inclines exhausts arthritic knees far more than a flat Clock Tower or Jabal Omar courtyard exit.",
      "Always fly Madinah-first (LHE/ISB/KHI into MED) for seniors over 65 so parents recover from jetlag in flat Markaziyah surroundings before putting on Ihram for Makkah.",
      "Official Haram mobility services provide dedicated electric carts (two-seater and single-seater) on upper mezzanine levels for Tawaf and Sa'i when ground Mat'af congestion peaks.",
      "Request airport airline wheelchair assistance (WCHR/WCHS) at least 72 hours before departure and choose private Hyundai Staria or GMC Yukon transfers rather than tall group buses.",
    ],
    sections: [
      {
        id: "makkah-topography-and-hotel-traps",
        heading: "Avoiding Steep Makkah Inclines and Hidden Elevator Queues",
        paragraphs: [
          "The most common mistake Pakistani families make when booking Umrah for parents is choosing a hotel strictly by a headline meter figure. Unlike Madinah, Masjid al-Haram sits inside a natural valley ringed by granite ridges. Several hotels advertised at 400 to 600 meters sit partway up steep hills in Ajyad Al-Sadd, Rey Bakhsh, or Al-Hafayer. Pushing a manual wheelchair up a 12-degree slope in 38-degree afternoon heat turns five daily prayers into an exhausting ordeal.",
          "For seniors with knee pain, cardiac care, or limited stamina, prioritize Abraj Al-Bait (Clock Tower courtyard), Jabal Omar flat promenade towers, or level Ibrahim Al Khalil Street properties within 0m to 250m. Also verify elevator bank design: massive high-rise Clock Tower complexes often require two elevator transfers (residential tower to podium mall, then podium to courtyard), so families wanting minimal corridor time should verify single-lift ground exits or ground-floor wheelchair rooms.",
        ],
      },
      {
        id: "madinah-first-routing-for-seniors",
        heading: "Why Madinah-First Routing Protects Senior Energy",
        paragraphs: [
          "Landing directly at Prince Mohammad bin Abdulaziz Airport in Madinah (MED) transforms the entire family journey. You clear immigration at a calm modern terminal, ride just 25 minutes in a private vehicle straight to flat Markaziyah hotels, and help parents pray calmly in Masjid an-Nabawi without immediately changing into Ihram cloths.",
          "After 5 to 7 peaceful nights in Madinah, your parents bathe at the hotel, wear Ihram comfortably in warm hotel suites, pause briefly at Masjid Dhul-Hulayfah (Abyar Ali) just 15 minutes south of the mosque for two rak'ahs and Umrah Niyyah, and travel seamlessly down to Makkah via the Haramain High-Speed Train (2 hours 20 minutes) or a smooth private GMC Yukon / Hyundai Staria.",
        ],
        table: {
          caption:
            "Senior mobility comparison across Makkah, Madinah, and Haramain transfer options",
          columns: [
            "Mobility Element",
            "Recommended Senior Choice",
            "What to Avoid",
            "Practical Caregiver Tip",
          ],
          rows: [
            [
              "Makkah Hotel Zone",
              "Flat Clock Tower courtyard, Jabal Omar, or lower Ajyad (0m to 250m)",
              "Hilly outer Ajyad slopes or 24/7 shuttle buses requiring stairs",
              "Confirm step-free lobby ramp and nearby prayer hall with AC",
            ],
            [
              "Madinah Hotel Zone",
              "Northern Markaziyah (Gate 21 to 25) or Southern Courtyard (Gate 310)",
              "Hotels across outer Ring Road requiring highway crossings",
              "Gate 25 keeps elderly mothers steps from Ladies courtyard ramps",
            ],
            [
              "Tawaf & Sa'i Carts",
              "Upper-level electric Haram mobility carts or licensed pushers",
              "Manual wheelchairs inside crowded ground Mat'af during Maghrib",
              "Book electric golf-style carts early after Fajr or late after midnight",
            ],
            [
              "KSA Road Vehicle",
              "Hyundai Staria (low sliding door) or GMC Yukon XL",
              "High-step 49-seat group coaches with shared stop delays",
              "Ensure vehicle trunk fits folded wheelchair plus 4+ family bags",
            ],
          ],
        },
      },
      {
        id: "haram-wheelchair-and-health-packing",
        heading: "Haram Electric Carts, Airport WCHR & Medical Preparation",
        paragraphs: [
          "During Tawaf and Sa'i, elderly pilgrims may perform the entire Umrah seated in a manual wheelchair or electric cart operated by an official Haram mobility guide, or pushed gently by a son or daughter on the dedicated upper wheelchair mezzanine floors. Upper-floor marble tracks maintain wide turning radii, shade, drinking Zamzam dispensers, and air-conditioned Sa'i ramps between Safa and Marwah.",
          "On Pakistani departure flights from Lahore, Karachi, or Islamabad, request WCHR (wheelchair to aircraft door) or WCHS (aisle chair up cabin steps) through our ticketing desk when issuing your ticket. Pack prescription diabetes, blood pressure, and heart medications in original pharmacy boxes inside hand carry alongside a brief doctor's prescription letter.",
        ],
        checklist: [
          "Confirm airline wheelchair codes (WCHR/WCHS) 72+ hours prior to both outbound and KSA return sectors.",
          "Carry a lightweight foldable travel wheelchair (~9 kg) labeled with ribbon for gate-check convenience.",
          "Pack compression socks, unscented petroleum jelly (for Ihram chafing), and insulated 500ml water flasks.",
          "Perform Umrah after Isha (11:00 PM to 3:00 AM AST) when marble floors cool and mezzanine crowds thin.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "Is an electric wheelchair cart allowed during Tawaf and Sa'i in Makkah?",
        answer:
          "Yes. Official Haram mobility electric carts operate on dedicated mezzanine levels above the ground Mat'af, with single-rider and two-rider options available via official Haram service desks and apps.",
      },
      {
        question:
          "Which Madinah hotel area is easiest for an elderly mother using a wheelchair?",
        answer:
          "Northern Markaziyah hotels positioned opposite Gates 21 through 25 offer flat level marble courtyard entry directly toward Ladies prayer halls and Rawdah staging entrances.",
      },
      {
        question:
          "Should we choose Jeddah-first or Madinah-first for parents over 70 years old?",
        answer:
          "Madinah-first into MED is strongly recommended for seniors over 70 because it removes immediate airport-to-Ihram pressure and allows calm rest on flat courtyards before moving to Makkah.",
      },
      {
        question:
          "Can a foldable wheelchair fit inside a Hyundai Staria or GMC Yukon with luggage?",
        answer:
          "Yes. Both Hyundai Staria and GMC Yukon XL easily accommodate a folded wheelchair alongside family suitcases for 3 to 5 passengers, whereas standard Sedans struggle with both a wheelchair and multiple large bags.",
      },
    ],
    contextualLinks: [
      {
        href: "/hotels/makkah",
        label: "Compare Flat Makkah Courtyard Hotels",
        contextNote:
          "Filter Makkah stays by exact Haram meters and wheelchair suitability.",
      },
      {
        href: "/hotels/madinah",
        label: "Compare Madinah Markaziyah Hotels",
        contextNote:
          "Explore Northern Courtyard properties steps from Ladies Gate 25.",
      },
      {
        href: "/custom-umrah?citySequence=madinah_makkah",
        label: "Build Madinah-First Senior Umrah",
        contextNote:
          "Pre-configure a Madinah-arrival itinerary with private low-step transport.",
      },
      {
        href: "/ziyarat/makkah",
        label: "Senior-Friendly Makkah Ziyarat Guide",
        contextNote:
          "Plan comfortable curbside vehicle tours with zero mountain climbing.",
      },
    ],
  },
  {
    slug: "family-umrah-with-kids-and-infants-packing-and-bed-rules",
    title: "Family Umrah with Kids & Infants: Bed, Seat & Packing Rules",
    breadcrumbTitle: "Family Umrah Kids & Infant Rules",
    seoTitle: "Family Umrah with Kids & Infant Rules",
    seoDescription:
      "Clear guide for Pakistani families traveling to Umrah with children (2 to 11 yrs) and infants (<2 yrs): bed and seat counts, infant airfare, strollers & visas.",
    category: "family_and_diaspora",
    spokeKeys: ["packages", "hotels", "visa"],
    readingMinutes: 7,
    publishedAt: "2026-11-23",
    updatedAt: "2026-12-06",
    summary:
      "Pakistani and Saudi hospitality contracts draw a sharp line at age 2 and age 12: Infants under 2 years require passports, Saudi visas, and lap-infant airfare while taking 0 hotel beds and 0 coach seats, whereas Children aged 2 to 11 occupy full vehicle seats and standard beds unless a Child Without Bed package rule applies.",
    arabicTerm: {
      arabic: "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ",
      transliteration: "Rabbana hab lana min azwajina wa dhurriyyatina qurrata a'yun",
      meaning: "Our Lord, grant us from our spouses and offspring comfort to our eyes",
    },
    keyTakeaways: [
      "Hotel room beds and road transport seats strictly count Adults (12+ yrs) + Children (2 to 11 yrs). Infants (< 2 yrs) occupy 0 beds and 0 vehicle seats.",
      "Total visa passport count equals Adults + Children + Infants: even a newborn baby MUST hold a separate Pakistani passport and approved Saudi Umrah e-visa before travel.",
      "Never exceed 1 lap infant per adult traveler on Saudi flights (Aviation safety rule: 1 infant <= 1 adult).",
      "Compact folding travel strollers are permitted inside outer Haramain courtyards and designated Sa'i upper levels, while baby carriers work best inside crowded Mat'af lanes.",
    ],
    sections: [
      {
        id: "infant-vs-child-bed-seat-accounting",
        heading: "Infant (<2 Yrs) vs Child (2 to 11 Yrs) Accounting Explained",
        paragraphs: [
          "Family trip budgeting often gets confusing when agencies quote adult rates without clarifying how infants and school-age kids map into hotel rooms and airport vans. Across Al Ramlah Travels' Custom Journey Builder, Group Umrah Packages, and Standalone Group Tickets, age brackets follow strict international aviation and Saudi hospitality rules.",
          "First, every traveler regardless of age (including newborn infants) must appear on the Saudi Umrah e-visa manifest (`Adults + Children + Infants`). Second, when calculating private or shared hotel beds and private Sedan, SUV, or HiAce vehicle seats, only `Adults + Children` count toward bed and seat capacities. Third, in select fixed-departure group packages, parents traveling with one child aged 2 to 5 may request the Child Without Bed rate when sharing existing Double or Triple hotel beds while keeping a dedicated flight seat.",
        ],
        table: {
          caption:
            "Traveler age matrix for Saudi Umrah visas, flights, hotel beds, and transport seats",
          columns: [
            "Age Category",
            "Saudi E-Visa Required",
            "Flight Ticket Rule",
            "Hotel Bed & Coach Seat Count",
          ],
          rows: [
            [
              "Adult (12+ years)",
              "Yes (Full passport + Visa Bio)",
              "Full Adult Fare",
              "1 Full Bed + 1 Vehicle Seat",
            ],
            [
              "Child with Bed (2 to 11 years)",
              "Yes (Visa Bio required if age 6+)",
              "Child Fare (~75% to 100% on group blocks)",
              "1 Full Bed + 1 Vehicle Seat",
            ],
            [
              "Child Without Bed (Group Pkg Option)",
              "Yes (Visa Bio required if age 6+)",
              "Full Seat Required on Flight",
              "0 Extra Hotel Bed (shares parents' bed) + 1 Bus Seat",
            ],
            [
              "Infant (< 2 years at return date)",
              "Yes (Exempt from Visa Bio fingerprints)",
              "Published Infant Lap Tariff (0 cabin seat)",
              "0 Hotel Beds + 0 Vehicle Seats (baby crib on hotel request)",
            ],
          ],
        },
      },
      {
        id: "strollers-carriers-and-haram-etiquette",
        heading: "Using Strollers and Baby Carriers Inside the Two Holy Mosques",
        paragraphs: [
          "Navigating Masjid al-Haram and Masjid an-Nabawi with children becomes joyful when you match gear to each zone. Outside on the white marble plazas and walking back to Clock Tower or Markaziyah hotels, a compact cabin-foldable stroller (like a lightweight umbrella or tri-fold stroller) protects toddlers from heat and tired legs. Inside Masjid al-Haram ground-floor Mat'af, however, strollers are barred during busy prayer waves to prevent crowding.",
          "When performing Tawaf on the ground floor with an infant or toddler, use a secure ergonomic front baby carrier or carry your child in turns while performing Sa'i with the stroller on designated upper levels where stroller lanes run smoothly. Always keep a printed family emergency card inside your child's pocket or wrist strap showing your Madinah/Makkah hotel name and parent WhatsApp numbers.",
        ],
      },
      {
        id: "smart-family-packing-and-health",
        heading: "Practical Packing & Child Health Checklist from Pakistan",
        paragraphs: [
          "Pack familiar Pakistani infant formula tins, diapers for the first 48 hours, pediatric fever/electrolyte syrups (with doctor notes for liquid security), and light breathable cotton layers inside your cabin bag. Pharmacies across Clock Tower and Madinah Markaziyah carry international diapers and baby supplies 24/7, so avoid overpacking bulky boxes from Lahore.",
        ],
        checklist: [
          "Verify your infant remains under 24 months old on the RETURN flight date from KSA; turning 2 mid-trip requires a child seat.",
          "Carry original NADRA Birth Certificate / FRC alongside B-Form copies if parents have differing passport surnames.",
          "Pack lightweight sun hats, pediatric ORS sachets, and zip-lock snack bags for post-Fajr walks.",
          "Book a private Triple or Quad room (instead of Sharing) so children sleep undisturbed between late-night prayers.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "Do infants under 2 years need their own Pakistani passport and Saudi Umrah visa?",
        answer:
          "Yes. Every infant traveling from Pakistan must hold an individual machine-readable passport and an approved Saudi Umrah e-visa before boarding, even though they travel on a parent's lap.",
      },
      {
        question:
          "Why does the Custom Journey Builder require Adults >= Infants?",
        answer:
          "Aviation safety regulations permit at most one lap infant per accompanying adult passenger, so a family booking 2 infants must include at least 2 adult travelers.",
      },
      {
        question:
          "If we book a private Sedan for 3 adults and 1 infant, do we need a larger car?",
        answer:
          "Seat capacity counts only Adults + Children (3 seats), so 3 adults + 1 infant fit inside a 4-seat Sedan seating limit; however, check luggage capacity if carrying a stroller plus 4 large suitcases, where a Camry or Hyundai Staria avoids trunk crowding.",
      },
      {
        question:
          "Are children under 12 required to pay full hotel prices on custom Umrah quotes?",
        answer:
          "On private hotel quotes, rooms are priced per room (Double, Triple, or Quad) rather than per child, so whether 2 adults bring 1 infant or 1 child sharing existing bedding often keeps the same room configuration.",
      },
    ],
    contextualLinks: [
      {
        href: "/custom-umrah",
        label: "Configure Family Custom Umrah Plan",
        contextNote:
          "Test exact Adults, Children, and Infant counts with automatic bed and vehicle seat sizing.",
      },
      {
        href: "/umrah-packages/from-lahore",
        label: "Family Umrah Packages from Lahore",
        contextNote:
          "Compare private Quad, Triple, and Child-Without-Bed group options.",
      },
      {
        href: "/group-tickets",
        label: "Family Group Air Tickets in PKR",
        contextNote:
          "Check published Adult, Child, and Infant airfares across confirmed airline blocks.",
      },
      {
        href: "/hotels/makkah",
        label: "Family Courtyard Hotels in Makkah",
        contextNote:
          "Pick short-walk hotels so tired toddlers can rest quickly between Salah.",
      },
    ],
  },
  {
    slug: "walking-distance-vs-shuttle-hotels-makkah-madinah",
    title: "Walking Distance vs Shuttle Hotels in Makkah & Madinah",
    breadcrumbTitle: "Walking vs Shuttle Hotels",
    seoTitle: "Walking vs Shuttle Haramain Hotels",
    seoDescription:
      "Compare 0m to 500m walking hotels near Masjid al-Haram against 24/7 Kudai shuttle properties: realistic prayer walk times, Ramadan gaps, and senior comfort.",
    category: "hotels_and_transport",
    spokeKeys: ["hotels", "packages", "lahore"],
    readingMinutes: 8,
    publishedAt: "2026-11-24",
    updatedAt: "2026-12-06",
    summary:
      "Choosing between walking-distance Haramain hotels (0m to 600m) and 24/7 shuttle properties (1 km to 3 km) hinges on whether you prioritize effortless five-time mosque return between prayers or lower nightly hotel rates for agile young adults.",
    arabicTerm: {
      arabic: "جِوَارُ الْبَيْتِ الْحَرَامِ",
      transliteration: "Jiwar al-Bayt al-Haram",
      meaning: "Proximity and neighborhood of the Sacred House",
    },
    keyTakeaways: [
      "Makkah shuttle buses drop passengers at outer Haram bus hubs (such as Kudai or Jabal Al-Kaaba), still requiring a 350m to 550m walk across outer security plazas to reach prayer mats.",
      "During Maghrib, Isha, and Friday Jumuah peaks, shuttle bus boarding queues often pause for 20 to 40 minutes while pedestrian walkways allow immediate quiet departure after Salah.",
      "In Madinah, Markaziyah walking properties sit within 50m to 500m across completely flat marble tiles, making true courtyard walking far cheaper in Madinah than in Makkah.",
      "Split-strategy tip: many value-conscious Pakistani families choose a budget 400m walking or shuttle hotel in Makkah while upgrading Madinah to Northern Markaziyah near Gate 25.",
    ],
    sections: [
      {
        id: "true-door-to-carpet-time",
        heading: "Door-to-Prayer-Carpet Time: Beyond Marketing Meter Labels",
        paragraphs: [
          "Travel brochures across Pakistan frequently advertise hotels simply as 500 meters or 900 meters from Haram without distinguishing vertical elevator time, slope gradient, or actual gate entry. In Makkah, distance splits into four distinct rings: Zero-Meter Courtyard towers (Abraj Al-Bait Clock Tower, Hilton Suites Jabal Omar, Swissotel), Inner Walking Streets (300m to 650m along flat Ibrahim Al Khalil Road or Ajyad), Outer Walkable Hills (700m to 1,100m), and Dedicated 24/7 Shuttle Zones (Kudai, Al-Hijrah, Mahbas Al-Jinn, and Aziziya).",
          "Crucially, even a 24/7 shuttle hotel does not deposit you inside Masjid al-Haram's prayer carpet. Municipal traffic regulations restrict hotel buses to designated transit bays several hundred meters outside the King Abdulaziz or Marwah gates. Counting bus waiting time, traffic pauses around Azan, and the walk from the bus bay to wudu stations, a shuttle trip routinely takes 25 to 40 minutes each way versus 4 to 10 minutes from a true inner walking hotel.",
        ],
        table: {
          caption:
            "Realistic comparison of Makkah walking corridors vs 24/7 shuttle zones",
          columns: [
            "Hotel Tier",
            "True Walk to Prayer Mat",
            "Peak Maghrib / Jumuah Impact",
            "Ideal Pakistani Traveler Profile",
          ],
          rows: [
            [
              "Courtyard 0m to 150m (Clock Tower / Jabal Omar)",
              "3 to 7 minutes via podium escalators",
              "Direct courtyard access; return to hotel room in minutes",
              "Elderly parents, wheelchair users, mothers with infants, VIP seekers",
            ],
            [
              "Inner Flat Walking 300m to 650m (Ibrahim Al Khalil / Ajyad)",
              "8 to 14 minutes on paved pedestrian road",
              "Zero bus queues; abundant Pakistani food & pharmacy shops",
              "Balanced families, couples, and 15-day Silver/Gold group travelers",
            ],
            [
              "Outer Walkable 700m to 1,100m",
              "15 to 22 minutes (verify hill incline first)",
              "Tiring twice daily in May to September afternoon heat",
              "Budget solo travelers or fit youth comfortable with brisk walks",
            ],
            [
              "24/7 Dedicated Shuttle (Kudai / Mahbas Al-Jinn)",
              "15 to 40 minutes total (bus + bay walk)",
              "Temporary road closures pause buses 25 min around Maghrib/Isha",
              "21-day Economy packages and budget youth groups outside Ramadan",
            ],
          ],
        },
      },
      {
        id: "why-madinah-walking-is-more-affordable",
        heading: "Why Madinah Markaziyah Walking Beats Madinah Shuttle Hotels",
        paragraphs: [
          "Unlike Makkah's steep mountains, Al-Madinah al-Munawwarah surrounds Masjid an-Nabawi with the concentric Markaziyah pedestrian plaza, completely flat and paved in shaded marble. Because hundreds of 3-star, 4-star, and 5-star towers sit inside the Markaziyah ring, booking a genuine 150m to 450m walking hotel in Madinah costs dramatically less than comparable courtyard distance in Makkah.",
          "Outside peak Ramadan Last Ten Days, opting for an outer Madinah shuttle hotel beyond the First Ring Road rarely saves enough PKR per person to justify crossing multi-lane highways. Staying inside Markaziyah lets families attend Tahajjud, Fajr, Ishraq, and Rawdah slots comfortably on foot while stopping back at hotel rooms for afternoon naps.",
        ],
      },
      {
        id: "verifying-property-before-deposit",
        heading: "How to Audit Any Hotel Name Before Paying a Package Deposit",
        paragraphs: [
          "Before locking any fixed departure or custom itinerary, verify exact hotel access rather than trusting vague phrases like near Haram or zero-meter view. Confirm whether the property provides its own exclusive coach fleet versus sharing a municipal terminal shuttle, check whether Makkah streets involve uphill climbs toward Rey Bakhsh or Ajyad Al-Sadd, and compare breakfast dining options if seniors need morning medication with food.",
        ],
        checklist: [
          "Check satellite walking path from hotel front door to King Fahd Gate (Gate 79) or King Abdulaziz Gate (Gate 1) rather than aerial radius.",
          "Ask whether shuttle service operates 24/7 every 10 minutes or halts between midnight and Fajr.",
          "Confirm elevator wait reputation for mega-towers during peak Friday Jumuah departure.",
          "Pair a walking Madinah hotel near Ladies Gate 25 whenever female elders or mothers travel in the group.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "Do Makkah shuttle buses run during Ramadan Iftar and Maghrib rush?",
        answer:
          "During heavy Ramadan or Friday Jumuah traffic peaks, Saudi traffic police temporarily close inner tunnel approaches 20 to 40 minutes before and after prayer, so pilgrims on shuttle hotels must travel early and wait in outer courtyards.",
      },
      {
        question:
          "Are Clock Tower hotels always step-free to Masjid al-Haram?",
        answer:
          "Clock Tower (Abraj Al-Bait) properties connect directly onto the Haram plaza, though most require changing once between your tower elevator and the mall/courtyard escalator bank.",
      },
      {
        question:
          "Is 500 meters on Ibrahim Al Khalil Road walkable for healthy adults?",
        answer:
          "Yes. Lower Ibrahim Al Khalil Road is flat, lined with Pakistani restaurants, grocery marts, and shaded overhangs, making 400m to 600m comfortable for healthy adults outside peak noon heat.",
      },
      {
        question:
          "Can I combine a budget Makkah shuttle hotel with a close Madinah walking hotel?",
        answer:
          "Yes. Our Custom Journey Builder allows independent hotel tier selection in Makkah and Madinah so you allocate budget strictly where your family needs it most.",
      },
    ],
    contextualLinks: [
      {
        href: "/hotels/makkah",
        label: "Browse Makkah Hotels by Meter Distance",
        contextNote:
          "Filter Clock Tower, Ibrahim Al Khalil, Ajyad, and shuttle options in Makkah.",
      },
      {
        href: "/hotels/madinah",
        label: "Browse Madinah Markaziyah Hotels",
        contextNote:
          "Compare Northern Courtyard, Ladies Gate 25, and Southern Plaza stays.",
      },
      {
        href: "/umrah-packages/from-lahore/15-days",
        label: "Compare 15-Day Lahore Hotel Combinations",
        contextNote:
          "See live PKR price differences between Economy shuttle and 5-star courtyard packages.",
      },
      {
        href: "/custom-umrah?preset=hotels_only",
        label: "Request Custom Hotel-Only Quote",
        contextNote:
          "Lock verified Nusuk-compliant hotel pairs with Live Rate confirmation.",
      },
    ],
  },
  {
    slug: "haramain-high-speed-train-vs-private-gmc-staria-transfer",
    title: "Haramain High-Speed Train vs Private GMC & Staria Transfers",
    breadcrumbTitle: "Haramain Train vs Private Fleet",
    seoTitle: "Haramain Train vs Private GMC Guide",
    seoDescription:
      "Compare the 300 km/h Haramain High-Speed Railway against private GMC Yukon, Hyundai Staria, and Toyota HiAce transfers for Jeddah, Makkah, and Madinah trips.",
    category: "hotels_and_transport",
    spokeKeys: ["ziyarat", "hotels", "packages"],
    readingMinutes: 8,
    publishedAt: "2026-11-25",
    updatedAt: "2026-12-06",
    summary:
      "Choosing between the 300 km/h Haramain High-Speed Train and a private GMC Yukon, Hyundai Staria, or Toyota HiAce depends on family size, suitcase count, and hotel transfer friction: rail shines for couples and solo flyers between Makkah and Madinah, while private vans win for large families with elderly parents and heavy luggage.",
    arabicTerm: {
      arabic: "قِطَارُ الْحَرَمَيْنِ السَّرِيعُ",
      transliteration: "Qitar al-Haramain al-Sari'",
      meaning: "Haramain High-Speed Railway connecting Makkah, Jeddah, and Madinah",
    },
    keyTakeaways: [
      "Haramain High-Speed Rail slashes the 450 km Makkah to Madinah highway drive from ~5 hours down to ~2 hours 20 minutes rail time, plus ~20 minutes taxi link at each city station.",
      "Strict Haramain Train baggage limits allow only 1 checked suitcase (max 25 kg, max dimensions 65 x 55 x 35 cm) plus 1 small cabin bag per ticketed passenger.",
      "Haramain High-Speed Train covers ONLY intercity legs (JED Airport, Makkah, KAEC, Madinah); local Makkah and Madinah Ziyarat tours still require road Sedan, SUV, or Van transport.",
      "For groups of 4 to 7 adults traveling together with oversized Pakistani suitcases, a private Hyundai Staria or GMC Yukon often matches or beats 5+ train tickets plus station taxis.",
    ],
    sections: [
      {
        id: "door-to-door-time-comparison",
        heading: "True Door-to-Door Time: Station Taxis vs Hotel-to-Hotel Vans",
        paragraphs: [
          "The Haramain High-Speed Railway connects King Abdulaziz International Airport (JED Terminal 1), Makkah (Al-Rusaifah Station), King Abdullah Economic City, and Al-Madinah al-Munawwarah at speeds reaching 300 km/h inside serene air-conditioned coaches. On paper, Makkah to Madinah takes roughly two hours twenty minutes on the rails versus four hours forty-five minutes by private SUV along the Hijrah Expressway.",
          "However, pilgrims must calculate true door-to-door transit time. Because Makkah Station sits roughly 5 km west of Masjid al-Haram and Madinah Station lies about 9 km east of Markaziyah, rail travelers check out of their hotel, load bags into a local taxi or Uber/Careem, pass luggage x-ray screening 30 minutes before train departure, ride the train, and hire another taxi at the arrival station. For couples or 2 to 3 adults packing light, the smooth ride feels effortless; for a family of seven with four elderly seniors and nine heavy bags, loading and unloading three times adds friction compared to one private HiAce picking you up at your hotel lobby and dropping you straight at your next hotel door.",
        ],
        table: {
          caption:
            "Side-by-side comparison of Haramain High-Speed Rail vs Private Road Fleet in KSA",
          columns: [
            "Factor",
            "Haramain High-Speed Train",
            "Private GMC Yukon / Staria",
            "Private Toyota HiAce (10-12 Seats)",
          ],
          rows: [
            [
              "Makkah to Madinah Transit",
              "~2h 20m rail + ~60m station transfers",
              "~4h 30m to 5h highway hotel-to-hotel",
              "~5h highway hotel-to-hotel",
            ],
            [
              "Luggage Allowance",
              "Strict: 1 large bag (<=25kg) + 1 cabin bag per ticket",
              "Fits 5 to 7 full-size suitcases comfortably",
              "Fits 10 to 14 large bags + folded wheelchair",
            ],
            [
              "Miqat Stop Flexibility",
              "No stop: wear Ihram BEFORE boarding train at station",
              "Optional stop at Masjid Dhul-Hulayfah (Abyar Ali) included",
              "Scheduled family stop at Dhul-Hulayfah or Badr",
            ],
            [
              "Ziyarat & Local Excursions",
              "Not applicable (intercity stations only)",
              "Available for Makkah, Madinah, Taif & Badr tours",
              "Ideal for multi-family morning Ziyarat circuits",
            ],
          ],
        },
      },
      {
        id: "ihram-and-miqat-rules-on-train",
        heading: "Wearing Ihram & Passing Miqat When Riding Madinah to Makkah",
        paragraphs: [
          "Pilgrims traveling southbound from Madinah to Makkah via the Haramain High-Speed Train do NOT pause at Masjid Dhul-Hulayfah along the highway because the rail track skirts outside the road complex at 300 km/h. Instead, bathe and change into Ihram garments at your Madinah Markaziyah hotel before boarding your taxi to Madinah Station, pray two sunnah rak'ahs (or make your Umrah Niyyah/Talbiyah on board as the train departs Madinah and approaches the Abyar Ali Miqat parallel ~10 minutes south of the station).",
          "In contrast, a private Camry, Hyundai Staria, GMC Yukon, or Toyota HiAce lets your driver pull directly into the Masjid Dhul-Hulayfah courtyard parking outside Madinah so grandparents pray calmly in the mosque before beginning Talbiyah along the highway toward Makkah.",
        ],
      },
      {
        id: "matching-vehicle-size-to-suitcases",
        heading: "Avoiding Trunk Overflow: Seat Count vs Suitcase Volume",
        paragraphs: [
          "Across Al Ramlah Travels' fleet sizing engine, vehicle capacity validates BOTH passenger seat count (`Adults + Children`, with infants under 2 occupying `0` seats) and luggage capacity. While four Pakistani adults fit inside a standard Toyota Camry Sedan on paper, four adults flying Saudia with two 23 kg bags each equals eight oversized bags, far exceeding any Sedan trunk. Whenever bags exceed trunk limits, upgrading to a Hyundai Staria (7-seater MPV), GMC Yukon XL, or Toyota HiAce protects your luggage from roof-rack exposure.",
        ],
        checklist: [
          "Measure hard-shell Pakistani suitcases before booking Haramain Rail Economy tickets: oversized 32 kg trunks face gate fees or refusal.",
          "Include private station shuttle legs when reserving Train intercity segments so drivers meet you at JED, Makkah, or Madinah platforms.",
          "Always pair Haramain Rail bookings with a separate road vehicle (Camry, Staria, GMC, or HiAce) for Makkah and Madinah Ziyarat.",
          "Compare total family PKR across 5+ rail tickets vs one private Hyundai Staria before finalizing your Custom Journey Builder plan.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "Can the Haramain High-Speed Train be booked for Makkah and Madinah Ziyarat tours?",
        answer:
          "No. Haramain High-Speed Rail operates strictly as a shared-seat intercity railway between Jeddah Airport, Makkah, KAEC, and Madinah. Ziyarat tours within Makkah, Madinah, Taif, or Badr require private road transport.",
      },
      {
        question:
          "Does the Haramain Train go straight into Jeddah Airport Terminal 1?",
        answer:
          "Yes. Jeddah Airport's Haramain station connects directly inside King Abdulaziz International Airport Terminal 1, offering fast rail connections straight to Makkah Rusaifah Station (~54 minutes).",
      },
      {
        question:
          "How are infants under 2 handled on private KSA transfers and trains?",
        answer:
          "On private road vehicles, infants under 2 occupy 0 passenger seats (capacity counts Adults + Children). On Haramain High-Speed Rail, verify infant lap policy rules on your issued ticket tier.",
      },
      {
        question:
          "What is the best vehicle for 6 Pakistani pilgrims with 8 large suitcases and a wheelchair?",
        answer:
          "A private 10-to-12 seat Toyota HiAce provides generous headroom, easy aisle access for seniors, and dedicated rear space for 8+ heavy bags plus a folded wheelchair.",
      },
    ],
    contextualLinks: [
      {
        href: "/ziyarat",
        label: "Compare KSA Ground Fleet & Ziyarat",
        contextNote:
          "Review Sedan, GMC Yukon, Staria, HiAce, and Coaster capacity specifications.",
      },
      {
        href: "/custom-umrah",
        label: "Mix Train & Private Vans in Builder",
        contextNote:
          "Select Haramain Rail for Makkah-to-Madinah and private SUVs for airport legs.",
      },
      {
        href: "/ziyarat/madinah",
        label: "Madinah & Badr Excursion Logistics",
        contextNote:
          "Plan Via Badr historic detours along your Madinah highway corridor.",
      },
      {
        href: "/umrah-packages/from-lahore",
        label: "Lahore Umrah Packages with Transfers",
        contextNote:
          "Compare packages including pre-arranged JED, Makkah, and Madinah ground transport.",
      },
    ],
  },
  {
    slug: "direct-saudia-pia-airblue-vs-connecting-umrah-flights-lahore",
    title: "Direct Saudia, PIA & Airblue vs Connecting Umrah Flights (LHE)",
    breadcrumbTitle: "Direct vs 1-Stop Lahore Flights",
    seoTitle: "Direct vs 1-Stop Umrah Flights LHE",
    seoDescription:
      "Compare non-stop Saudia (SV), PIA (PK), Airblue (PA) & AirSial (PF) Umrah flights from Lahore (LHE) against Emirates/Qatar 1-stop connections for baggage & time.",
    category: "lahore_departures",
    spokeKeys: ["lahore", "packages"],
    readingMinutes: 8,
    publishedAt: "2026-11-26",
    updatedAt: "2026-12-06",
    summary:
      "Direct 5-hour flights from Allama Iqbal International Airport (LHE) on Saudia, PIA, Airblue, SereneAir, or AirSial spare elderly travelers airport layovers and Ihram transit hassles, whereas 1-stop Gulf carriers (Emirates, Qatar Airways, Flydubai, SalamAir) add flexibility during sold-out Ramadan weeks.",
    arabicTerm: {
      arabic: "سَفَرًا قَاصِدًا",
      transliteration: "Safaran Qasidan",
      meaning: "A purposeful, steady journey",
    },
    keyTakeaways: [
      "Direct LHE to Jeddah (JED) or Madinah (MED) flights take ~4h 45m to 5h 10m nonstop, keeping total door-to-Haram travel under 9 hours.",
      "Saudia (SV) flies into modern Jeddah Terminal 1 (direct Haramain Rail connection inside terminal) and typically carries generous two-piece checked baggage plus 5L Zamzam rules.",
      "One-stop Gulf flights via Dubai (DXB), Doha (DOH), Sharjah (SHJ), or Muscat (MCT) extend journey time to 8 to 13 hours; change into Ihram at the transit gate if flying Makkah-first via a stopover.",
      "Open-jaw bookings (LHE to MED arrival, JED to LHE return) remain easiest to lock via full-service carriers like Saudia, PIA, or Gulf airlines.",
    ],
    sections: [
      {
        id: "carrier-comparison-from-lahore",
        heading: "Comparing Direct Carriers Operating out of Lahore (LHE)",
        paragraphs: [
          "Allama Iqbal International Airport (LHE) enjoys Pakistan's densest schedule of direct Umrah departures alongside Karachi and Islamabad. Saudia (SV) leads premium and family preference with wide-body Boeing 777/787 or Airbus A330 aircraft landing directly at Jeddah Terminal 1 and Madinah Airport, featuring onboard prayer-time screens, automatic Miqat audio alerts, and seamless 5L Zamzam handling on return.",
          "Pakistan International Airlines (PK), Airblue (PA), SereneAir (ER), and AirSial (PF) anchor fixed-departure group blocks across Economy, Silver, and Gold tiers. Group blocks lock verified round-trip or open-jaw seats months ahead at competitive PKR fares (frequently including 30 kg to 46 kg checked allowances), though ticket change rules on group allocations remain stricter than flexible GDS fares.",
        ],
        table: {
          caption:
            "Lahore (LHE) Umrah airline comparison: direct flight time, terminals, and baggage",
          columns: [
            "Carrier & Route Type",
            "Typical LHE Flight Time",
            "Saudi Arrival Terminal",
            "Key Pilgrim Advantage",
          ],
          rows: [
            [
              "Saudia (SV) Non-Stop",
              "~4h 50m to JED / ~4h 45m to MED",
              "JED Terminal 1 & MED Main",
              "Onboard Miqat announcement, HHR train inside JED T1, 2x23kg typical",
            ],
            [
              "PIA (PK) Non-Stop",
              "~5h 00m to JED / MED",
              "JED North / Hajj & MED",
              "Direct Urdu-speaking crew and dedicated Lahore Umrah group blocks",
            ],
            [
              "Airblue (PA) / AirSial (PF) / SereneAir (ER)",
              "~5h 05m direct narrow/wide-body",
              "JED / MED (seasonal schedule)",
              "Sharp value PKR group fares for 15-day and 21-day Lahore batches",
            ],
            [
              "Emirates / Qatar / Flydubai / SalamAir (1-Stop)",
              "8h to 14h total via DXB / DOH / MCT",
              "JED Terminal 1 / North & MED",
              "Year-round date flexibility when direct LHE seats sell out in Ramadan",
            ],
          ],
        },
      },
      {
        id: "ihram-and-terminal-friction-on-connecting-flights",
        heading: "Why Layover Length Matters When Wearing Ihram",
        paragraphs: [
          "Flying a connecting itinerary via Dubai, Abu Dhabi, Doha, Sharjah, or Muscat introduces two critical realities for Makkah-first pilgrims. First, walking through frigid transit concourses for 3 to 5 hours wearing two unstitched white Ihram sheets is tiring for seniors unless you either wait until the transit gate at DXB/DOH to change into Ihram (before crossing Yalamlam or Qarn al-Manazil on the second flight leg!) or book Madinah-first into MED so zero Ihram is needed during transit.",
          "Second, check Terminal transfer vs self-transfer carefully on discount budget tickets. Confirmed group tickets and full-service Gulf bookings issued by Al Ramlah Travels protect single-PNR baggage check-through from LHE straight to JED or MED, whereas unbundled separate budget tickets risk missed connections or baggage re-check delays.",
        ],
      },
      {
        id: "baggage-and-zamzam-rules-checklist",
        heading: "Checked Baggage & 5-Liter Zamzam Allowance Discipline",
        paragraphs: [
          "Pakistani pilgrims returning home with gifts and 5-liter factory-sealed Zamzam bottles must verify exact carrier policies before reaching Jeddah or Madinah check-in desks. Low-cost carriers and select economy group tickets occasionally treat Zamzam bottles separately or enforce strict 20 kg / 30 kg total weight limits without free 5L Zamzam inclusion unless stated explicitly on the fare rule.",
        ],
        checklist: [
          "Confirm total checked kilograms AND piece count (e.g., 2x23 kg vs 30 kg single-piece limit) on your booking sheet before packing.",
          "Never pack loose bottled water inside checked luggage: Saudi airports require factory-sealed official 5L Zamzam cartons purchased at authorized airport kiosks.",
          "Arrive at Allama Iqbal International Airport 4 hours early during night departure waves when Saudia, PIA, and Emirates check-in halls overlap.",
          "Inspect ticket type (refundable GDS vs non-refundable confirmed group air block) before finalizing travel dates.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "Which airline from Lahore lands at Jeddah Terminal 1 with Haramain Rail access?",
        answer:
          "Saudia (SV) and select full-service international carriers operate directly out of Jeddah's new King Abdulaziz International Airport Terminal 1, where the Haramain High-Speed Train station is integrated indoors.",
      },
      {
        question:
          "Is a 1-stop flight via Dubai or Doha safe for elderly parents?",
        answer:
          "For seniors over 65, direct non-stop LHE to MED or JED flights on Saudia or PIA are strongly preferred to avoid long terminal transfers, unless you book airport wheelchair assistance and Madinah-first routing.",
      },
      {
        question:
          "Do all Lahore to Jeddah group tickets include a free 5-liter Zamzam bottle on return?",
        answer:
          "Zamzam carriage rules vary by carrier and fare class: Saudia and PIA group Umrah blocks commonly include 5L Zamzam allowances, while some low-cost regional carriers charge a handling fee. Always verify on your ticket confirmation.",
      },
      {
        question:
          "Can I book standalone Lahore to Jeddah group air tickets without a full hotel package?",
        answer:
          "Yes. You can reserve confirmed round-trip or one-way group airfare blocks directly through our Group Air Tickets board with live remaining seat counts in PKR.",
      },
    ],
    contextualLinks: [
      {
        href: "/group-tickets/lahore-to-jeddah",
        label: "Lahore (LHE) to Jeddah (JED) Group Tickets",
        contextNote:
          "Inspect live airline seat blocks, departure times, and baggage specs in PKR.",
      },
      {
        href: "/group-tickets/lahore-to-madinah",
        label: "Lahore (LHE) to Madinah (MED) Group Tickets",
        contextNote:
          "Check direct and open-jaw airfares landing steps from Masjid an-Nabawi.",
      },
      {
        href: "/umrah-packages/from-lahore",
        label: "All-Inclusive Lahore Umrah Packages",
        contextNote:
          "Bundle LHE flights, Saudi Umrah e-visas, and Haramain hotels in one PKR tariff.",
      },
      {
        href: "/custom-umrah",
        label: "Select Preferred Airline in Custom Builder",
        contextNote:
          "Request direct Saudia, PIA, or flexible Gulf carrier routing for custom dates.",
      },
    ],
  },
  {
    slug: "lahore-airport-ihram-and-airborne-miqat-yalamlam-guide",
    title: "Lahore Airport Ihram & Airborne Miqat Guide for Flights",
    breadcrumbTitle: "Lahore Ihram & Airborne Miqat",
    seoTitle: "Lahore Flight Ihram & Airborne Miqat",
    seoDescription:
      "Master airborne Miqat protocol on Lahore to Jeddah flights: where to wear Ihram at LHE airport, Yalamlam vs Qarn al-Manazil timing, and Madinah-first rules.",
    category: "lahore_departures",
    spokeKeys: ["lahore", "ziyarat"],
    readingMinutes: 7,
    publishedAt: "2026-11-27",
    updatedAt: "2026-12-06",
    summary:
      "Makkah-first pilgrims flying direct from Lahore (LHE) to Jeddah (JED) cross the Saudi Miqat boundary in the air roughly 20 to 30 minutes before touchdown, making clean Ihram preparation at home or inside Allama Iqbal Terminal essential before boarding.",
    arabicTerm: {
      arabic: "لَبَّيْكَ اللَّهُمَّ عُمْرَةً",
      transliteration: "Labbayka Allahumma Umratan",
      meaning: "Here I am, O Allah, for Umrah (Niyyah invocation at Miqat)",
    },
    keyTakeaways: [
      "Direct LHE to JED flights cross either Qarn al-Manazil (overland central routing) or Yalamlam (southern Arabian Sea routing) roughly 20 to 30 minutes prior to Jeddah landing.",
      "Change into your two white Ihram cloths at home in Lahore or inside Allama Iqbal Airport's dedicated pre-boarding prayer and Ihram changing rooms, rather than inside narrow aircraft lavatories mid-flight.",
      "Putting on the white garments at Lahore airport is preparation; your formal state of Ihram begins when you recite your Umrah Niyyah and Talbiyah at or just before the airborne Miqat announcement.",
      "Madinah-first travelers flying LHE to MED do NOT cross a Makkah-bound Miqat on the plane; they stay in regular stitched clothing and wear Ihram later at Masjid Dhul-Hulayfah (Abyar Ali).",
    ],
    sections: [
      {
        id: "preparing-ihram-at-lahore-airport",
        heading: "Where and When to Wear Ihram Garments in Lahore",
        paragraphs: [
          "First-time Umrah pilgrims departing Allama Iqbal International Airport often confuse putting on the two unstitched white sheets (`izar` and `rida`) with making the binding religious intention (`Niyyah`). Wearing the garments in Lahore does not immediately prohibit stitched clothing rules until you actually make your intention and begin Talbiyah, though dressing cleanly in Ihram at the terminal keeps everything simple.",
          "Allama Iqbal International Airport's international departure lounge features clean prayer and changing spaces beside check-in and past immigration, and our Askari 10 neighbors routinely perform ghusl at home just 15 minutes from the terminal before changing inside airport prayer rooms. Trying to undress inside a cramped Boeing 777 or Airbus A320 aisle washroom with wet floors as cabin crew prepare for descent leads to unnecessary stress and slips for seniors.",
        ],
      },
      {
        id: "airborne-miqat-boundaries-explained",
        heading: "Yalamlam vs Qarn al-Manazil on Pakistan-to-Jeddah Air Routes",
        paragraphs: [
          "Depending on seasonal wind patterns and airline flight plans over Iran, the Persian Gulf, Oman, or central Saudi Arabia, flights departing Lahore, Islamabad, and Karachi enter the sacred Miqat perimeter around Makkah either from the east/northeast over Qarn al-Manazil (Al-Sail al-Kabir near Taif) or from the southeast parallel to Yalamlam. Both boundaries lie well before King Abdulaziz International Airport in Jeddah.",
          "On Saudia (SV) and PIA (PK) flights, pilots announce the upcoming Miqat threshold roughly 20 to 30 minutes before crossing it, giving seated passengers ample warning. If flying an airline without automated cabin alerts, watch the seatback moving-map monitor (when the aircraft passes Riyadh/Taif or approaches Red Sea latitude) or set a countdown alarm 60 minutes before scheduled Jeddah arrival so you recite Niyyah cleanly BEFORE crossing the boundary.",
        ],
        table: {
          caption:
            "Airborne vs land Miqat rules by flight routing from Pakistan",
          columns: [
            "Flight Routing",
            "Miqat Boundary Applied",
            "Where to Dress in Ihram",
            "When to Recite Umrah Niyyah",
          ],
          rows: [
            [
              "Direct LHE/ISB/KHI to Jeddah (JED)",
              "Qarn al-Manazil or Yalamlam (airborne)",
              "At home or Allama Iqbal Terminal before boarding",
              "At captain's airborne Miqat alert (~30 min before crossing)",
            ],
            [
              "1-Stop via Dubai / Doha / Muscat to JED",
              "Qarn al-Manazil or Yalamlam (on 2nd leg)",
              "In transit lounge at DXB / DOH / MCT before 2nd flight",
              "On the second flight sector prior to JED descent Miqat",
            ],
            [
              "Madinah-First (LHE/ISB/KHI to MED)",
              "Dhul-Hulayfah / Abyar Ali (by road)",
              "Inside your Madinah hotel room before moving south",
              "At Masjid Dhul-Hulayfah (~15 min outside Madinah)",
            ],
          ],
        },
      },
      {
        id: "womens-ihram-and-prayer-checklist",
        heading: "Women's Ihram Rules & Practical Flight Comfort Tips",
        paragraphs: [
          "Unlike men, female pilgrims do NOT wear two white unstitched sheets: a woman's Ihram consists of ordinary modest, loose stitched clothing (such as comfortable Pakistani cotton shalwar kameez and abaya) while leaving her face uncovered without a tight stitched niqab touching her skin (a lightweight cap or drop-veil can hang forward without pressing on the face) and without gloves. Carry a warm shawl or hoodie-free cardigan on the plane since cabin air conditioning cools overnight sectors significantly.",
        ],
        checklist: [
          "Use an Ihram money belt plus two small safety pins (if permitted by scholar view) or snug tuck folds so lower wraps stay secure walking through JED arrival escalators.",
          "Keep unscented soap, unscented wet wipes, and unscented lip balm inside a clear zip pouch once Niyyah is spoken.",
          "If flying direct to MED first, pack Ihram cloths inside checked baggage and stay relaxed in everyday modest clothing on the flight.",
          "Recite Talbiyah softly and calmly from your seat once passing the airborne Miqat point without disrupting resting neighbors.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "What happens if a flight passenger forgets to make Niyyah before crossing the airborne Miqat?",
        answer:
          "If a Makkah-bound Umrah pilgrim intentionally or mistakenly crosses the Miqat without entering Ihram, scholars advise consulting qualified Mufti guidance immediately (which generally entails returning to the nearest Miqat such as Al-Sail al-Kabir or compensating per Fiqh rulings). Setting a phone timer prevents this completely.",
      },
      {
        question:
          "Can men wear stitched underwear or socks after making Umrah Niyyah on the plane?",
        answer:
          "No. Once you make your binding Umrah Niyyah at the airborne Miqat, men must not wear stitched underwear, stitched shirts, closed-toe shoes covering the ankle/upper foot bones, or head coverings.",
      },
      {
        question:
          "Do direct flights from Lahore to Madinah require wearing Ihram at Lahore airport?",
        answer:
          "No. Passengers landing at Madinah (MED) first travel in normal clothing and enter Ihram days later at Masjid Dhul-Hulayfah (Abyar Ali) when departing Madinah for Makkah.",
      },
      {
        question:
          "Are women required to wear white clothing for Ihram?",
        answer:
          "No. Women may wear any modest, clean, comfortable stitched dress in any color, avoiding only face-touching stitched masks and hand gloves once in the state of Ihram.",
      },
    ],
    contextualLinks: [
      {
        href: "/umrah-packages/from-lahore",
        label: "Lahore (LHE) Umrah Departures & Timings",
        contextNote:
          "Review direct Jeddah and Madinah flight carriers operating out of Lahore.",
      },
      {
        href: "/ziyarat/makkah",
        label: "Makkah Miqat & Heritage Landmarks",
        contextNote:
          "Learn Masjid Aisha (Tan'eem) and Al-Ji'ranah rules for optional second Umrahs.",
      },
      {
        href: "/ziyarat/madinah",
        label: "Madinah Dhul-Hulayfah Departure Guide",
        contextNote:
          "Coordinate smooth Madinah-to-Makkah hotel transitions via Abyar Ali Miqat.",
      },
      {
        href: "/custom-umrah",
        label: "Choose JED vs MED Arrival Order",
        contextNote:
          "Pick Madinah-first or Makkah-first sequencing in the Custom Journey Builder.",
      },
    ],
  },
  {
    slug: "group-umrah-package-vs-custom-umrah-itinerary-comparison",
    title: "Group Umrah Package vs Custom Umrah Itinerary: Which Fits Better?",
    breadcrumbTitle: "Group vs Custom Umrah Comparison",
    seoTitle: "Group vs Custom Umrah Package Guide",
    seoDescription:
      "Compare fixed-departure PKR group Umrah packages against custom 5-pillar Umrah itineraries: instant seat locking, flexible dates, private vans, and costs.",
    category: "hotels_and_transport",
    spokeKeys: ["packages", "lahore", "hotels"],
    readingMinutes: 7,
    publishedAt: "2026-11-28",
    updatedAt: "2026-12-06",
    summary:
      "Fixed-departure Group Umrah Packages deliver immediate published PKR pricing across Sharing, Quad, Triple, and Double rooms using pre-purchased airline blocks, while Custom 5-Pillar Umrah Itineraries let families handpick exact travel dates, Madinah-first routing, courtyard suites, and private SUVs with a 24-hour Live Rate quote.",
    arabicTerm: {
      arabic: "عَلَىٰ قَدْرِ اسْتِطَاعَتِهِ",
      transliteration: "Ala qadri istita'atihi",
      meaning: "According to one's capacity and means",
    },
    keyTakeaways: [
      "Group Umrah Packages lock pre-negotiated flight and hotel inventory with published PKR tiers upfront, ideal for 14/15/21-day schedules and solo travelers seeking Sharing beds.",
      "Custom Umrah Itineraries let you pick exact KSA arrival/departure dates, combine multiple gateway cities (Lahore + UK/UAE), upgrade to private GMC Yukons, or switch to Madinah-first MED landings.",
      "Per Constitutional pricing honesty, fixed group packages publish deterministic PKR pricing (>0 tiers), whereas volatile custom pillar combinations resolve via itemized 24-hour Live Rate quotation.",
      "Solo females without a Mahram or first-time elders lacking Arabic skills gain built-in companion reassurance on structured Group Umrah batches.",
    ],
    sections: [
      {
        id: "structural-differences-group-vs-custom",
        heading: "How Fixed Group Batches Differ from Custom 5-Pillar Plans",
        paragraphs: [
          "Every pilgrimage household weighs two competing priorities: minimizing cost per adult through pooled airline and hotel contracts versus tailoring dates, flight times, and room layouts around work leave or elderly parents. Fixed Group Umrah Packages exist because wholesalers and operators pre-buy 30 to 45 airline seats on fixed dates (such as a 15-day Lahore to Jeddah Saudia block) paired with contracted room blocks in Makkah and Madinah. Because every input is locked upfront, you see transparent Sharing, Quint, Quad, Triple, and Double PKR rates immediately.",
          "Custom 5-Pillar Umrah Itineraries reverse that logic. Instead of molding your leave around an airline's Thursday departure, you choose your exact departure and return calendar dates, specify Jeddah vs Madinah entry order, select exact hotels by Haram distance (from 0m Clock Tower suites to Ibrahim Al Khalil family rooms), choose private Staria/GMC or Haramain Train legs, and submit once for an itemized PKR worksheet within 24 hours.",
        ],
        table: {
          caption:
            "Decision matrix: Fixed-Departure Group Umrah vs Custom 5-Pillar Umrah",
          columns: [
            "Planning Criterion",
            "Fixed Group Umrah Package",
            "Custom 5-Pillar Umrah Itinerary",
          ],
          rows: [
            [
              "Pricing Model",
              "Published deterministic PKR per occupancy tier (0 tiers marked On Request)",
              "Live Rate confirmed upon submission within 24 hours (Visa-Only stays fixed PKR)",
            ],
            [
              "Departure Dates & Durations",
              "Fixed batch calendar (7, 10, 14/15, 21, 28 days)",
              "Any arrival/departure dates (1 to 90 KSA stay days auto-tiered)",
            ],
            [
              "Single / Sharing Bed Option",
              "Available on active Economy/Silver Sharing packages",
              "Private Double, Triple, or Quad hotel room allocations",
            ],
            [
              "Ground Fleet & Ziyarat",
              "Scheduled group coach transfers & shared morning Ziyarat",
              "Private Sedan, Camry, Staria, GMC Yukon, HiAce, or Haramain Rail",
            ],
            [
              "Multi-Origin Diaspora Sync",
              "Requires coordinating separate flight tickets manually",
              "Built for Lahore parents + UK/US/UAE relatives sharing same hotel BRN",
            ],
          ],
        },
      },
      {
        id: "when-to-pick-each-path",
        heading: "Which Path Saves More Money or Solves Logistics Faster?",
        paragraphs: [
          "Choose a Fixed Group Package whenever your dates align within 2 to 3 days of an active Lahore, Karachi, or Islamabad departure and you want the sharpest PKR value per seat, particularly during Economy 15-day or 21-day windows or when traveling solo and sharing a quad room with fellow pilgrims. Group flights also provide dedicated check-in coordination at Allama Iqbal Airport.",
          "Choose the Custom Journey Builder whenever any of four conditions applies: first, you are traveling with elderly parents over 65 who need Madinah-first MED flights and step-free 0m hotels; second, your household exceeds four travelers and needs interconnected Triple/Double suites plus a private 7-to-12 seater Staria or HiAce; third, overseas NICOP relatives are flying from London, Toronto, or Dubai to meet Lahore parents in Makkah; or fourth, you want an unusual stay split such as 10 nights Madinah and 4 nights Makkah.",
        ],
        checklist: [
          "Inspect live remaining seats on Group Umrah batches before submitting leave requests at work.",
          "Never expect custom flexible-date GDS flights to match bulk group ticket pricing during peak December or Ramadan Ashra.",
          "Confirm whether your group package includes shared Ziyarat or requires adding private Ziyarat legs.",
          "Use Visa-Only mode inside the Custom Builder if you already hold confirmed airline miles tickets or family housing.",
        ],
      },
      {
        id: "hybrid-booking-tactics-for-pakistani-families",
        heading: "Blending Fixed Group Air Tickets with Custom Hotel Stays",
        paragraphs: [
          "Pakistani households often overlook a third high-value middle path: pairing confirmed group-block airfares from our Group Tickets hub with custom hotel reservations configured inside the 5-Pillar Builder. Group airline blocks out of Lahore and Islamabad frequently price PKR 18,000 to PKR 35,000 per passenger below live retail GDS bookings during winter and Rajab spikes, even when purchased as standalone flight seats.",
          "Once those airline dates are locked, parents or children requiring flat 0m Clock Tower courtyard access or connecting Markaziyah suites can pair those exact flight dates with upgraded hotels and a private GMC or Hyundai Staria transfer, keeping fixed flight savings without compromising elders' walking comfort.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "Can I upgrade just the KSA ground transport on a Fixed Group Package?",
        answer:
          "While fixed group packages include scheduled group coach transfers, our desk can arrange an optional private car upgrade from Jeddah to Makkah or Makkah to Madinah for elderly family members upon request.",
      },
      {
        question:
          "Why does the Custom Journey Builder show Live Rate instead of an instant total?",
        answer:
          "International airfares and daily Makkah/Madinah hotel room rates fluctuate hourly by supplier allotment. Showing Live Rate prevents inaccurate stale totals and guarantees an accurate itemized PKR proposal from our quoting desk.",
      },
      {
        question:
          "Is a solo female traveler allowed to join a Group Umrah Package without a Mahram?",
        answer:
          "Yes. Under current Saudi Ministry of Hajj and Umrah policy, women of any age can perform Umrah without a Mahram as part of an organized licensed Umrah group filing.",
      },
      {
        question:
          "Can I combine two family room types (e.g., 1 Double for parents + 1 Quad for youths) in Custom Umrah?",
        answer:
          "Yes. The Custom Journey Builder supports multi-room private allocations tailored to Adults + Children counts so parents enjoy quiet privacy while younger travelers share adjacent rooms.",
      },
    ],
    contextualLinks: [
      {
        href: "/umrah-packages",
        label: "Browse Fixed-Departure Group Packages",
        contextNote:
          "Compare live Economy, Silver, Gold, and Royal VIP batches in Pakistani Rupees.",
      },
      {
        href: "/custom-umrah",
        label: "Open 5-Pillar Custom Journey Builder",
        contextNote:
          "Design exact dates, hotel distances, private vans, and Ziyarat routes.",
      },
      {
        href: "/umrah-packages/from-lahore/15-days",
        label: "View 15-Day Lahore Group Batches",
        contextNote:
          "Check ready-to-book LHE flights with instant PKR room tier visibility.",
      },
      {
        href: "/ramadan-umrah-2027",
        label: "Explore Ramadan 2027 Group Blocks",
        contextNote:
          "Lock early 1st, 2nd, and Last 10 Days Ramadan inventory before seats sell out.",
      },
    ],
  },
  {
    slug: "umrah-visa-only-nusuk-brn-rules-for-pakistanis-2026-2027",
    title: "Umrah Visa-Only & Nusuk Hotel BRN Rules for Pakistanis (2026-2027)",
    breadcrumbTitle: "Visa-Only & Nusuk BRN Rules",
    seoTitle: "Umrah Visa-Only & Nusuk BRN Rules",
    seoDescription:
      "Understand 2026-2027 Umrah Visa-Only rules from Pakistan: 1-30 day vs 31-90 day PKR tiers, Nusuk Hotel BRN compliance, medical insurance, and Masar rules.",
    category: "visa_and_nusuk",
    spokeKeys: ["visa", "packages", "hotels"],
    readingMinutes: 8,
    publishedAt: "2026-11-29",
    updatedAt: "2026-12-07",
    summary:
      "Standard Pakistani passport holders cannot self-issue standalone Umrah visas directly on Nusuk without an authorized operator linking a confirmed Nusuk Hotel Booking Reference Number (BRN) and return flight reservation, while stay duration automatically selects Short-Term (up to 30 days) or Long-Term (31 to 90 days) PKR visa pricing.",
    arabicTerm: {
      arabic: "رَقْمُ الْحَجْزِ الْمُعْتَمَدُ",
      transliteration: "Raqm al-Hajz al-Mu'tamad",
      meaning: "Verified Nusuk Accommodation Booking Reference",
    },
    keyTakeaways: [
      "KSA stay duration is computed automatically from arrival and departure calendar dates (inclusive of both arrival and exit days): 1 to 30 days triggers Short-Term Visa pricing, while 31 to 90 days triggers Long-Term Visa pricing.",
      "Every standalone Visa-Only filing includes mandatory Kingdom of Saudi Arabia emergency medical and hospitalization insurance inside the published PKR rate.",
      "Pakistani green passport applicants traveling solely on a Pakistani passport require an authorized Umrah operator to couple confirmed Nusuk Hotel BRN lodging before MOFA issuance.",
      "Qualifying holders of valid, previously used US, UK, or Schengen tourist/visit visas (or UK/US/EU permanent residents) may verify official Visit Saudi e-visa or arrival waiver eligibility separately.",
    ],
    sections: [
      {
        id: "why-pakistani-pilgrims-need-nusuk-brn",
        heading: "Why Pakistani Passports Require Authorized Operator & Nusuk BRN Linkage",
        paragraphs: [
          "Across online forums, pilgrims frequently ask whether a Pakistani citizen living in Lahore, Karachi, or Islamabad can obtain an Umrah Visa-Only stamp and book unverified apartments on arrival in Makkah. Under active Saudi Ministry of Hajj and Umrah regulations, Pakistani passport holders without qualifying Western/GCC residency permits cannot bypass licensed Umrah agents to self-issue an Umrah e-visa directly on public tourist portals.",
          "Every Pakistani Umrah visa dossier routed through Saudi Masar systems requires a verified Nusuk Hotel Booking Reference Number (BRN) matching your entry and exit dates alongside a confirmed return flight reservation. When you apply for Visa-Only service through Al Ramlah Travels, our Lahore desk calculates your deterministic PKR per-passport total upfront (covering visa fee plus mandatory Saudi healthcare coverage) and coordinates the compliant Masar hotel and transport linkage required prior to MOFA issuance.",
        ],
        table: {
          caption:
            "2026-2027 Saudi Umrah Visa-Only vs Masar-Bundled brackets for Pakistani applicants",
          columns: [
            "Stay Window (KSA Days)",
            "Assigned Visa Tier",
            "Nusuk / Masar Linkage Rule",
            "Pricing Transparency Mode",
          ],
          rows: [
            [
              "1 to 30 Inclusive Days",
              "Short-Term Umrah E-Visa",
              "Standalone Visa-Only or 1-10d / 11-15d / 16-21d / 22-30d Masar hotel brackets",
              "Fixed published PKR per passport for Visa-Only (including infants)",
            ],
            [
              "31 to 90 Inclusive Days",
              "Long-Term Umrah E-Visa",
              "Extended Ramadan, family, or spiritual stays requiring valid BRN itinerary",
              "Fixed published Long-Term PKR per passport for Visa-Only",
            ],
            [
              "Hotel-Bundled Custom Plan",
              "Auto-matched to Stay Dates",
              "Combines Masar hotel BRN directly with custom Makkah/Madinah hotels",
              "Live Rate confirmed upon submission within 24 hours",
            ],
          ],
        },
      },
      {
        id: "stay-duration-math-arrival-departure",
        heading: "How Arrival + Departure Calendar Days Compute Your Visa Tier",
        paragraphs: [
          "Saudi immigration systems count total inclusive calendar days rather than only hotel nights. For example, if your flight lands at Jeddah (JED) on March 1 at 11:30 PM AST and your return flight departs Jeddah on March 30 at 2:00 AM AST, your stay covers 29 nights yet equals 30 inclusive calendar days (staying cleanly inside Short-Term <=30 days). Adding one single extra calendar day to March 31 crosses into 31 inclusive days and automatically triggers the Long-Term (31 to 90 day) tier.",
          "Because manual tier pickers frequently cause miscalculated fees at check-in, our Custom Journey Builder automatically derives your exact visa tier and Masar bracket strictly from your entered KSA Arrival Date and KSA Departure Date, charging every traveler passport (`Adults + Children + Infants`) accurately.",
        ],
      },
      {
        id: "visa-only-document-checklist",
        heading: "Documents Required for Standalone Visa-Only Processing",
        paragraphs: [
          "Prepare clean color scans before submitting your Visa-Only application so MOFA filing encounters zero formatting rejections. Ensure passport photos display a clean plain white background with clear shoulder framing and no digital filter retouching.",
        ],
        checklist: [
          "Pakistani passport bio-data page scan in sharp high resolution with >= 6 months validity beyond return date.",
          "Passport-size white-background digital photo (no tinted glasses, scarves covering eyebrows/chin shadow, or filters).",
          "Pakistani CNIC copy (or NADRA B-Form / FRC for children and minors traveling with parents).",
          "Confirmed round-trip airline ticket itinerary and qualifying hotel confirmation for Nusuk BRN compliance.",
          "Completed Saudi Visa Bio smartphone fingerprint token for travelers aged 6 to 79 years.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "Can I apply for an Umrah Visa-Only without booking hotels through Al Ramlah Travels?",
        answer:
          "Standalone Visa-Only processing carries an upfront fixed PKR tariff per passport, though Saudi Ministry rules still require compliant Nusuk hotel BRN documentation and confirmed return tickets to issue MOFA approval.",
      },
      {
        question:
          "Is emergency medical insurance included in Saudi Umrah e-visa PKR rates?",
        answer:
          "Yes. Every Short-Term (up to 30 days) and Long-Term (31 to 90 days) Saudi Umrah e-visa includes mandatory Kingdom emergency healthcare and hospitalization coverage.",
      },
      {
        question:
          "How is the 30-day limit counted on Saudi Umrah visas?",
        answer:
          "Stay days count both your arrival date into Saudi Arabia and your departure date out of Saudi Arabia (total nights plus 1). Exceeding 30 inclusive days moves the dossier into the 31 to 90 day tier.",
      },
      {
        question:
          "Can Pakistani women apply for Visa-Only travel without a Mahram?",
        answer:
          "Under updated Saudi regulations, women of any age may perform Umrah without a Mahram when enrolled properly through an authorized licensed operator with compliant itinerary and accommodation linkage.",
      },
    ],
    contextualLinks: [
      {
        href: "/umrah-visa",
        label: "Check Live Short & Long-Term Visa PKR Rates",
        contextNote:
          "Inspect published Visa-Only PKR totals and use the instant date-based estimator.",
      },
      {
        href: "/custom-umrah?preset=visa_only",
        label: "Submit Visa-Only Application Now",
        contextNote:
          "Enter arrival and departure dates for automatic tier calculation and instant ref code.",
      },
      {
        href: "/guides/saudi-visa-bio-app-fingerprint-guide-pakistan",
        label: "Complete Saudi Visa Bio Fingerprint Guide",
        contextNote:
          "Follow our 4-step NFC smartphone tutorial for smooth biometric clearance.",
      },
      {
        href: "/umrah-packages/from-lahore",
        label: "Explore All-Inclusive Lahore Packages",
        contextNote:
          "Compare Visa-Only plus separate airfare against bundled fixed-departure packages.",
      },
    ],
  },
  {
    slug: "best-months-for-umrah-from-pakistan-weather-and-crowds",
    title: "Best Months for Umrah from Pakistan: Weather, Crowds & Pricing",
    breadcrumbTitle: "Best Months for Umrah Pakistan",
    seoTitle: "Best Months for Umrah from Pakistan",
    seoDescription:
      "Time your Umrah from Pakistan by month: pleasant November to February weather, serene Shawwal and Safar crowds, Ramadan Ashra demand, and summer heat tips.",
    category: "hotels_and_transport",
    spokeKeys: ["packages", "lahore", "hotels"],
    readingMinutes: 8,
    publishedAt: "2026-11-30",
    updatedAt: "2026-12-07",
    summary:
      "The ideal month for Umrah from Pakistan depends on your family's balance between temperature comfort, Haramain crowd density, school vacation windows, and PKR room pricing: November through February delivers crisp 20 to 29 degree Celsius evenings, while Safar, Rabi al-Thani, and Shawwal offer calm worship with lower hotel rates.",
    arabicTerm: {
      arabic: "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ",
      transliteration: "Alhamdulillahi Rabbil-Alamin",
      meaning: "All praise belongs to Allah, Lord of all worlds",
    },
    keyTakeaways: [
      "Pleasant winter weather runs mid-November through late February: Madinah evenings drop to 12 to 18 degrees Celsius (bring light sweaters for Fajr!) while Makkah afternoons stay comfortable around 26 to 31 degrees Celsius.",
      "Lowest crowd density and highest courtyard value occur in Safar, Rabi al-Thani, and early Shawwal (immediately post-Eid), making 0m to 350m hotels substantially more accessible in PKR.",
      "December winter school break in Punjab and Sindh, plus Rajab/Sha'ban, push airfares and hotel room tariffs higher, requiring booking 4 to 8 weeks ahead.",
      "Ramadan Umrah (especially the Last 10 Days I'tikaf) commands peak annual global demand and special hotel meal/cancellation rules: always lock verified blocks early.",
    ],
    sections: [
      {
        id: "hijri-and-gregorian-season-calendar",
        heading: "Season-by-Season Guide Across Makkah & Madinah",
        paragraphs: [
          "Because the Islamic Hijri calendar shifts backward roughly 11 days every Gregorian year, both weather conditions and Pakistani school holiday overlaps rotate gradually across seasons. Planning your Umrah around climate and crowd patterns prevents elderly parents from facing extreme 45-degree afternoon walks or unexpected hotel price surges.",
          "In 2026 and 2027, early Ramadan falls in winter/spring (February to March 2027), offering milder fasting daytime temperatures inside Saudi Arabia than summer Ramadans of the past decade. Meanwhile, post-Hajj opening months (Muharram and Safar) provide crisp early-season availability before international tour groups peak.",
        ],
        table: {
          caption:
            "Month-by-month Makkah and Madinah weather, crowd density, and PKR budget outlook",
          columns: [
            "Season / Hijri Window",
            "Makkah / Madinah Weather",
            "Crowd & Rawdah Access",
            "PKR Rate & Booking Strategy",
          ],
          rows: [
            [
              "Safar & Rabi al-Awwal (Early Season)",
              "Warm to hot Makkah afternoons (34 to 40 C); perform Tawaf after Isha",
              "Calmest Haramain courtyards; faster Rawdah Instant Track access",
              "Sharpest Economy and 5-star Courtyard value of the year",
            ],
            [
              "Nov to Feb (Winter School Break)",
              "Mild 25 to 30 C Makkah; chilly 12 to 19 C Madinah Fajr mornings",
              "Busy families from Pakistan, UK & Gulf during December break",
              "Book LHE/ISB/KHI group seats 5+ weeks early before quad tiers fill",
            ],
            [
              "Rajab & Sha'ban",
              "Pleasant spring warmth (26 to 34 C) across both Sacred Cities",
              "Rising spiritual pre-Ramadan crowds; higher weekend demand",
              "Mid-to-high tier rates; 15-day Silver packages deliver strong value",
            ],
            [
              "Ramadan (1st, 2nd & Last 10 Days)",
              "Moderate fasting temperatures in Feb/Mar 2027 (22 to 32 C)",
              "Maximum annual crowd density; tight courtyard gates around Maghrib",
              "Peak tariffs & strict non-refundable hotel policies; book months prior",
            ],
            [
              "Shawwal (Post-Eid Opening)",
              "Warming spring weather (30 to 38 C); calm nighttime courtyards",
              "Quiet post-Ramadan window before Dhul-Qa'dah Hajj prep",
              "Excellent short-notice availability on custom and group plans",
            ],
          ],
        },
      },
      {
        id: "matching-season-to-pilgrim-needs",
        heading: "Matching the Right Month to Elderly Parents vs School Families",
        paragraphs: [
          "If traveling with seniors over 65 who tire in summer heat or need frequent outdoor plaza walks, target November, January, or early February outside peak December 20 to January 5 school break spikes. Pack lightweight wool shawls or zippered jackets because Madinah's marble courtyards grow surprisingly crisp before Fajr azan during January mornings.",
          "For working households bound by Punjab/Federal school schedules, June-July summer Umrah remains entirely manageable when you book direct non-stop Saudia or PIA flights, reserve flat 0m to 200m air-conditioned hotels (or 24/7 AC shuttle buses running straight to shaded entrances), rest indoors from Zuhr through Asr, and conduct Tawaf and Ziyarat after Isha or right after Fajr.",
        ],
        checklist: [
          "Verify exact Saudi post-Hajj Umrah visa opening dates before issuing summer Muharram tickets.",
          "Pack warm cardigans and socks for Madinah winter mornings between November and February.",
          "During Ramadan Ashra stays, prefer walking-distance hotels over shuttles because buses halt far from gates near Iftar.",
          "Check Ramadan and peak-season cancellation blackout terms carefully before paying initial deposits.",
        ],
      },
      {
        id: "seasonal-prayer-window-and-rawdah-timing",
        heading: "Timing Tawaf, Rawdah & Ziyarat Windows by Season",
        paragraphs: [
          "Every season inside Makkah and Madinah has an ideal daily worship rhythm. During warmer spring and early-autumn months (April through October), outdoor Madinah Ziyarat departures toward Masjid Quba, Mount Uhud, and Masjid Qiblatayn should leave promptly between 7:00 AM and 7:30 AM before asphalt heat climbs, while first Umrah Tawaf and open-roof prayers run smoothly between 11:00 PM and 4:00 AM AST.",
          "In contrast, November through February permits comfortable morning Ziyarat walks right after Fajr and pleasant afternoon courtyard recitation in Madinah, though Ramadan's final 10 nights see peak global demand around Taraweeh and Qiyam al-Layl, making close-in pedestrian access vital.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "Which month has the lowest Umrah package prices from Pakistan?",
        answer:
          "Safar, Rabi al-Thani, and early post-Eid Shawwal typically offer the lowest PKR hotel and airfare combinations alongside calmer Haramain courtyards.",
      },
      {
        question:
          "Is Madinah cold during December and January Umrah trips?",
        answer:
          "Yes. While Makkah remains warm (~27 to 30 C daytime), Madinah winter nights and Fajr mornings frequently drop to 10 to 16 C with desert breezes, so pack a light jacket or shawl.",
      },
      {
        question:
          "How early should we book Ramadan 2027 Last 10 Days Umrah packages?",
        answer:
          "Because Last 10 Days I'tikaf hotels near Masjid al-Haram sell out months in advance with strict non-refundable contracts, reserve verified group seats or custom rooms 3 to 5 months ahead.",
      },
      {
        question:
          "When does Saudi Arabia close Umrah entries before Hajj?",
        answer:
          "Saudi authorities announce annual pre-Hajj Umrah visa issuance and entry cutoffs during late Shawwal and early Dhul-Qa'dah; always confirm official return deadlines before booking spring travel.",
      },
    ],
    contextualLinks: [
      {
        href: "/ramadan-umrah-2027",
        label: "Explore Ramadan 2027 Umrah Schedules",
        contextNote:
          "View 1st Ashra, 2nd Ashra, and Last 10 Days packages in Pakistani Rupees.",
      },
      {
        href: "/umrah-packages/from-lahore",
        label: "Check Live Monthly Lahore Departures",
        contextNote:
          "Filter upcoming LHE flights by exact departure month and hotel proximity.",
      },
      {
        href: "/custom-umrah",
        label: "Plan Seasonal Custom Umrah Dates",
        contextNote:
          "Test off-peak midweek departure windows in our interactive 5-pillar planner.",
      },
      {
        href: "/refund-policy",
        label: "Review Peak-Season Cancellation Rules",
        contextNote:
          "Understand Ramadan and Zil-Hajj non-refundable airline/hotel policy terms.",
      },
    ],
  },
  {
    slug: "overseas-pakistani-nicop-diaspora-family-umrah-coordination",
    title: "Overseas Pakistani (NICOP) & Diaspora Family Umrah Guide",
    breadcrumbTitle: "NICOP & Diaspora Family Umrah",
    seoTitle: "NICOP & Diaspora Family Umrah Guide",
    seoDescription:
      "Coordinate dual-origin Umrah for overseas Pakistanis (UK, USA, Canada, UAE) with NICOP and parents from Lahore or Islamabad: merged hotel BRNs & pickups.",
    category: "family_and_diaspora",
    spokeKeys: ["visa", "hotels", "packages"],
    readingMinutes: 8,
    publishedAt: "2026-12-01",
    updatedAt: "2026-12-07",
    summary:
      "Overseas Pakistani families living in the UK, USA, Canada, Europe, or UAE regularly arrange shared Umrahs where children fly into Jeddah or Madinah from abroad while elderly parents depart Lahore, Karachi, or Islamabad, requiring synchronized hotel BRNs, accurate dual-passport visa planning, and unified private GMC transfers.",
    arabicTerm: {
      arabic: "وَاعْتَصِمُوا بِحَبْلِ اللَّهِ جَمِيعًا",
      transliteration: "Wa'tasimu bihablillahi jami'an",
      meaning: "And hold fast, all together, to the rope of Allah",
    },
    keyTakeaways: [
      "Dual-origin families should align KSA arrival dates within 2 to 4 hours at JED or MED (or check the Pakistan branch in first) so everyone shares one seamless hotel reservation.",
      "UK, US, Canadian, and EU passport holders often qualify for Saudi tourist e-visas or UK Electronic Visa Waivers (EVW), whereas parents holding solely Pakistani passports require operator-filed Umrah e-visas with Nusuk BRN linkage.",
      "NICOP cards verify Pakistani citizenship for smooth Pakistani bank/family support, while passport entry/exit stamps determine which visa instrument applies at Jeddah or Madinah immigration.",
      "Our Askari 10 Lahore Cantt desk acts as your trusted on-ground coordinator: overseas relatives pay or approve itemized PKR quotes digitally while parents visit our Lahore office in person for Visa Bio and printed kits.",
    ],
    sections: [
      {
        id: "dual-origin-flight-and-hotel-synchronization",
        heading: "Synchronizing Overseas Flights with Lahore / Islamabad Parents",
        paragraphs: [
          "One of the most rewarding moments for any diaspora household is reuniting inside Masjid al-Haram or Masjid an-Nabawi with aging parents flying from Pakistan. Yet uncoordinated bookings frequently create painful gaps: UK siblings land at Jeddah Terminal 1 at 10:00 PM while parents from Lahore arrive at Hajj Terminal at 3:00 AM, or separate agencies book two different hotels half a kilometer apart.",
          "To unify your stay cleanly, decide first which city you enter together. For families with parents over 65, we recommend synchronizing both inbound flights into Madinah (MED) on the same morning or afternoon, or checking parents into a flat Markaziyah suite 24 hours ahead so they rest before diaspora relatives walk in. Using our Custom Journey Builder with flights excluded for the overseas branch (or tailored separate flight blocks feeding one shared Makkah and Madinah hotel reservation), all family rooms sit side-by-side on the same floor whenever requested.",
        ],
        table: {
          caption:
            "Visa & coordination matrix across overseas Pakistani diaspora & domestic parent profiles",
          columns: [
            "Family Branch Profile",
            "Applicable Saudi Entry Permit",
            "Biometrics & Filing Path",
            "Coordination Role at Al Ramlah",
          ],
          rows: [
            [
              "Parents in Pakistan (Green Passport Only)",
              "Operator-filed Umrah E-Visa (<=30d or 31-90d)",
              "Saudi Visa Bio app + verified Nusuk Hotel BRN",
              "Askari 10 Lahore desk support, printed kits & airport check-in guidance",
            ],
            [
              "UK / US / Canada / EU Passport + NICOP",
              "Saudi Tourist E-Visa / UK EVW or Operator Umrah Visa",
              "Verify Umrah permission & Nusuk app registration",
              "Synced hotel BRNs, private GMC Yukon pickup, & shared rooming",
            ],
            [
              "UAE / KSA / GCC Resident Pakistani Passport",
              "GCC Resident E-Visa or Operator Umrah Visa",
              "Valid >=3 mo GCC residency + passport >=6 mo",
              "Joined onto unified family ground fleet & hotel room block",
            ],
          ],
        },
      },
      {
        id: "unified-private-transport-and-luggage",
        heading: "Meeting at Jeddah Terminals & Sizing One Family Vehicle",
        paragraphs: [
          "Note an important airport detail at King Abdulaziz International Airport (JED): Saudia, British Airways, Emirates, and Qatar Airways land at JED Terminal 1, whereas seasonal charter or select PIA/budget Umrah flights occasionally land at JED North or Hajj Terminals miles apart across the airfield! When sizing your private Hyundai Staria, GMC Yukon XL, or Toyota HiAce, share exact flight numbers for EVERY branch so our ground coordinator schedules dual terminal pickups or advises landing both branches into Terminal 1 / Madinah Airport cleanly.",
          "Remember also how luggage scales across two continents: overseas relatives flying from London Heathrow or Toronto with two 23 kg bags each plus Lahore parents bringing gifts quickly reach 10+ heavy suitcases. Booking a 10-to-12 seat Toyota HiAce ensures nobody crams bags onto grandparents' laps during the 450 km Makkah to Madinah highway journey.",
        ],
        checklist: [
          "Compare passport validity (>= 6 months) across BOTH UK/US/Canada passports and Pakistani parents' machine-readable passports.",
          "Verify whether overseas children holding Western passports carry valid Nusuk profiles before attempting Rawdah permit grouping.",
          "Send all PNR itineraries (foreign + Pakistan flights) to one WhatsApp coordinator to avoid JED Terminal 1 vs North Terminal mismatches.",
          "Approve itemized PKR quotes cleanly online while parents inspect printed documents face-to-face in Lahore Cantt if desired.",
        ],
      },
      {
        id: "remote-payment-trust-and-lahore-pickup",
        heading: "Transparent Payment Milestones & Lahore Family Handover",
        paragraphs: [
          "Overseas sponsors paying from London, New York, Toronto, or Dubai understandably prioritize clear paper trails when coordinating bookings for aging parents in Punjab. Every Al Ramlah Travels submission generates a sequential ART booking reference tracked online so both the diaspora sponsor abroad and relatives in Lahore verify quote updates, approved payment receipts, and finalized voucher readiness simultaneously.",
          "Parents residing near Askari 10, DHA Lahore, Cantt, or Gulberg are always welcome to visit our Airport Road desk with original passports for Visa Bio verification, complimentary luggage tags, Ihram reminders, and bilingual Urdu/English Saudi emergency contact cards prior to departure.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "Can UK, US, or Canadian citizens of Pakistani origin book Al Ramlah Travels hotels and transfers while holding their own e-visa?",
        answer:
          "Yes. Through our Custom Journey Builder, you can disable Visa for diaspora travelers holding valid Saudi tourist e-visas or EVW permits while bundling unified Makkah/Madinah courtyard hotels, private GMC/HiAce transfers, and guided Ziyarat alongside Pakistani parents.",
      },
      {
        question:
          "Does a NICOP card alone substitute for a Pakistani passport or Saudi visa?",
        answer:
          "No. A NICOP confirms Pakistani overseas citizenship for entry back into Pakistan and NADRA records, but international boarding and Saudi immigration rely strictly on your active passport and valid Saudi visa or EVW.",
      },
      {
        question:
          "How can an overseas son in London or Toronto verify payments made for parents in Lahore?",
        answer:
          "Every booking generates a unique ART tracking reference and digital status portal where family members view exact approval status, payment verification milestones, and QR-signed confirmation vouchers.",
      },
      {
        question:
          "Should overseas families enter Saudi Arabia on their UK/US passport or Pakistani passport?",
        answer:
          "Most dual citizens with UK, US, Canadian, or EU passports find entering on their Western passport (with valid Saudi tourist e-visa or UK EVW) faster, while parents on Pakistani passports travel via operator-issued Umrah e-visas; always double-check current Saudi Nusuk & airline boarding rules for your specific nationality.",
      },
    ],
    contextualLinks: [
      {
        href: "/custom-umrah",
        label: "Coordinate Multi-Origin Custom Umrah",
        contextNote:
          "Select shared hotels, private HiAce/GMC vans, and custom stay sequences.",
      },
      {
        href: "/about",
        label: "Meet Our Askari 10 Lahore Cantt Desk",
        contextNote:
          "See how we serve overseas sponsors alongside Lahore walk-in parents.",
      },
      {
        href: "/umrah-visa",
        label: "Compare Pakistani vs Diaspora Visa Rules",
        contextNote:
          "Review our Passport & Residency Visa Matrix across PK, UK, US, CA, EU, and GCC.",
      },
      {
        href: "/hotels/madinah",
        label: "Book Adjoining Markaziyah Family Suites",
        contextNote:
          "Find connected Double, Triple, and Quad rooms steps from Masjid an-Nabawi.",
      },
    ],
  },
  {
    slug: "how-to-verify-registered-umrah-travel-agency-in-lahore",
    title: "How to Verify a Registered Umrah Travel Agency in Lahore (Checklist)",
    breadcrumbTitle: "Verify Lahore Umrah Agency",
    seoTitle: "Verify Registered Umrah Agency Lahore",
    seoDescription:
      "Protect your family against fake Umrah agents in Lahore: 7-point check for physical Askari 10 offices, DTS/MoRA rosters, ART quotes, PNRs & Nusuk Hotel BRNs.",
    category: "visa_and_nusuk",
    spokeKeys: ["lahore", "visa", "packages"],
    readingMinutes: 7,
    publishedAt: "2026-12-02",
    updatedAt: "2026-12-07",
    summary:
      "Before transferring a single rupee for an Umrah booking in Lahore or anywhere in Pakistan, families should confirm a verifiable staffed office, inspect official government registration records (DTS, MoRA/HGO, NTN) directly or on official portals, insist on itemized written quotations, and verify airline PNRs plus Nusuk Hotel BRNs independently.",
    arabicTerm: {
      arabic: "وَأَوْفُوا بِالْعَهْدِ إِنَّ الْعَهْدَ كَانَ مَسْئُولًا",
      transliteration: "Wa awfu bil-ahdi innal-ahda kana mas'ula",
      meaning: "And fulfill every covenant, for verily every covenant shall be questioned",
    },
    keyTakeaways: [
      "Never transfer pilgrimage deposits to anonymous WhatsApp-only mobile wallets or unverified personal JazzCash/Easypaisa accounts lacking a physical Lahore office address.",
      "Always inspect official DTS (Department of Tourist Services), Pakistan Ministry of Religious Affairs (MoRA) HGO lists, IATA status, or FBR NTN registrations in person or via official public government directories; never accept screenshots of cropped certificates.",
      "Require an itemized written quote separating Saudi visa, airline PNR sector, exact hotel names with meter distances, and transport legs before paying deposits.",
      "Verify issued Saudi Umrah e-visas directly on official Saudi MOFA / Nusuk verification pages and confirm live airline PNR codes on Saudia/PIA websites.",
    ],
    sections: [
      {
        id: "seven-point-lahore-agency-audit",
        heading: "7-Point Safety Audit Before Paying Any Umrah Deposit in Lahore",
        paragraphs: [
          "Sadly, seasonal social media ads across Punjab sometimes lure families with unrealistically cheap Ramadan or 15-day Umrah posters operated out of temporary WhatsApp numbers with zero accountable office. Protecting your parents' savings requires simple, firm due diligence that every honest, accountable travel operator welcomes.",
          "At Al Ramlah Travels, we operate physically at Office No. 38, Street 1, Sector C, Askari 10, Airport Road, Lahore Cantt (five minutes from Allama Iqbal International Airport) and publish zero unverified license placeholders online: corporate registration files, B2B Saudi fulfillment agreements, and verified settlement banking credentials are kept available for direct face-to-face inspection at our desk prior to payment.",
        ],
        table: {
          caption:
            "7-point verification protocol for Pakistani pilgrims evaluating Umrah agencies",
          columns: [
            "Verification Checkpoint",
            "Healthy / Accountable Agency Signal",
            "High-Risk Red Flag",
          ],
          rows: [
            [
              "1. Physical Office & Landline/Desk",
              "Staffed street address (e.g., Askari 10 Lahore Cantt) welcoming walk-in family reviews",
              "Refuses in-person office visits or meets only in cafes / parking lots",
            ],
            [
              "2. Government Credentials (DTS / MoRA / NTN)",
              "Verifiable certificates inspected on official government portals or in person",
              "Quotes blurry forwarded JPG badges or evades direct registration lookups",
            ],
            [
              "3. Written Itemized PKR Quote",
              "Numbered reference (e.g., ART-...) detailing visa, flights, exact hotels, & vehicle",
              "Vague WhatsApp voice notes promising best 5-star hotel near Haram without names",
            ],
            [
              "4. Honest Haram Distance Claims",
              "States exact meters (e.g., 450m flat vs 1,800m shuttle) transparently",
              "Calls every 2 km shuttle property 'walking distance to Haram'",
            ],
            [
              "5. Corporate Banking Integrity",
              "Verified agency/corporate bank account matching legal entity name",
              "Pressures urgent cash transfer to random unrelated third-party personal accounts",
            ],
            [
              "6. Airline PNR & Baggage Proof",
              "Provides verifiable airline booking reference or confirmed group block details",
              "Claims tickets only appear at airport counter on departure night",
            ],
            [
              "7. MOFA E-Visa & Hotel BRN",
              "Barcode-verified Saudi e-visa checkable online + confirmed hotel voucher BRN",
              "Delays sending visa PDF until hours before flight check-in",
            ],
          ],
        },
      },
      {
        id: "how-to-check-visas-and-pnrs-yourself",
        heading: "How Pilgrims Independently Verify Issued Visas & Tickets",
        paragraphs: [
          "Once your application advances from pending quote through payment verification, healthy agencies furnish verifiable proofs you can check on your own phone within seconds. Copy your 6-character airline PNR (booking reference) and surname directly into the operating airline's Manage Booking page (such as Saudia, PIA, Airblue, or Emirates) to confirm passenger spellings, sector dates, and checked baggage allowance.",
          "Similarly, every legitimate Saudi Umrah e-visa carries a unique visa number, passport reference, and MOFA application number that validates cleanly on official Saudi Ministry of Foreign Affairs / Saudi Visa verification portals alongside mandatory medical insurance status.",
        ],
        checklist: [
          "Visit the agency office in person (or send a trusted Lahore relative) before wiring large multi-family deposits.",
          "Insist on written cancellation, airline schedule-change, and refund policies before transferring funds.",
          "Ensure all passports, hotel names, room occupancy (Quad vs Sharing), and infant rules appear accurately on your booking voucher.",
          "Keep stamped payment receipts and track your booking status digitally using your assigned reference number.",
        ],
      },
      {
        id: "avoiding-bait-pricing-and-hidden-add-ons",
        heading: "Spotting Bait-and-Switch Quotes & Hidden Package Exclusions",
        paragraphs: [
          "A frequent pitfall across unverified Lahore flyers is deceptive 'all-inclusive' pricing that omits Saudi Umrah visa insurance, restricts check-in luggage to 20 kg with costly extra bag surprises, or swaps advertised 350m hotels for steep uphill properties two kilometers away once passports are submitted. Honest agencies separate visa, flight routing, exact hotel meters, and ground vehicle size plainly from day one.",
          "Always confirm in writing whether airport-to-hotel ground transfers use shared 49-seat buses or a dedicated private vehicle, verify exact return flight layover durations in Sharjah, Doha, or Muscat, and ensure both infants and elders are accounted for transparently before paying your initial deposit.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "Where is Al Ramlah Travels located in Lahore for in-person passport and credential verification?",
        answer:
          "Al Ramlah Travels operates at Office No. 38, Street 1, Sector C, Askari 10, Airport Road, Lahore Cantt, Pakistan, Monday to Saturday from 9:00 AM to 8:00 PM PKT.",
      },
      {
        question:
          "Why does a real agency sometimes mark a custom package as Live Rate instead of instant checkout?",
        answer:
          "Live international airfares and Makkah/Madinah nightly room tariffs fluctuate continuously; honest operators verify live availability and supplier BRN rates first instead of quoting stale bait prices.",
      },
      {
        question:
          "What should a written Umrah quotation include before I pay a deposit?",
        answer:
          "Every trustworthy quotation should state exact airline routing and baggage rules, named Makkah and Madinah hotels with walking or shuttle access, exact room occupancy (Sharing, Quad, Triple, or Double), visa inclusion, transport legs, and written refund terms.",
      },
      {
        question:
          "How can I verify that my issued Saudi Umrah e-visa is genuine?",
        answer:
          "Check the visa number and passport details directly on official Saudi Ministry of Foreign Affairs (MOFA) / Nusuk verification portals and match your confirmed Nusuk Hotel BRN itinerary.",
      },
    ],
    contextualLinks: [
      {
        href: "/about",
        label: "Inspect Al Ramlah Travels Lahore Credentials",
        contextNote:
          "Review our Askari 10 Lahore Cantt physical headquarters and operational standards.",
      },
      {
        href: "/contact",
        label: "Visit or Message Our Askari 10 Desk",
        contextNote:
          "Get office directions, working hours, and direct WhatsApp consultation.",
      },
      {
        href: "/refund-policy",
        label: "Read Transparent PKR Refund Policy",
        contextNote:
          "Review clear airline waiver, duplicate payment, and 7-working-day refund terms.",
      },
      {
        href: "/cancellation-charges",
        label: "Check Cancellation Charges Schedule",
        contextNote:
          "See itemized PKR fee breakdowns and worked cancellation examples upfront.",
      },
    ],
  },
] as const

export function getGuideBySlug(slug: string): UmrahAuthorityGuide | null {
  const normalized = (slug || "").trim().toLowerCase()
  if (!normalized) return null
  return UMRAH_AUTHORITY_GUIDES.find((g) => g.slug === normalized) ?? null
}

export function getGuidesByCategory(
  category: GuideCategoryKey
): readonly UmrahAuthorityGuide[] {
  return UMRAH_AUTHORITY_GUIDES.filter((g) => g.category === category)
}

export function getRelatedGuidesForSpoke(
  spokeKey: GuideSpokeKey,
  limit = 4
): readonly UmrahAuthorityGuide[] {
  const safeLimit = Math.max(1, Math.min(15, Math.floor(limit)))
  return UMRAH_AUTHORITY_GUIDES.filter((g) =>
    g.spokeKeys.includes(spokeKey)
  ).slice(0, safeLimit)
}

export function getSiblingGuides(
  slug: string,
  limit = 3
): readonly UmrahAuthorityGuide[] {
  const current = getGuideBySlug(slug)
  const safeLimit = Math.max(1, Math.min(15, Math.floor(limit)))
  if (!current) {
    return UMRAH_AUTHORITY_GUIDES.slice(0, safeLimit)
  }

  const sameCategory = UMRAH_AUTHORITY_GUIDES.filter(
    (g) => g.slug !== current.slug && g.category === current.category
  )
  const overlappingSpoke = UMRAH_AUTHORITY_GUIDES.filter(
    (g) =>
      g.slug !== current.slug &&
      g.category !== current.category &&
      g.spokeKeys.some((k) => current.spokeKeys.includes(k))
  )
  const fallback = UMRAH_AUTHORITY_GUIDES.filter(
    (g) =>
      g.slug !== current.slug &&
      g.category !== current.category &&
      !overlappingSpoke.includes(g)
  )

  return [...sameCategory, ...overlappingSpoke, ...fallback].slice(0, safeLimit)
}

export function getAllGuideSitemapEntries(): MetadataRoute.Sitemap {
  const latestTimestamp = UMRAH_AUTHORITY_GUIDES.reduce(
    (latest, guide) => (guide.updatedAt > latest ? guide.updatedAt : latest),
    "2026-12-06"
  )

  const hubEntry: MetadataRoute.Sitemap[number] = {
    url: `${CANONICAL_ORIGIN}/guides`,
    lastModified: new Date(`${latestTimestamp}T00:00:00.000Z`),
    changeFrequency: "weekly",
    priority: 0.85,
  }

  const articleEntries: MetadataRoute.Sitemap = UMRAH_AUTHORITY_GUIDES.map(
    (guide) => ({
      url: `${CANONICAL_ORIGIN}/guides/${encodeURIComponent(guide.slug)}`,
      lastModified: new Date(`${guide.updatedAt}T00:00:00.000Z`),
      changeFrequency: "weekly",
      priority: guide.featured ? 0.82 : 0.78,
    })
  )

  return [hubEntry, ...articleEntries]
}

