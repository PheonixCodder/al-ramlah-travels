import { AL_RAMLAH_BRAND, BRAND_WEBSITE_URL } from "@/lib/constants/brand"
import type { SocialProviderId } from "@/lib/social/types"

export const SEO_SPOTLIGHT_PRESET_IDS = [
  "lahore_15_days",
  "lahore_21_days",
  "lahore_monthly",
  "islamabad_direct",
  "karachi_umrah",
  "ramadan_2027",
] as const

export type SeoSpotlightPresetId = (typeof SEO_SPOTLIGHT_PRESET_IDS)[number]

export type SeoSpotlightPresetAlias =
  | "islamabad_umrah"
  | "current_month_departures"

export interface SeoSpotlightCatalogSummaryInput {
  lowestQuadPkr: number | null
  activePackagesCount: number
  sampleAirlineName: string | null
  closestMakkahMeters: number | null
  monthLabel: string
  canonicalSpokePath: string
}

export interface SeoSpotlightPlatformCopy {
  provider: SocialProviderId
  providerLabel: string
  headlineOrHook: string
  caption: string
  firstComment: string
  utmUrl: string
  youtubeTitle?: string
  gmbCallToActionType?: "BOOK" | "LEARN_MORE"
  hashtags: string[]
  characterCount: number
  maxCharacters: number
}

export interface SeoSpotlightCandidate {
  presetId: SeoSpotlightPresetId
  label: string
  badge: string
  campaignTag: string
  primaryKeyword: string
  secondaryKeywords: string[]
  summary: SeoSpotlightCatalogSummaryInput
  priceAnchorLabel: string
  canonicalUrl: string
  campaignSlug: string
  campaignTitle: string
  globalDefaultCaption: string
  globalFirstComment: string
  platforms: Record<SocialProviderId, SeoSpotlightPlatformCopy>
}

export type SeoSpotlightPreset = SeoSpotlightCandidate

export interface SocialKnowledgeGraphChecklistItem {
  id: string
  stepNumber: number
  title: string
  channel: string
  actionSummary: string
  verificationTarget: string
}

export const SOCIAL_KNOWLEDGE_GRAPH_CHECKLIST: readonly SocialKnowledgeGraphChecklistItem[] =
  [
    {
      id: "bio-apex-links",
      stepNumber: 1,
      title: "Link Canonical Apex Website in Every Social Bio",
      channel: "Instagram, Facebook, YouTube, TikTok",
      actionSummary: `Set the website bio link on Instagram (@al_ramlah_travels), Facebook, YouTube (@alramlahtravels), and TikTok (@alramlahtravels) strictly to ${AL_RAMLAH_BRAND.websiteUrl} rather than www or third-party link trees.`,
      verificationTarget: AL_RAMLAH_BRAND.websiteUrl,
    },
    {
      id: "gbp-primary-category",
      stepNumber: 2,
      title: "Set Google Business Profile Primary Category",
      channel: "Google Business Profile",
      actionSummary:
        'Open Google Business Profile -> Edit Profile -> Business Category and confirm Primary Category is "Travel agency" with secondary categories "Tour agency" and "Visa and passport office".',
      verificationTarget: "Primary Category: Travel agency",
    },
    {
      id: "gbp-social-profiles",
      stepNumber: 3,
      title: "Connect All 4 Social URLs Inside GBP Social Profiles",
      channel: "Google Business Profile",
      actionSummary: `In Google Business Profile -> Edit Profile -> Contact -> Social Profiles, add all 4 canonical handles matching JSON-LD sameAs: Facebook (${AL_RAMLAH_BRAND.socialUrls.facebook}), Instagram (${AL_RAMLAH_BRAND.socialUrls.instagram}), YouTube (${AL_RAMLAH_BRAND.socialUrls.youtube}), and TikTok (${AL_RAMLAH_BRAND.socialUrls.tiktok}).`,
      verificationTarget: "4 matching social profile links in GBP",
    },
    {
      id: "nap-consistency",
      stepNumber: 4,
      title: "Enforce Exact Askari 10 Lahore Cantt NAP Across Posts",
      channel: "Core 5 Channels",
      actionSummary: `Keep the verified headquarters address (${AL_RAMLAH_BRAND.officeAddress}) and hotline (+92 327 4029701) identical across Google Business Profile Updates, Instagram, Facebook, and YouTube descriptions.`,
      verificationTarget: "Askari 10, Airport Road, Lahore Cantt | +92 327 4029701",
    },
    {
      id: "pin-lahore-15d-spotlight",
      stepNumber: 5,
      title: "Publish and Pin the Lahore 15 Days Umrah Spotlight",
      channel: "Instagram, Facebook & Google Business Profile",
      actionSummary:
        'Select "15 Days Lahore" below, publish to Google Business Profile, Instagram, and Facebook, and pin it at the top of Instagram & Facebook pointing to /umrah-packages/from-lahore/15-days.',
      verificationTarget: `${AL_RAMLAH_BRAND.websiteUrl}/umrah-packages/from-lahore/15-days`,
    },
  ] as const

