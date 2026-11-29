export const PUBLIC_CACHE_TAGS = {
  companyInfo: "public:company-info",
  packages: "public:packages",
  tickets: "public:tickets",
  hotels: "public:hotels",
  flightMatrix: "public:flight-matrix",
  cms: "public:cms",
} as const

export type PublicCacheTag =
  (typeof PUBLIC_CACHE_TAGS)[keyof typeof PUBLIC_CACHE_TAGS]
