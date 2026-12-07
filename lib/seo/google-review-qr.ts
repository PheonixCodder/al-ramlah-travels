import QRCode from "qrcode"
import {
  BRAND_ARABIC_NAME,
  BRAND_CITY,
  BRAND_COUNTRY,
  BRAND_GEO,
  BRAND_GOOGLE_REVIEW_URL,
  BRAND_MAPS_EMBED_URL,
  BRAND_NAME,
  BRAND_PRIMARY_WHATSAPP,
  BRAND_PRIMARY_WHATSAPP_E164,
  BRAND_SECONDARY_PHONE,
  BRAND_SECONDARY_PHONE_E164,
  BRAND_SOCIAL_URLS,
  BRAND_SUPPORT_EMAIL,
  BRAND_WEBSITE_URL,
  BRAND_WORKING_HOURS,
} from "@/lib/constants/brand"
import { toWaMeUrl } from "@/lib/phone"

export const GOOGLE_REVIEW_AUDIT_ACTION =
  "application.google_review_requested" as const

export interface GoogleReviewEligibilityResult {
  hasReturnDate: boolean
  returnDateIso: string | null
  daysSinceReturn: number | null
  isReturned: boolean
  isEligibleForAutoCron: boolean
  statusLabel: string
}

/**
 * Computes post-trip return status in PKT (`UTC+5`) so staff and the automated
 * 48h-14d outreach step share identical deterministic eligibility math.
 */
export function evaluatePostTripReviewEligibility(
  returnDateIso: string | null | undefined,
  now: Date = new Date()
): GoogleReviewEligibilityResult {
  const cleanIso = typeof returnDateIso === "string" ? returnDateIso.trim() : ""
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanIso)) {
    return {
      hasReturnDate: false,
      returnDateIso: null,
      daysSinceReturn: null,
      isReturned: false,
      isEligibleForAutoCron: false,
      statusLabel: "Flexible return date (manual review outreach ready anytime)",
    }
  }

  const pktNowMs = now.getTime() + 5 * 60 * 60 * 1000
  const pktToday = new Date(pktNowMs)
  const todayUtcMidnight = Date.UTC(
    pktToday.getUTCFullYear(),
    pktToday.getUTCMonth(),
    pktToday.getUTCDate()
  )

  const [y, m, d] = cleanIso.split("-").map(Number)
  const returnUtcMidnight = Date.UTC(y, m - 1, d)
  const daysSinceReturn = Math.floor(
    (todayUtcMidnight - returnUtcMidnight) / (24 * 60 * 60 * 1000)
  )

  const isReturned = daysSinceReturn >= 0
  const isEligibleForAutoCron = daysSinceReturn >= 2 && daysSinceReturn <= 14

  let statusLabel: string
  if (daysSinceReturn < 0) {
    const daysRemaining = Math.abs(daysSinceReturn)
    statusLabel = `Trip returns in ${daysRemaining} ${daysRemaining === 1 ? "day" : "days"} (${cleanIso})`
  } else if (daysSinceReturn === 0) {
    statusLabel = `Returning today (${cleanIso})`
  } else if (daysSinceReturn === 1) {
    statusLabel = `Returned yesterday (${cleanIso}) · Auto-email triggers at 48h`
  } else {
    statusLabel = `Returned ${daysSinceReturn} days ago (${cleanIso}) · Ready for review request`
  }

  return {
    hasReturnDate: true,
    returnDateIso: cleanIso,
    daysSinceReturn,
    isReturned,
    isEligibleForAutoCron,
    statusLabel,
  }
}

/**
 * Generates a deterministic, zero-network Haramain Emerald (`#0A3622` on `#FAF7F0`)
 * SVG QR code pointing directly to Al Ramlah Travels' verified Google Maps Write-a-Review sheet.
 */