interface PresetMetaDefinition {
  presetId: SeoSpotlightPresetId
  label: string
  badge: string
  campaignTag: string
  campaignSlug: string
  defaultSpokePath: string
  getPrimaryKeyword: (monthLabel: string) => string
  getSecondaryKeywords: (monthLabel: string) => string[]
  getYoutubeShortHeadline: (monthLabel: string) => string
  hashtags: string[]
  tiktokHashtags: string[]
  defaultGmbCtaType: "BOOK" | "LEARN_MORE"
}

export const SEO_SPOTLIGHT_PRESETS_META: Readonly<
  Record<SeoSpotlightPresetId, PresetMetaDefinition>
> = {
  lahore_15_days: {
    presetId: "lahore_15_days",
    label: "15 Days Lahore",
    badge: "Top Search Intent",
    campaignTag: "ART-SEO-LHE15",
    campaignSlug: "seo_spotlight_lahore_15d",
    defaultSpokePath: "/umrah-packages/from-lahore/15-days",
    getPrimaryKeyword: () => "15 Days Umrah Package from Lahore (LHE)",
    getSecondaryKeywords: () => [
      "15 days umrah package from lahore",
      "lahore umrah package 2026",
      "umrah packages from lahore",
    ],
    getYoutubeShortHeadline: () => "15 Days Umrah Package from Lahore (LHE)",
    hashtags: [
      "#15DaysUmrahPackage",
      "#UmrahFromLahore",
      "#AlRamlahTravels",
      "#LahoreUmrah2026",
      "#UmrahPackagesPakistan",
      "#Makkah",
      "#Madinah",
      "#Haramain",
      "#Askari10",
    ],
    tiktokHashtags: [
      "#15DaysUmrahPackage",
      "#UmrahFromLahore",
      "#AlRamlahTravels",
      "#LahoreUmrah2026",
      "#umrah",
    ],
    defaultGmbCtaType: "BOOK",
  },
  lahore_21_days: {
    presetId: "lahore_21_days",
    label: "21 Days Lahore",
    badge: "Long-Stay Value",
    campaignTag: "ART-SEO-LHE21",
    campaignSlug: "seo_spotlight_lahore_21d",
    defaultSpokePath: "/umrah-packages/from-lahore/21-days",
    getPrimaryKeyword: () => "21 Days Umrah Package from Lahore (LHE)",
    getSecondaryKeywords: () => [
      "21 days umrah package from lahore",
      "21 days economy umrah lahore",
      "long stay umrah pakistan",
    ],
    getYoutubeShortHeadline: () => "21 Days Umrah Package from Lahore (LHE)",
    hashtags: [
      "#21DaysUmrahPackage",
      "#UmrahFromLahore",
      "#AlRamlahTravels",
      "#LahoreUmrah2026",
      "#EconomyUmrah",
      "#Makkah",
      "#Madinah",
      "#UmrahPakistan",
    ],
    tiktokHashtags: [
      "#21DaysUmrahPackage",
      "#UmrahFromLahore",
      "#AlRamlahTravels",
      "#LahoreUmrah2026",
      "#umrah",
    ],
    defaultGmbCtaType: "BOOK",
  },
  lahore_monthly: {
    presetId: "lahore_monthly",
    label: "Monthly Lahore",
    badge: "Rolling PKT Batch",
    campaignTag: "ART-SEO-LHEMO",
    campaignSlug: "seo_spotlight_lahore_monthly",
    defaultSpokePath: "/umrah-packages/from-lahore",
    getPrimaryKeyword: (monthLabel) =>
      `${monthLabel} Umrah Packages from Lahore (LHE)`,
    getSecondaryKeywords: (monthLabel) => [
      `${monthLabel.toLowerCase()} umrah packages from lahore`,
      "lahore monthly umrah departures",
      "allama iqbal airport umrah flights",
    ],
    getYoutubeShortHeadline: (monthLabel) =>
      `${monthLabel} Umrah Packages from Lahore`,
    hashtags: [
      "#UmrahFromLahore",
      "#LahoreUmrah2026",
      "#AlRamlahTravels",
      "#UmrahDepartures",
      "#UmrahPackages",
      "#Makkah",
      "#Madinah",
      "#Askari10",
    ],
    tiktokHashtags: [
      "#UmrahFromLahore",
      "#LahoreUmrah2026",
      "#AlRamlahTravels",
      "#umrah",
      "#pakistan",
    ],
    defaultGmbCtaType: "BOOK",
  },
  islamabad_direct: {
    presetId: "islamabad_direct",
    label: "Islamabad Direct",
    badge: "ISB Gateway",
    campaignTag: "ART-SEO-ISB",
    campaignSlug: "seo_spotlight_islamabad_direct",
    defaultSpokePath: "/umrah-packages/from-islamabad",
    getPrimaryKeyword: () => "Direct Umrah Packages from Islamabad (ISB)",
    getSecondaryKeywords: () => [
      "umrah packages from islamabad",
      "islamabad to jeddah umrah direct flight",
      "rawalpindi umrah packages",
    ],
    getYoutubeShortHeadline: () => "Direct Umrah Packages from Islamabad (ISB)",
    hashtags: [
      "#UmrahFromIslamabad",
      "#IslamabadUmrah",
      "#AlRamlahTravels",
      "#RawalpindiUmrah",
      "#DirectUmrahFlights",
      "#Makkah",
      "#Madinah",
      "#Umrah2027",
    ],
    tiktokHashtags: [
      "#UmrahFromIslamabad",
      "#AlRamlahTravels",
      "#IslamabadUmrah",
      "#umrah",
      "#pakistan",
    ],
    defaultGmbCtaType: "BOOK",
  },
  karachi_umrah: {
    presetId: "karachi_umrah",
    label: "Karachi Umrah",
    badge: "KHI Gateway",
    campaignTag: "ART-SEO-KHI",
    campaignSlug: "seo_spotlight_karachi_umrah",
    defaultSpokePath: "/umrah-packages/from-karachi",
    getPrimaryKeyword: () => "Umrah Packages from Karachi (KHI)",
    getSecondaryKeywords: () => [
      "umrah packages from karachi",
      "karachi to jeddah umrah flights",
      "jinnah international umrah packages",
    ],
    getYoutubeShortHeadline: () => "Umrah Packages from Karachi (KHI)",
    hashtags: [
      "#UmrahFromKarachi",
      "#KarachiUmrah",
      "#AlRamlahTravels",
      "#UmrahPackagesPakistan",
      "#SaudiaUmrah",
      "#Makkah",
      "#Madinah",
      "#Umrah2027",
    ],
    tiktokHashtags: [
      "#UmrahFromKarachi",
      "#AlRamlahTravels",
      "#KarachiUmrah",
      "#umrah",
      "#pakistan",
    ],
    defaultGmbCtaType: "BOOK",
  },
  ramadan_2027: {
    presetId: "ramadan_2027",
    label: "Ramadan 2027",
    badge: "Seasonal Peak",
    campaignTag: "ART-SEO-RAM27",
    campaignSlug: "seo_spotlight_ramadan_2027",
    defaultSpokePath: "/ramadan-umrah-2027",
    getPrimaryKeyword: () => "Ramadan Umrah Packages 2027 from Pakistan",
    getSecondaryKeywords: () => [
      "ramadan umrah packages 2027",
      "last 10 days ramadan umrah lahore",
      "ramadan 1st ashra umrah pakistan",
    ],
    getYoutubeShortHeadline: () => "Ramadan Umrah Packages 2027 Pakistan",
    hashtags: [
      "#RamadanUmrah2027",
      "#RamadanUmrah",
      "#AlRamlahTravels",
      "#UmrahFromLahore",
      "#ItikafMakkah",
      "#Makkah",
      "#Madinah",
      "#Umrah2027",
    ],
    tiktokHashtags: [
      "#RamadanUmrah2027",
      "#AlRamlahTravels",
      "#UmrahFromLahore",
      "#ramadanumrah",
      "#umrah",
    ],
    defaultGmbCtaType: "BOOK",
  },
}

