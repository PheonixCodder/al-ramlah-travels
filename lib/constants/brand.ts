/**
 * Canonical Brand, Regulatory & Lahore HQ Single Source of Truth (`OD-10`, `T-050`).
 *
 * Verified headquarters address:
 * Office No. 38, Street 1, Sector C, Askari 10, Airport Road, Lahore Cantt, Pakistan
 *
 * Unverified regulatory licenses (DTS, MORA, IATA, NTN) and unverified corporate IBANs
 * default to `null` / `ibanVerified = false` until verified by a `super_admin` in `/admin/settings`.
 */

export const BRAND_NAME = "Al Ramlah Travels"
export const BRAND_LEGAL_NAME = "Al Ramlah Travels"
export const BRAND_ARABIC_NAME = "سفريات الرملة"
export const BRAND_ALTERNATE_NAMES = [
  "Alramlah Travels",
  "Al-Ramlah Travels",
  "Al Ramlah Travel",
  "Alramlah Travel",
  "سفريات الرملة",
] as const
export const BRAND_TAGLINE = "Where Purpose Meets Excellence"

export const BRAND_OFFICE_ADDRESS =
  "Office No. 38, Street 1, Sector C, Askari 10, Airport Road, Lahore Cantt, Pakistan"
export const BRAND_CITY = "Lahore"
export const BRAND_COUNTRY = "Pakistan"
export const BRAND_TIMEZONE = "Asia/Karachi"
export const BRAND_PKT_UTC_OFFSET_HOURS = 5

export const BRAND_PRIMARY_WHATSAPP = "03274029701"
export const BRAND_PRIMARY_WHATSAPP_E164 = "+923274029701"
export const BRAND_PRIMARY_WHATSAPP_DIGITS = "923274029701"

export const BRAND_SECONDARY_PHONE = "03190462638"
export const BRAND_SECONDARY_PHONE_E164 = "+923190462638"
export const BRAND_SECONDARY_PHONE_DIGITS = "923190462638"

export const BRAND_HOTLINE_DISPLAY = "+92 327 4029701 · +92 319 0462638"
export const BRAND_SUPPORT_EMAIL = "alramlahtravels@gmail.com"
export const BRAND_WEBSITE_URL = "https://alramlahtravels.com"
export const BRAND_WEBSITE_DOMAIN = "alramlahtravels.com"

export const BRAND_MAPS_EMBED_URL =
  "https://maps.google.com/maps?cid=3550691218750626388"
export const BRAND_GOOGLE_REVIEW_URL =
  "https://search.google.com/local/writereview?placeid=ChIJMSIefoEPGTkRVNq64NmWRjE"
export const BRAND_GEO = {
  latitude: 31.53124,
  longitude: 74.40682,
} as const
export const BRAND_WORKING_HOURS = "Monday to Saturday: 9:00 AM to 8:00 PM PKT"

export const BRAND_SOCIAL_URLS = {
  facebook: "https://facebook.com/1292243527316178",
  instagram: "https://www.instagram.com/al_ramlah_travels/",
  youtube: "https://youtube.com/@alramlahtravels",
  tiktok: "https://tiktok.com/@alramlahtravels",
} as const

export interface AgencySocialAndMapUrlsInput {
  facebookUrl?: string | null
  instagramUrl?: string | null
  youtubeUrl?: string | null
  tiktokUrl?: string | null
  mapsEmbedUrl?: string | null
}

export interface NormalizedAgencySocialAndMapUrls {
  facebookUrl: string
  instagramUrl: string
  youtubeUrl: string
  tiktokUrl: string
  mapsEmbedUrl: string
}

const LEGACY_INSTAGRAM_HANDLE_RE =
  /^https?:\/\/(?:www\.)?instagram\.com\/alramlahtravels\/?$/i
const LEGACY_FACEBOOK_HANDLE_RE =
  /^https?:\/\/(?:www\.)?facebook\.com\/alramlahtravels\/?$/i
const LEGACY_GENERIC_MAPS_QUERY_RE =
  /^https?:\/\/(?:www\.)?(?:maps\.google\.com\/(?:maps\/?)?|google\.com\/maps\/?)\?q=/i

function cleanValidHttpsUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === "https:" ? trimmed : null
  } catch {
    return null
  }
}

function stripWwwFromHttpsUrl(url: string): string {
  return url.replace(/^https:\/\/www\./i, "https://")
}

/**
 * Auto-heals stale legacy agency social handles and generic Google Maps `?q=` URLs
 * into canonical Knowledge Graph URLs while preserving custom valid HTTPS overrides.
 */