export async function generateGoogleReviewQrSvg(
  reviewUrl: string = BRAND_GOOGLE_REVIEW_URL
): Promise<string> {
  const safeUrl = reviewUrl.trim() || BRAND_GOOGLE_REVIEW_URL
  return QRCode.toString(safeUrl, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 1,
    width: 192,
    color: {
      dark: "#0A3622",
      light: "#FAF7F0",
    },
  })
}

/**
 * Neutral, Google-Maps-policy-compliant post-trip WhatsApp message (`OD-10`, `OD-12`).
 * Invites honest feedback from returning pilgrims without star-gating or incentives.
 */
export function buildPostTripGoogleReviewWhatsappMessage(params: {
  customerName: string
  referenceNumber: string
  agencyName?: string
  reviewUrl?: string
}): string {
  const cleanName = params.customerName.trim() || "Respected Pilgrim"
  const cleanAgency = params.agencyName?.trim() || BRAND_NAME
  const cleanRef = params.referenceNumber.trim()
  const cleanUrl = params.reviewUrl?.trim() || BRAND_GOOGLE_REVIEW_URL

  return [
    `Assalamu Alaikum ${cleanName},`,
    "",
    `Umrah Mubarak from the ${cleanAgency} team in Askari 10, Lahore! Taqabbalallahu minna wa minkum. May Allah accept your pilgrimage and prayers.`,
    "",
    `Now that your journey (${cleanRef}) is complete, we would be grateful if you could share a brief, honest review of your experience on our official Google Maps profile to help other Pakistani families planning their pilgrimage:`,
    cleanUrl,
    "",
    `JazakAllahu Khairan,`,
    `${cleanAgency} · Lahore Cantt HQ`,
  ].join("\n")
}

export function buildPostTripGoogleReviewWaMeHref(params: {
  customerWhatsappOrPhone: string
  customerName: string
  referenceNumber: string
  agencyName?: string
  reviewUrl?: string
}): string | null {
  const message = buildPostTripGoogleReviewWhatsappMessage(params)
  const href = toWaMeUrl(params.customerWhatsappOrPhone, message)
  return href.length > 0 ? href : null
}

export interface NapCitationDirectoryEntry {
  id: string
  name: string
  tier: "tier_1_global" | "tier_1_pakistan" | "industry_trust"
  regionLabel: string
  submissionUrl: string
  seoImpactNote: string
}

export interface StandardizedNapProfile {
  businessName: string
  arabicName: string
  primaryCategory: string
  secondaryCategories: readonly string[]
  streetAddress: string
  locality: string
  postalCode: string
  country: string
  latitude: number
  longitude: number
  primaryPhoneLocal: string
  primaryPhoneE164: string
  secondaryPhoneLocal: string
  secondaryPhoneE164: string
  supportEmail: string
  websiteUrl: string
  workingHours: string
  googleMapsCidUrl: string
  googleReviewUrl: string
  shortDescription160: string
  fullDescription750: string
  socialUrls: {
    facebook: string
    instagram: string
    youtube: string
    tiktok: string
  }
}