const PRESET_ALIASES: Readonly<
  Record<SeoSpotlightPresetAlias, SeoSpotlightPresetId>
> = {
  islamabad_umrah: "islamabad_direct",
  current_month_departures: "lahore_monthly",
}

export function normalizeSeoSpotlightPresetId(
  raw: string
): SeoSpotlightPresetId | null {
  const cleaned = raw.trim().toLowerCase()
  if ((SEO_SPOTLIGHT_PRESET_IDS as readonly string[]).includes(cleaned)) {
    return cleaned as SeoSpotlightPresetId
  }
  if (cleaned in PRESET_ALIASES) {
    return PRESET_ALIASES[cleaned as SeoSpotlightPresetAlias]
  }
  return null
}

function normalizeSpokeCanonicalUrl(canonicalSpokePath: string): string {
  const trimmed = canonicalSpokePath.trim()
  if (!trimmed) {
    return BRAND_WEBSITE_URL
  }
  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`
  const cleanPath =
    normalizedPath === "/" ? "" : normalizedPath.replace(/\/+$/, "")
  return `${BRAND_WEBSITE_URL}${cleanPath}`
}

export function buildSeoSpotlightUtmUrl(
  canonicalSpokePath: string,
  provider: SocialProviderId,
  campaignSlug: string
): string {
  const baseUrl = normalizeSpokeCanonicalUrl(canonicalSpokePath)
  const utmSource = provider === "gmb" ? "gbp" : provider
  const url = new URL(baseUrl)
  url.searchParams.set("utm_source", utmSource)
  url.searchParams.set("utm_medium", "organic_social")
  url.searchParams.set("utm_campaign", campaignSlug)
  return url.toString()
}

function formatPriceAnchorLabel(lowestQuadPkr: number | null): string {
  if (
    typeof lowestQuadPkr === "number" &&
    Number.isFinite(lowestQuadPkr) &&
    lowestQuadPkr > 0
  ) {
    return `From PKR ${Math.round(lowestQuadPkr).toLocaleString("en-US")}`
  }
  return "Live Rate On Request"
}

function formatCompactPriceLabel(lowestQuadPkr: number | null): string {
  if (
    typeof lowestQuadPkr === "number" &&
    Number.isFinite(lowestQuadPkr) &&
    lowestQuadPkr > 0
  ) {
    return `From PKR ${Math.round(lowestQuadPkr).toLocaleString("en-US")}`
  }
  return "Live PKR"
}

function formatHaramHighlight(closestMakkahMeters: number | null): string {
  if (
    typeof closestMakkahMeters === "number" &&
    Number.isFinite(closestMakkahMeters) &&
    closestMakkahMeters >= 0
  ) {
    const meters = Math.round(closestMakkahMeters)
    if (meters === 0) {
      return "Direct Haram Courtyard (0m) Makkah & Central Madinah hotels"
    }
    if (meters <= 600) {
      return `${meters}m walking distance to Masjid al-Haram & central Madinah hotels`
    }
    return `Verified Makkah (${meters}m to Haram) & central Madinah shuttle/walking hotels`
  }
  return "Verified Makkah & Madinah Haramain hotels near Masjid al-Haram & Masjid an-Nabawi"
}

function clampYoutubeTitleWithShorts(headline: string, shortPrice: string): string {
  const suffix = ` | ${shortPrice} #Shorts`
  const maxTotal = 100
  if (headline.length + suffix.length <= maxTotal) {
    return `${headline}${suffix}`
  }
  const budget = Math.max(24, maxTotal - suffix.length)
  const sliced = headline.slice(0, budget).trim()
  const lastSpace = sliced.lastIndexOf(" ")
  const trimmedHeadline =
    lastSpace >= Math.floor(budget * 0.65)
      ? sliced.slice(0, lastSpace).trim()
      : sliced
  return `${trimmedHeadline}${suffix}`.slice(0, maxTotal)
}

