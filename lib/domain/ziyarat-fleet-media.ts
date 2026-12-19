export const ZIYARAT_MEDIA_PATHS = {
  jabalAlNour: "/ziyarat/jabal-al-nour.webp",
  jabalThawr: "/ziyarat/jabal-thawr.webp",
  mashairArafat: "/ziyarat/mashair-arafat.webp",
  jannatAlMualla: "/ziyarat/jannat-al-mualla.webp",
  masjidAlJinn: "/ziyarat/masjid-al-jinn.webp",
  masjidAisha: "/ziyarat/masjid-aisha.webp",
  taifHighlands: "/ziyarat/taif-highlands.webp",
  masjidQuba: "/ziyarat/masjid-quba.webp",
  mountUhud: "/ziyarat/mount-uhud.webp",
  masjidQiblatayn: "/ziyarat/masjid-qiblatayn.webp",
  sevenMosquesKhandaq: "/ziyarat/seven-mosques-khandaq.webp",
  jannatAlBaqi: "/ziyarat/jannat-al-baqi.webp",
  birUthman: "/ziyarat/bir-uthman.webp",
  madinahDatesMarket: "/ziyarat/madinah-dates-market.webp",
  badrBattlefield: "/ziyarat/badr-battlefield.webp",
} as const

export const FLEET_MEDIA_PATHS = {
  executiveSedan: "/fleet/executive-sedan.webp",
  luxurySuvYukon: "/fleet/luxury-suv-yukon.webp",
  executiveVanStaria: "/fleet/executive-van-staria.webp",
  familyMinibusHiace: "/fleet/family-minibus-hiace.webp",
  groupCoachCoaster: "/fleet/group-coach-coaster.webp",
  haramainTrain: "/fleet/haramain-high-speed-train.webp",
} as const

const STOCK_HOST_PATTERNS = [
  "unsplash.com",
  "pexels.com",
  "pixabay.com",
  "placehold",
] as const

export function hasVerifiedCustomMediaUrl(
  rawUrl: string | null | undefined
): string | null {
  const trimmed = rawUrl?.trim() ?? ""
  if (!trimmed) return null
  const lower = trimmed.toLowerCase()
  if (STOCK_HOST_PATTERNS.some((host) => lower.includes(host))) {
    return null
  }
  if (
    trimmed.startsWith("/") ||
    lower.startsWith("https://") ||
    lower.startsWith("http://")
  ) {
    return trimmed
  }
  return null
}

const ZIYARAT_KEYWORD_MATCHERS: ReadonlyArray<{
  tokens: ReadonlyArray<string>
  imagePath: string
}> = [
  {
    tokens: ["hira", "nour", "noor"],
    imagePath: ZIYARAT_MEDIA_PATHS.jabalAlNour,
  },
  {
    tokens: ["thawr", "soor", "thor"],
    imagePath: ZIYARAT_MEDIA_PATHS.jabalThawr,
  },
  {
    tokens: ["mina", "arafat", "muzdalifah", "mashair", "rahmah"],
    imagePath: ZIYARAT_MEDIA_PATHS.mashairArafat,
  },
  {
    tokens: ["aisha", "tan'eem", "taneem", "tan'im", "jiranah", "ji'ranah"],
    imagePath: ZIYARAT_MEDIA_PATHS.masjidAisha,
  },
  {
    tokens: ["taif", "manazil", "hada"],
    imagePath: ZIYARAT_MEDIA_PATHS.taifHighlands,
  },
  {
    tokens: ["mu'alla", "mualla", "mala"],
    imagePath: ZIYARAT_MEDIA_PATHS.jannatAlMualla,
  },
  {
    tokens: ["jinn", "shajarah"],
    imagePath: ZIYARAT_MEDIA_PATHS.masjidAlJinn,
  },
  { tokens: ["quba"], imagePath: ZIYARAT_MEDIA_PATHS.masjidQuba },
  { tokens: ["uhud", "rumat"], imagePath: ZIYARAT_MEDIA_PATHS.mountUhud },
  { tokens: ["qiblat"], imagePath: ZIYARAT_MEDIA_PATHS.masjidQiblatayn },
  {
    tokens: ["khandaq", "seven mosques", "sab'ah", "trench", "fath"],
    imagePath: ZIYARAT_MEDIA_PATHS.sevenMosquesKhandaq,
  },
  { tokens: ["baqi"], imagePath: ZIYARAT_MEDIA_PATHS.jannatAlBaqi },
  {
    tokens: ["uthman", "rumah"],
    imagePath: ZIYARAT_MEDIA_PATHS.birUthman,
  },
  {
    tokens: ["dates", "date market", "tumoor", "ajwa"],
    imagePath: ZIYARAT_MEDIA_PATHS.madinahDatesMarket,
  },
  { tokens: ["badr", "arish"], imagePath: ZIYARAT_MEDIA_PATHS.badrBattlefield },
]