export const STANDARDIZED_ASKARI_10_NAP_PROFILE: StandardizedNapProfile = {
  businessName: BRAND_NAME,
  arabicName: BRAND_ARABIC_NAME,
  primaryCategory: "Travel Agency",
  secondaryCategories: ["Tour Operator", "Visa Consulting Service"],
  streetAddress: "Office No. 38, Street 1, Sector C, Askari 10, Airport Road, Lahore Cantt",
  locality: BRAND_CITY,
  postalCode: "54810",
  country: BRAND_COUNTRY,
  latitude: BRAND_GEO.latitude,
  longitude: BRAND_GEO.longitude,
  primaryPhoneLocal: "0327 4029701",
  primaryPhoneE164: BRAND_PRIMARY_WHATSAPP_E164,
  secondaryPhoneLocal: "0319 0462638",
  secondaryPhoneE164: BRAND_SECONDARY_PHONE_E164,
  supportEmail: BRAND_SUPPORT_EMAIL,
  websiteUrl: BRAND_WEBSITE_URL,
  workingHours: BRAND_WORKING_HOURS,
  googleMapsCidUrl: BRAND_MAPS_EMBED_URL,
  googleReviewUrl: BRAND_GOOGLE_REVIEW_URL,
  shortDescription160:
    "Al Ramlah Travels in Askari 10, Lahore offers confirmed 7, 15 & 21-day Umrah packages, Saudi e-Visas, Hajj 2027 guidance & group flights in transparent PKR.",
  fullDescription750:
    "Al Ramlah Travels (سفريات الرملة) is an Umrah, Hajj 2027, Saudi e-visa, and group air ticket concierge headquartered at Office No. 38, Street 1, Sector C, Askari 10, Airport Road, Lahore Cantt (54810). Serving pilgrim families across Lahore, Karachi, Islamabad, Multan, Sialkot, Faisalabad, Peshawar, Quetta, and the overseas Pakistani diaspora, we plan confirmed fixed-departure 7, 10, 15, 21, and 28-day Umrah packages, Ramadan 2027 journeys, bespoke 5-pillar Haramain itineraries, walking-distance Makkah and Madinah Markaziyah hotels, private GMC/SUV ground transfers, and guided Ziyarat with transparent PKR fares.",
  socialUrls: {
    facebook: BRAND_SOCIAL_URLS.facebook,
    instagram: BRAND_SOCIAL_URLS.instagram,
    youtube: BRAND_SOCIAL_URLS.youtube,
    tiktok: BRAND_SOCIAL_URLS.tiktok,
  },
}