const PROVIDER_MAX_CHARS: Readonly<Record<SocialProviderId, number>> = {
  gmb: 1500,
  instagram: 2200,
  facebook: 63206,
  youtube: 5000,
  tiktok: 2200,
}

const PROVIDER_LABELS: Readonly<Record<SocialProviderId, string>> = {
  gmb: "Google Business Profile",
  instagram: "Instagram",
  facebook: "Facebook",
  youtube: "YouTube Shorts",
  tiktok: "TikTok",
}

function buildWhatsAppBookingUrl(primaryKeyword: string, tag: string): string {
  const prefill = `Assalamu Alaikum Al Ramlah Travels! Inquiring about ${primaryKeyword} [${tag}]. Please share available departure seats and PKR rates.`
  return `https://wa.me/${AL_RAMLAH_BRAND.primaryWhatsappDigits}?text=${encodeURIComponent(prefill)}`
}

/**
 * Generates deterministic, wholesale-safe SEO & Local-Pack social copy
 * across Google Business Profile and Core 4 social platforms.
 */
export function generateSeoSpotlightCandidate(
  rawPresetId: SeoSpotlightPresetId | SeoSpotlightPresetAlias,
  summary: SeoSpotlightCatalogSummaryInput
): SeoSpotlightCandidate {
  const presetId = normalizeSeoSpotlightPresetId(rawPresetId) ?? "lahore_15_days"
  const meta = SEO_SPOTLIGHT_PRESETS_META[presetId]
  const cleanMonthLabel = summary.monthLabel.trim() || "Upcoming 2026"
  const spokePath = summary.canonicalSpokePath.trim() || meta.defaultSpokePath
  const canonicalUrl = normalizeSpokeCanonicalUrl(spokePath)

  const primaryKeyword = meta.getPrimaryKeyword(cleanMonthLabel)
  const secondaryKeywords = meta.getSecondaryKeywords(cleanMonthLabel)
  const priceAnchorLabel = formatPriceAnchorLabel(summary.lowestQuadPkr)
  const compactPrice = formatCompactPriceLabel(summary.lowestQuadPkr)
  const airlineLabel =
    summary.sampleAirlineName?.trim() || "Saudia, PIA & Gulf Carriers"
  const haramHighlight = formatHaramHighlight(summary.closestMakkahMeters)
  const countLabel =
    summary.activePackagesCount > 0
      ? `${summary.activePackagesCount} live departure option${summary.activePackagesCount === 1 ? "" : "s"} open`
      : "Custom & fixed departure seats open"

  const waUrl = buildWhatsAppBookingUrl(primaryKeyword, meta.campaignTag)
  const napLine = `${AL_RAMLAH_BRAND.officeAddress} | Hotline: ${AL_RAMLAH_BRAND.hotlineDisplay}`

  // 1. Google Business Profile (`gmb`): keyword + live PKR price in first 90 chars
  const gmbUtmUrl = buildSeoSpotlightUtmUrl(spokePath, "gmb", meta.campaignSlug)
  const gmbOpeningLine = `${primaryKeyword} - ${priceAnchorLabel}.`
  const gmbRawCaption = [
    gmbOpeningLine,
    "",
    `Flights & Schedule: ${airlineLabel} (${countLabel}).`,
    `Accommodations: ${haramHighlight}.`,
    "Inclusions: Saudi Umrah e-Visa with mandatory health insurance, Makkah-Madinah VIP ground transfers, and guided Ziyarat.",
    "",
    `Visit Al Ramlah Travels: ${AL_RAMLAH_BRAND.officeAddress}`,
    `WhatsApp & Call: ${AL_RAMLAH_BRAND.hotlineDisplay}`,
    `Book online: ${gmbUtmUrl}`,
  ]
    .join("\n")
    .slice(0, PROVIDER_MAX_CHARS.gmb)

  // 2. Instagram
  const igUtmUrl = buildSeoSpotlightUtmUrl(
    spokePath,
    "instagram",
    meta.campaignSlug
  )
  const igHook = `${primaryKeyword} (${priceAnchorLabel})`
  const igFirstComment = `Compare live dates for ${primaryKeyword}: ${igUtmUrl}\nWhatsApp Pilgrim Desk (${AL_RAMLAH_BRAND.primaryWhatsapp}): ${waUrl}`
  const igCaption = [
    `${igHook} [${meta.campaignTag}]`,
    "",
    `Depart with verified Askari 10 concierge care (${countLabel}):`,
    `- Carrier: ${airlineLabel}`,
    `- Hotels: ${haramHighlight}`,
    "- Complete Saudi Umrah e-Visa, medical insurance & Haramain transfers",
    "- Guided Makkah & Madinah Ziyarat tours",
    "",
    "See link in first comment for live seat availability and instant PKR booking.",
    "",
    `Office: ${napLine}`,
    "",
    meta.hashtags.join(" "),
  ]
    .join("\n")
    .slice(0, PROVIDER_MAX_CHARS.instagram)

  // 3. Facebook Pages
  const fbUtmUrl = buildSeoSpotlightUtmUrl(
    spokePath,
    "facebook",
    meta.campaignSlug
  )
  const fbHook = `${primaryKeyword} - ${priceAnchorLabel} (${countLabel})`
  const fbFirstComment = `Direct booking & departure calendar for ${primaryKeyword}: ${fbUtmUrl}\nInstant WhatsApp Desk: ${waUrl}`
  const fbCaption = [
    `${fbHook} [${meta.campaignTag}]`,
    "",
    "Verified Pilgrimage Arrangements by Al Ramlah Travels:",
    `- Flights: ${airlineLabel}`,
    `- Haramain Stays: ${haramHighlight}`,
    "- Complete Saudi Umrah e-Visa + mandatory insurance + AC ground transport",
    "- Guided Ziyarat in Makkah & Madinah",
    "",
    `View Live Schedule & Book Online: ${fbUtmUrl}`,
    `WhatsApp Reservations: ${waUrl}`,
    `Lahore Headquarters: ${napLine}`,
    "",
    meta.hashtags.join(" "),
  ].join("\n")

  // 4. YouTube Shorts (`title <= 100c`)
  const ytUtmUrl = buildSeoSpotlightUtmUrl(
    spokePath,
    "youtube",
    meta.campaignSlug
  )
  const youtubeTitle = clampYoutubeTitleWithShorts(
    meta.getYoutubeShortHeadline(cleanMonthLabel),
    compactPrice
  )
  const ytFirstComment = `Check live departure seats & PKR options: ${ytUtmUrl}\nWhatsApp Al Ramlah Travels: ${waUrl}`
  const ytCaption = [
    `${primaryKeyword} - ${priceAnchorLabel} [${meta.campaignTag}]`,
    "",
    `Explore live departures with Al Ramlah Travels (${countLabel}):`,
    `- Carrier: ${airlineLabel}`,
    `- Haramain Hotels: ${haramHighlight}`,
    "- Umrah Visa, insurance, Makkah-Madinah transfers & Ziyarat included",
    "",
    `Live Departure Calendar: ${ytUtmUrl}`,
    `WhatsApp Booking Desk: ${waUrl}`,
    `Lahore Office: ${napLine}`,
    "",
    `#Shorts ${meta.hashtags.slice(0, 6).join(" ")}`,
  ]
    .join("\n")
    .slice(0, PROVIDER_MAX_CHARS.youtube)

  // 5. TikTok
  const ttUtmUrl = buildSeoSpotlightUtmUrl(
    spokePath,
    "tiktok",
    meta.campaignSlug
  )
  const ttHook = `${primaryKeyword} (${priceAnchorLabel})`
  const ttFirstComment = `Live dates & PKR booking: ${ttUtmUrl} | WhatsApp: ${waUrl}`
  const ttCaption = [
    `${ttHook} [${meta.campaignTag}]`,
    `${airlineLabel} | ${haramHighlight}.`,
    `Book via ${ttUtmUrl} or visit ${AL_RAMLAH_BRAND.officeAddress} (+92 327 4029701).`,
    meta.tiktokHashtags.join(" "),
  ]
    .join("\n")
    .slice(0, PROVIDER_MAX_CHARS.tiktok)

  const platforms: Record<SocialProviderId, SeoSpotlightPlatformCopy> = {
    gmb: {
      provider: "gmb",
      providerLabel: PROVIDER_LABELS.gmb,
      headlineOrHook: gmbOpeningLine,
      caption: gmbRawCaption,
      firstComment: `View live schedule & book online: ${gmbUtmUrl}`,
      utmUrl: gmbUtmUrl,
      gmbCallToActionType: meta.defaultGmbCtaType,
      hashtags: meta.hashtags,
      characterCount: gmbRawCaption.length,
      maxCharacters: PROVIDER_MAX_CHARS.gmb,
    },
    instagram: {
      provider: "instagram",
      providerLabel: PROVIDER_LABELS.instagram,
      headlineOrHook: igHook,
      caption: igCaption,
      firstComment: igFirstComment,
      utmUrl: igUtmUrl,
      hashtags: meta.hashtags,
      characterCount: igCaption.length,
      maxCharacters: PROVIDER_MAX_CHARS.instagram,
    },
    facebook: {
      provider: "facebook",
      providerLabel: PROVIDER_LABELS.facebook,
      headlineOrHook: fbHook,
      caption: fbCaption,
      firstComment: fbFirstComment,
      utmUrl: fbUtmUrl,
      hashtags: meta.hashtags,
      characterCount: fbCaption.length,
      maxCharacters: PROVIDER_MAX_CHARS.facebook,
    },
    youtube: {
      provider: "youtube",
      providerLabel: PROVIDER_LABELS.youtube,
      headlineOrHook: youtubeTitle,
      youtubeTitle,
      caption: ytCaption,
      firstComment: ytFirstComment,
      utmUrl: ytUtmUrl,
      hashtags: meta.hashtags,
      characterCount: ytCaption.length,
      maxCharacters: PROVIDER_MAX_CHARS.youtube,
    },
    tiktok: {
      provider: "tiktok",
      providerLabel: PROVIDER_LABELS.tiktok,
      headlineOrHook: ttHook,
      caption: ttCaption,
      firstComment: ttFirstComment,
      utmUrl: ttUtmUrl,
      hashtags: meta.tiktokHashtags,
      characterCount: ttCaption.length,
      maxCharacters: PROVIDER_MAX_CHARS.tiktok,
    },
  }

  return {
    presetId,
    label: meta.label,
    badge: meta.badge,
    campaignTag: meta.campaignTag,
    primaryKeyword,
    secondaryKeywords,
    summary: {
      lowestQuadPkr: summary.lowestQuadPkr,
      activePackagesCount: summary.activePackagesCount,
      sampleAirlineName: summary.sampleAirlineName,
      closestMakkahMeters: summary.closestMakkahMeters,
      monthLabel: cleanMonthLabel,
      canonicalSpokePath: spokePath,
    },
    priceAnchorLabel,
    canonicalUrl,
    campaignSlug: meta.campaignSlug,
    campaignTitle: `${primaryKeyword} (${priceAnchorLabel})`,
    globalDefaultCaption: fbCaption,
    globalFirstComment: igFirstComment,
    platforms,
  }
}

const DEFAULT_EMPTY_SPOTLIGHT_SUMMARY: SeoSpotlightCatalogSummaryInput = {
  lowestQuadPkr: null,
  activePackagesCount: 0,
  sampleAirlineName: null,
  closestMakkahMeters: null,
  monthLabel: "",
  canonicalSpokePath: "",
}

export function buildSeoSpotlightCandidates(
  summaries: Partial<
    Record<SeoSpotlightPresetId, SeoSpotlightCatalogSummaryInput>
  > = {}
): SeoSpotlightCandidate[] {
  return SEO_SPOTLIGHT_PRESET_IDS.map((presetId) =>
    generateSeoSpotlightCandidate(
      presetId,
      summaries[presetId] ?? DEFAULT_EMPTY_SPOTLIGHT_SUMMARY
    )
  )
}