export function resolvePublicZiyaratImageUrl(input: {
  name: string
  city?: string | null
  imageUrl?: string | null
}): string {
  const custom = hasVerifiedCustomMediaUrl(input.imageUrl)
  if (custom) return custom

  const lower = input.name.toLowerCase()
  for (const matcher of ZIYARAT_KEYWORD_MATCHERS) {
    if (matcher.tokens.some((token) => lower.includes(token))) {
      return matcher.imagePath
    }
  }

  return input.city === "madinah"
    ? ZIYARAT_MEDIA_PATHS.masjidQuba
    : ZIYARAT_MEDIA_PATHS.jabalAlNour
}

export function resolvePublicVehicleImageUrl(input: {
  name: string
  category?: string | null
  seatCapacity?: number | null
  imageUrl?: string | null
}): string {
  const custom = hasVerifiedCustomMediaUrl(input.imageUrl)
  if (custom) return custom

  const lowerName = input.name.toLowerCase()
  const lowerCategory = (input.category ?? "").toLowerCase()

  if (
    lowerCategory === "train" ||
    lowerName.includes("train") ||
    lowerName.includes("rail") ||
    lowerName.includes("haramain")
  ) {
    return FLEET_MEDIA_PATHS.haramainTrain
  }
  if (
    lowerName.includes("staria") ||
    lowerName.includes("starex") ||
    lowerName.includes("h1")
  ) {
    return FLEET_MEDIA_PATHS.executiveVanStaria
  }
  if (
    lowerName.includes("yukon") ||
    lowerName.includes("suburban") ||
    lowerName.includes("gmc") ||
    lowerName.includes("tahoe") ||
    lowerCategory === "suv"
  ) {
    return FLEET_MEDIA_PATHS.luxurySuvYukon
  }
  if (
    lowerName.includes("coaster") ||
    lowerName.includes("coach") ||
    lowerCategory === "bus" ||
    (typeof input.seatCapacity === "number" && input.seatCapacity >= 15)
  ) {
    return FLEET_MEDIA_PATHS.groupCoachCoaster
  }
  if (
    lowerName.includes("hiace") ||
    lowerName.includes("sprinter") ||
    lowerName.includes("minibus") ||
    lowerCategory === "van" ||
    (typeof input.seatCapacity === "number" && input.seatCapacity >= 7)
  ) {
    return FLEET_MEDIA_PATHS.familyMinibusHiace
  }

  return FLEET_MEDIA_PATHS.executiveSedan
}

export function resolveFleetBandImageUrl(
  seatedPaxOrBand: number | string
): string {
  if (typeof seatedPaxOrBand === "string") {
    const lower = seatedPaxOrBand.toLowerCase()
    if (lower.includes("train") || lower.includes("rail")) {
      return FLEET_MEDIA_PATHS.haramainTrain
    }
    if (
      lower.includes("coaster") ||
      lower.includes("coach") ||
      lower.includes("13+")
    ) {
      return FLEET_MEDIA_PATHS.groupCoachCoaster
    }
    if (
      lower.includes("hiace") ||
      lower.includes("minibus") ||
      lower.includes("7–12") ||
      lower.includes("7-12")
    ) {
      return FLEET_MEDIA_PATHS.familyMinibusHiace
    }
    if (lower.includes("staria")) {
      return FLEET_MEDIA_PATHS.executiveVanStaria
    }
    if (
      lower.includes("suv") ||
      lower.includes("gmc") ||
      lower.includes("yukon") ||
      lower.includes("4–6") ||
      lower.includes("4-6")
    ) {
      return FLEET_MEDIA_PATHS.luxurySuvYukon
    }
    return FLEET_MEDIA_PATHS.executiveSedan
  }

  if (seatedPaxOrBand <= 3) return FLEET_MEDIA_PATHS.executiveSedan
  if (seatedPaxOrBand <= 6) return FLEET_MEDIA_PATHS.luxurySuvYukon
  if (seatedPaxOrBand <= 9) return FLEET_MEDIA_PATHS.executiveVanStaria
  if (seatedPaxOrBand <= 14) return FLEET_MEDIA_PATHS.familyMinibusHiace
  return FLEET_MEDIA_PATHS.groupCoachCoaster
}