export const PAKISTAN_NAP_CITATION_DIRECTORIES: readonly NapCitationDirectoryEntry[] =
  [
    {
      id: "bing_places",
      name: "Bing Places for Business (1-Click Import from Google Business Profile)",
      tier: "tier_1_global",
      regionLabel: "Global + ChatGPT Search",
      submissionUrl: "https://www.bingplaces.com/",
      seoImpactNote:
        "Powers Microsoft Bing Maps and ChatGPT / Copilot local travel agency citations; supports instant 1-click import from your verified Google Business Profile.",
    },
    {
      id: "apple_business_connect",
      name: "Apple Business Connect (Apple Maps)",
      tier: "tier_1_global",
      regionLabel: "Global (iPhone / Safari / Siri)",
      submissionUrl: "https://businessconnect.apple.com/",
      seoImpactNote:
        "Verifies your Askari 10 Lahore pin across Apple Maps, Safari Local Search, and iOS WhatsApp/Maps previews.",
    },
    {
      id: "linkedin_company",
      name: "LinkedIn Official Company Page",
      tier: "tier_1_global",
      regionLabel: "Global Knowledge Graph",
      submissionUrl: "https://www.linkedin.com/company/setup/new/",
      seoImpactNote:
        "Ranks on Google Page 1 for brand searches within days and reinforces corporate entity trust alongside Facebook, Instagram & YouTube.",
    },
    {
      id: "lcci_lahore",
      name: "Lahore Chamber of Commerce & Industry (LCCI) Member Directory",
      tier: "tier_1_pakistan",
      regionLabel: "Lahore, Pakistan (.org.pk)",
      submissionUrl: "https://www.lcci.com.pk/",
      seoImpactNote:
        "Highest-authority Lahore institutional backlink (.org.pk) confirming legal commercial presence in Lahore Cantt.",
    },
    {
      id: "taap_pakistan",
      name: "Travel Agents Association of Pakistan (TAAP)",
      tier: "tier_1_pakistan",
      regionLabel: "Pakistan Travel Trade",
      submissionUrl: "https://www.taap.org.pk/",
      seoImpactNote:
        "Industry-specific Pakistani travel trade citation paired with DTS & IATA accreditation.",
    },
    {
      id: "jamals_yellow_pages",
      name: "Jamals Yellow Pages of Pakistan",
      tier: "tier_1_pakistan",
      regionLabel: "Pakistan B2B / Local",
      submissionUrl: "https://www.jamals.com/",
      seoImpactNote:
        "Long-standing Pakistani commercial directory indexed by Google.com.pk for local NAP consistency.",
    },
    {
      id: "pakbiz_directory",
      name: "PakBiz Pakistan Business Directory",
      tier: "tier_1_pakistan",
      regionLabel: "Pakistan Business",
      submissionUrl: "https://www.pakbiz.com/",
      seoImpactNote:
        "Strengthens Lahore Travel & Tour Operator category backlinks and local phone/address corroboration.",
    },
    {
      id: "businesslist_pk",
      name: "BusinessList.pk (Lahore Travel Agencies)",
      tier: "tier_1_pakistan",
      regionLabel: "Lahore / Pakistan",
      submissionUrl: "https://www.businesslist.pk/",
      seoImpactNote:
        "Structured Pakistani local business citation with Askari 10 postal code (54810) and website link.",
    },
    {
      id: "enrollbusiness_pk",
      name: "EnrollBusiness Pakistan (pk.enrollbusiness.com)",
      tier: "tier_1_pakistan",
      regionLabel: "Lahore / Pakistan",
      submissionUrl: "https://pk.enrollbusiness.com/",
      seoImpactNote:
        "Fast-indexing local citation page corroborating Office No. 38, Askari 10 address and +92 327 4029701.",
    },
    {
      id: "trustpilot",
      name: "Trustpilot Business Profile",
      tier: "industry_trust",
      regionLabel: "Global + UK/USA/Canada Diaspora",
      submissionUrl: "https://business.trustpilot.com/",
      seoImpactNote:
        "Trusted third-party verification profile especially valued by overseas UK, US & Canadian Pakistani families booking Land-Only packages.",
    },
    {
      id: "tripadvisor",
      name: "TripAdvisor Tour Operator Listing",
      tier: "industry_trust",
      regionLabel: "Global Travel Entity",
      submissionUrl: "https://www.tripadvisor.com/Owners",
      seoImpactNote:
        "High-Domain-Rating travel entity corroboration recognized directly by Google's Travel Knowledge Graph.",
    },
    {
      id: "rozee_company",
      name: "Rozee.pk Verified Employer Page",
      tier: "tier_1_pakistan",
      regionLabel: "Pakistan Corporate",
      submissionUrl: "https://www.rozee.pk/",
      seoImpactNote:
        "High-authority `.pk` corporate profile confirming Lahore headquarters and NTN-verified business identity.",
    },
  ] as const

export function formatPlainTextNapCitationBlock(
  profile: StandardizedNapProfile = STANDARDIZED_ASKARI_10_NAP_PROFILE
): string {
  return [
    `Business Name: ${profile.businessName} (${profile.arabicName})`,
    `Primary Category: ${profile.primaryCategory}`,
    `Additional Categories: ${profile.secondaryCategories.join(", ")}`,
    `Address: ${profile.streetAddress}, ${profile.locality}, ${profile.postalCode}, ${profile.country}`,
    `Coordinates: ${profile.latitude}, ${profile.longitude}`,
    `Primary Phone / WhatsApp: ${profile.primaryPhoneE164} (${BRAND_PRIMARY_WHATSAPP})`,
    `Secondary Phone: ${profile.secondaryPhoneE164} (${BRAND_SECONDARY_PHONE})`,
    `Email: ${profile.supportEmail}`,
    `Website: ${profile.websiteUrl}`,
    `Working Hours: ${profile.workingHours}`,
    `Google Maps CID: ${profile.googleMapsCidUrl}`,
    `Google Review Link: ${profile.googleReviewUrl}`,
    `Short Bio (160c): ${profile.shortDescription160}`,
    `Full Description: ${profile.fullDescription750}`,
  ].join("\n")
}