export function normalizeCanonicalAgencySocialUrls(
  input?: AgencySocialAndMapUrlsInput | null
): NormalizedAgencySocialAndMapUrls {
  const rawInstagram =
    typeof input?.instagramUrl === "string" ? input.instagramUrl.trim() : ""
  const instagramUrl =
    !rawInstagram || LEGACY_INSTAGRAM_HANDLE_RE.test(rawInstagram)
      ? BRAND_SOCIAL_URLS.instagram
      : (cleanValidHttpsUrl(rawInstagram) ?? BRAND_SOCIAL_URLS.instagram)

  const rawFacebook =
    typeof input?.facebookUrl === "string" ? input.facebookUrl.trim() : ""
  const validCustomFacebook = cleanValidHttpsUrl(rawFacebook)
  const facebookUrl =
    !rawFacebook || LEGACY_FACEBOOK_HANDLE_RE.test(rawFacebook)
      ? BRAND_SOCIAL_URLS.facebook
      : validCustomFacebook
        ? stripWwwFromHttpsUrl(validCustomFacebook)
        : BRAND_SOCIAL_URLS.facebook

  const validCustomYoutube = cleanValidHttpsUrl(input?.youtubeUrl)
  const youtubeUrl = validCustomYoutube
    ? stripWwwFromHttpsUrl(validCustomYoutube)
    : BRAND_SOCIAL_URLS.youtube

  const validCustomTiktok = cleanValidHttpsUrl(input?.tiktokUrl)
  const tiktokUrl = validCustomTiktok
    ? stripWwwFromHttpsUrl(validCustomTiktok)
    : BRAND_SOCIAL_URLS.tiktok

  const rawMaps =
    typeof input?.mapsEmbedUrl === "string" ? input.mapsEmbedUrl.trim() : ""
  const mapsEmbedUrl =
    !rawMaps || LEGACY_GENERIC_MAPS_QUERY_RE.test(rawMaps)
      ? BRAND_MAPS_EMBED_URL
      : (cleanValidHttpsUrl(rawMaps) ?? BRAND_MAPS_EMBED_URL)

  return {
    facebookUrl,
    instagramUrl,
    youtubeUrl,
    tiktokUrl,
    mapsEmbedUrl,
  }
}

export const BRAND_DEFAULT_SLA_HOURS = 24
export const BRAND_DEFAULT_SAR_TO_PKR = 75
export const BRAND_IBAN_VERIFIED_DEFAULT = false

/**
 * Locked volatile-pillar pricing status label (`CONST-DOM-03`, `OD-09b`).
 * Exported from TypeScript so JSX templates never hardcode raw em-dash literals (`sloplint` Gate `19`).
 */
export const LIVE_RATE_CONFIRMATION_LABEL =
  "Live Rate — Confirmed upon submission" as const

/**
 * Single Haramain luxury theme palette tokens (matched to `public/brand/haramain-banner-bg.webp` & `public/logo-mark.png`).
 * Dark mode / theme switching is strictly disallowed across the platform.
 */
export const BRAND_COLORS = {
  petrolDeep: "#0A2433",
  petrolAccent: "#11374B",
  warmCanvas: "#FAF9F6",
  alabasterSurface: "#F3F5F6",
  champagneGold: "#D4B06A",
  accessibleGoldText: "#8A6420",
} as const

export const AL_RAMLAH_BRAND = {
  name: BRAND_NAME,
  legalEntityName: BRAND_LEGAL_NAME,
  arabicName: BRAND_ARABIC_NAME,
  tagline: BRAND_TAGLINE,
  officeAddress: BRAND_OFFICE_ADDRESS,
  city: BRAND_CITY,
  country: BRAND_COUNTRY,
  timezone: BRAND_TIMEZONE,
  primaryWhatsapp: BRAND_PRIMARY_WHATSAPP,
  primaryWhatsappE164: BRAND_PRIMARY_WHATSAPP_E164,
  primaryWhatsappDigits: BRAND_PRIMARY_WHATSAPP_DIGITS,
  secondaryPhone: BRAND_SECONDARY_PHONE,
  secondaryPhoneE164: BRAND_SECONDARY_PHONE_E164,
  secondaryPhoneDigits: BRAND_SECONDARY_PHONE_DIGITS,
  hotlineDisplay: BRAND_HOTLINE_DISPLAY,
  supportEmail: BRAND_SUPPORT_EMAIL,
  websiteUrl: BRAND_WEBSITE_URL,
  mapsEmbedUrl: BRAND_MAPS_EMBED_URL,
  geo: BRAND_GEO,
  workingHours: BRAND_WORKING_HOURS,
  socialUrls: BRAND_SOCIAL_URLS,
  defaultSlaOverdueHours: BRAND_DEFAULT_SLA_HOURS,
  defaultSarToPkrRate: BRAND_DEFAULT_SAR_TO_PKR,
  dtsLicense: null as string | null,
  moraLicense: null as string | null,
  iataCode: null as string | null,
  ntnNumber: null as string | null,
  officialIban: null as string | null,
  ibanVerified: BRAND_IBAN_VERIFIED_DEFAULT,
  colors: BRAND_COLORS,
} as const

export const BRAND_CONFIG = AL_RAMLAH_BRAND
