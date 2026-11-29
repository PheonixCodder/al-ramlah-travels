"use client"

import * as React from "react"
import { useMemo, useState } from "react"
import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { AnimatePresence, motion } from "motion/react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { z } from "zod"
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Globe,
  Info,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Tent,
  UserCheck,
} from "lucide-react"
import { submitHajjInquiryApplication } from "@/app/actions/applications"
import { HARAMAIN_EASE, MotionPillIndicator } from "@/components/motion"
import { useSafeQueryClient } from "@/components/providers/query-provider"
import { ArabicText } from "@/components/public/arabic-text"
import {
  formatPkr,
  normalizePublicPhone,
  toWaMeUrl,
} from "@/components/public/public-utils"
import {
  HAJJ_2027_REGULATORY_DISCLAIMER,
  HAJJ_READINESS_DOCUMENTS,
} from "@/components/seo/guides-hajj-data"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { DEFAULT_COMPANY_INFO, toTelHref } from "@/lib/company-info"
import { readStoredAttribution } from "@/lib/seo/utm"
import { cn } from "@/lib/utils"

export interface PublicHajjPackageItem {
  id: string
  slug: string
  title: string
  seasonYear: number
  maktabTier: string
  durationDays: number
  makkahHotelName: string
  makkahDistanceLabel: string
  madinahHotelName: string
  madinahDistanceLabel: string
  aziziyahStayNotes?: string | null
  indicativeSharingPkr: number
  indicativeQuadPkr?: number | null
  indicativeTriplePkr?: number | null
  indicativeDoublePkr?: number | null
  isIndicative: boolean
  regulatoryDisclaimer: string
  highlights?: string[]
  isFeatured?: boolean
}

export interface HajjInquirySectionProps {
  hajjPackages?: PublicHajjPackageItem[]
  packages?: PublicHajjPackageItem[]
  departureCities?: { cityName: string; airportCode: string }[]
  agencyWhatsapp?: string
  secondaryPhone?: string
}

export interface HajjHotelStay {
  city: "Madinah" | "Makkah" | "Azizia"
  name: string
  meal: string
}

export type HajjMaktabCode = "A+" | "A" | "B" | "C"

export interface HajjPackageDefinition {
  id: string
  slug: string
  maktab: HajjMaktabCode
  code: string
  title: string
  tierName: "Royal VIP" | "Executive" | "Premium" | "Silver"
  duration: string
  daysCount: number
  camps: string
  hotels: HajjHotelStay[]
  pricing: {
    quad: number
    triple: number
    double: number
  }
  popular?: boolean
  regulatoryDisclaimer?: string
}

export const HAJJ_2027_PACKAGES: HajjPackageDefinition[] = [
  {
    id: "hajj-a-01",
    slug: "hajj-2027-maktab-a-executive-10d",
    maktab: "A",
    code: "01",
    title: "Executive · Short Days (10 Days)",
    tierName: "Executive",
    duration: "10 Days",
    daysCount: 10,
    camps: "Mina & Arafat camps · Maktab A category",
    hotels: [
      {
        city: "Madinah",
        name: "Peninsula Worth Hotel Madinah / Similar (Markazia Courtyard)",
        meal: "Half Board Buffet: Breakfast + Dinner",
      },
      {
        city: "Azizia",
        name: "Executive Building, Azizia (Near Jamarat Access)",
        meal: "Full Board Buffet: Breakfast + Lunch + Dinner",
      },
    ],
    pricing: {
      quad: 2495000,
      triple: 2646000,
      double: 2760000,
    },
  },
  {
    id: "hajj-a-02",
    slug: "hajj-2027-maktab-a-executive-14d",
    maktab: "A",
    code: "02",
    title: "Executive · Short Days (14 Days)",
    tierName: "Executive",
    duration: "14 Days",
    daysCount: 14,
    camps: "Mina & Arafat camps · Maktab A category",
    hotels: [
      {
        city: "Madinah",
        name: "Peninsula Worth Hotel Madinah / Similar (Markazia Courtyard)",
        meal: "Half Board Buffet: Breakfast + Dinner",
      },
      {
        city: "Azizia",
        name: "Executive Building, Azizia (Near Jamarat Access)",
        meal: "Full Board Buffet: Breakfast + Lunch + Dinner",
      },
    ],
    pricing: {
      quad: 2600000,
      triple: 2775000,
      double: 2850000,
    },
  },
  {
    id: "hajj-a-03",
    slug: "hajj-2027-maktab-a-executive-19d",
    maktab: "A",
    code: "03",
    title: "Executive · Semi-Short Days (18/19 Days)",
    tierName: "Executive",
    duration: "18/19 Days",
    daysCount: 19,
    camps: "Mina & Arafat camps · Maktab A category",
    popular: true,
    hotels: [
      {
        city: "Madinah",
        name: "Elaf Taiba / Similar (Front Row Haram Courtyard)",
        meal: "Half Board Buffet: Breakfast + Dinner",
      },
      {
        city: "Makkah",
        name: "Swissotel Al Maqam / Similar (0m Clock Tower Courtyard)",
        meal: "Half Board Buffet: Breakfast + Dinner",
      },
      {
        city: "Azizia",
        name: "Executive Building, Azizia (Near Jamarat Access)",
        meal: "Full Board Buffet: Breakfast + Lunch + Dinner",
      },
    ],
    pricing: {
      quad: 2725000,
      triple: 2895000,
      double: 2990000,
    },
  },
  {
    id: "hajj-b-01",
    slug: "hajj-2027-maktab-b-premium-15d",
    maktab: "B",
    code: "01",
    title: "Premium · 14/15 Days",
    tierName: "Premium",
    duration: "14/15 Days",
    daysCount: 15,
    camps: "Mina & Arafat camps · Maktab B category",
    hotels: [
      {
        city: "Madinah",
        name: "Elaf Taiba (Markazia Courtyard)",
        meal: "Half Board: Breakfast + Dinner · Gender-based sharing",
      },
      {
        city: "Azizia",
        name: "Azizia Building (Nearest to Jamarat)",
        meal: "Full Board Buffet: Breakfast + Lunch + Dinner",
      },
    ],
    pricing: {
      quad: 2175000,
      triple: 2325000,
      double: 2475000,
    },
  },
  {
    id: "hajj-b-02",
    slug: "hajj-2027-maktab-b-executive-15d",
    maktab: "B",
    code: "02",
    title: "Executive · 14/15 Days",
    tierName: "Executive",
    duration: "14/15 Days",
    daysCount: 15,
    camps: "Mina & Arafat camps · Maktab B category",
    hotels: [
      {
        city: "Madinah",
        name: "Verta Al Madina / Similar (Central Markazia)",
        meal: "Full Board Buffet: Breakfast + Lunch + Dinner",
      },
      {
        city: "Azizia",
        name: "Azizia Building (Nearest to Jamarat)",
        meal: "Full Board Buffet: Breakfast + Lunch + Dinner",
      },
    ],
    pricing: {
      quad: 1995000,
      triple: 2145000,
      double: 2295000,
    },
  },
  {
    id: "hajj-b-03",
    slug: "hajj-2027-maktab-b-premium-22d",
    maktab: "B",
    code: "03",
    title: "Premium · 20/22 Days",
    tierName: "Premium",
    duration: "20/22 Days",
    daysCount: 22,
    camps: "Mina & Arafat camps · Maktab B category",
    popular: true,
    hotels: [
      {
        city: "Madinah",
        name: "Elaf Taiba (Front Row Courtyard)",
        meal: "Half Board: Breakfast + Dinner · Gender-based sharing",
      },
      {
        city: "Makkah",
        name: "Makkah Clock Royal Tower (0m Haram Courtyard)",
        meal: "Half Board: Breakfast + Dinner · Gender-based sharing",
      },
      {
        city: "Azizia",
        name: "Azizia Building (Nearest to Jamarat)",
        meal: "Full Board Buffet: Breakfast + Lunch + Dinner",
      },
    ],
    pricing: {
      quad: 2385000,
      triple: 2535000,
      double: 2685000,
    },
  },
  {
    id: "hajj-b-04",
    slug: "hajj-2027-maktab-b-executive-22d",
    maktab: "B",
    code: "04",
    title: "Executive · 20/22 Days",
    tierName: "Executive",
    duration: "20/22 Days",
    daysCount: 22,
    camps: "Mina & Arafat camps · Maktab B category",
    hotels: [
      {
        city: "Madinah",
        name: "Verta Al Madina / Similar (Central Markazia)",
        meal: "Full Board Buffet: Breakfast + Lunch + Dinner",
      },
      {
        city: "Makkah",
        name: "Hilton Convention / Marriott Jabal Omar (300m Courtyard)",
        meal: "Half Board Buffet: Breakfast + Dinner",
      },
      {
        city: "Azizia",
        name: "Azizia Building (Nearest to Jamarat)",
        meal: "Full Board Buffet: Breakfast + Lunch + Dinner",
      },
    ],
    pricing: {
      quad: 2095000,
      triple: 2245000,
      double: 2395000,
    },
  },
  {
    id: "hajj-c-01",
    slug: "hajj-2027-maktab-c-silver-15d",
    maktab: "C",
    code: "01",
    title: "Silver · 14/15 Days",
    tierName: "Silver",
    duration: "14/15 Days",
    daysCount: 15,
    camps: "Mina & Arafat camps · Maktab C category",
    hotels: [
      {
        city: "Madinah",
        name: "Dewan Al Madina / Similar (Markazia Walkable)",
        meal: "Full Board Buffet: Breakfast + Lunch + Dinner",
      },
      {
        city: "Azizia",
        name: "Azizia Building (Nearest to Jamarat)",
        meal: "Full Board Buffet: Breakfast + Lunch + Dinner",
      },
    ],
    pricing: {
      quad: 1700000,
      triple: 1850000,
      double: 2000000,
    },
  },
  {
    id: "hajj-c-02",
    slug: "hajj-2027-maktab-c-silver-22d",
    maktab: "C",
    code: "02",
    title: "Silver · 20/22 Days",
    tierName: "Silver",
    duration: "20/22 Days",
    daysCount: 22,
    camps: "Mina & Arafat camps · Maktab C category",
    hotels: [
      {
        city: "Madinah",
        name: "Dewan Al Madina / Similar (Markazia Walkable)",
        meal: "Full Board Buffet: Breakfast + Lunch + Dinner",
      },
      {
        city: "Makkah",
        name: "Arfat Golden Rushd / Similar (650m Walkable)",
        meal: "Full Board Buffet: Breakfast + Lunch + Dinner",
      },
      {
        city: "Azizia",
        name: "Azizia Building (Nearest to Jamarat)",
        meal: "Full Board Buffet: Breakfast + Lunch + Dinner",
      },
    ],
    pricing: {
      quad: 1750000,
      triple: 1900000,
      double: 2050000,
    },
  },
  {
    id: "hajj-c-03",
    slug: "hajj-2027-maktab-c-executive-22d",
    maktab: "C",
    code: "03",
    title: "Executive · 20/22 Days",
    tierName: "Executive",
    duration: "20/22 Days",
    daysCount: 22,
    camps: "Mina & Arafat camps · Maktab C category",
    hotels: [
      {
        city: "Madinah",
        name: "Verta Al Madina / Similar (Central Markazia)",
        meal: "Full Board Buffet: Breakfast + Lunch + Dinner",
      },
      {
        city: "Makkah",
        name: "Hilton Convention / Marriott Jabal Omar (300m Courtyard)",
        meal: "Half Board Buffet: Breakfast + Dinner",
      },
      {
        city: "Azizia",
        name: "Azizia Building (Nearest to Jamarat)",
        meal: "Full Board Buffet: Breakfast + Lunch + Dinner",
      },
    ],
    pricing: {
      quad: 1950000,
      triple: 2095000,
      double: 2250000,
    },
  },
]

const DIASPORA_COUNTRIES = [
  "Pakistan",
  "United Kingdom",
  "United States",
  "Canada",
  "United Arab Emirates",
  "Saudi Arabia",
  "Qatar",
  "Kuwait",
  "Bahrain",
  "Oman",
  "European Union",
  "Australia",
  "Other",
] as const

const COUNTRY_SELECT_ITEMS = DIASPORA_COUNTRIES.map((country) => ({
  value: country,
  label: country,
}))

const BLOOD_GROUP_SELECT_ITEMS = [
  { value: "__none__", label: "Select Blood Group" },
  { value: "A+", label: "A+" },
  { value: "A-", label: "A-" },
  { value: "B+", label: "B+" },
  { value: "B-", label: "B-" },
  { value: "AB+", label: "AB+" },
  { value: "AB-", label: "AB-" },
  { value: "O+", label: "O+" },
  { value: "O-", label: "O-" },
] as const

const SUGGESTED_CITIES_BY_COUNTRY: Record<string, string[]> = {
  Pakistan: [
    "Lahore",
    "Islamabad",
    "Karachi",
    "Faisalabad",
    "Multan",
    "Peshawar",
    "Sialkot",
  ],
  "United Kingdom": [
    "London",
    "Birmingham",
    "Manchester",
    "Bradford",
    "Glasgow",
  ],
  "United States": [
    "Houston",
    "New York",
    "Chicago",
    "Dallas",
    "Washington DC",
  ],
  Canada: ["Toronto", "Mississauga", "Calgary", "Vancouver", "Montreal"],
  "United Arab Emirates": ["Dubai", "Abu Dhabi", "Sharjah"],
  "Saudi Arabia": ["Riyadh", "Jeddah", "Dammam"],
}

const CORE_INCLUSIONS = [
  "Private air-conditioned coach transfers across Manasik days",
  "Return airfare from Pakistani or international gateways",
  "Verified stays in Madinah, Makkah, and Azizia",
  "Mina and Arafat camps in your chosen Maktab category",
  "Buffet catering as structured for the selected tier",
  "Resident scholar guidance and group leadership",
  "24/7 Jeddah and Madinah airport meet and ground assistance",
] as const

type GuideTabKey = "inclusions" | "documents" | "process"

const READINESS_TABS: ReadonlyArray<{
  key: GuideTabKey
  label: string
}> = [
  { key: "inclusions", label: "Inclusions" },
  { key: "documents", label: "6 Documents" },
  { key: "process", label: "3-Step Process" },
]

export function coerceMaktabCode(raw: string): HajjMaktabCode {
  const cleaned = (raw || "")
    .trim()
    .toUpperCase()
    .replace(/\bMAKTAB\b/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  if (/(?:^|[\s(])A\+/.test(cleaned)) return "A+"
  if (/\bB\b/.test(cleaned)) return "B"
  if (/\bC\b/.test(cleaned)) return "C"
  return "A"
}

function mapDbHajjPackagesToDefinitions(
  rows: PublicHajjPackageItem[]
): HajjPackageDefinition[] {
  return rows.map((row, idx) => {
    const maktab = coerceMaktabCode(row.maktabTier)
    const quad = row.indicativeQuadPkr ?? row.indicativeSharingPkr
    const triple = row.indicativeTriplePkr ?? Math.round(quad * 1.07)
    const double = row.indicativeDoublePkr ?? Math.round(quad * 1.14)

    const hotels: HajjHotelStay[] = [
      {
        city: "Madinah",
        name: `${row.madinahHotelName} (${row.madinahDistanceLabel})`,
        meal: "Half / Full Board Buffet as per package itinerary",
      },
      {
        city: "Makkah",
        name: `${row.makkahHotelName} (${row.makkahDistanceLabel})`,
        meal: "Half / Full Board Buffet as per package itinerary",
      },
    ]

    if (row.aziziyahStayNotes) {
      hotels.push({
        city: "Azizia",
        name: row.aziziyahStayNotes,
        meal: "Full Board Buffet during Manasik days",
      })
    }

    return {
      id: row.id,
      slug: row.slug,
      maktab,
      code: String(idx + 1).padStart(2, "0"),
      title: row.title,
      tierName:
        maktab === "A+"
          ? "Royal VIP"
          : maktab === "A"
            ? "Executive"
            : maktab === "B"
              ? "Premium"
              : "Silver",
      duration: `${row.durationDays} Days`,
      daysCount: row.durationDays,
      camps: `Mina & Arafat camps · Maktab ${maktab} category`,
      hotels,
      pricing: { quad, triple, double },
      popular: row.isFeatured,
      regulatoryDisclaimer: row.regulatoryDisclaimer,
    }
  })
}

function createHajjSubmissionKey(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `hajj_${crypto.randomUUID().replace(/-/g, "")}`
  }
  return `hajj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}

const hajjFormSchema = z
  .object({
    roomType: z.enum(["quad", "triple", "double"]),
    customerName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(120, "Full name must not exceed 120 characters."),
    customerCountry: z.string().trim().min(2, "Country is required."),
    customerCity: z
      .string()
      .trim()
      .min(2, "City of residence is required.")
      .max(100, "City name is too long."),
    customerPhone: z
      .string()
      .trim()
      .refine((v) => normalizePublicPhone(v) !== null, {
        message: "Enter a valid Pakistani or international phone number.",
      }),
    customerWhatsapp: z
      .string()
      .trim()
      .refine((v) => !v || normalizePublicPhone(v) !== null, {
        message: "Enter a valid WhatsApp number.",
      }),
    customerEmail: z
      .string()
      .trim()
      .refine(
        (v) => v.length === 0 || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
        "Enter a valid email address or leave blank."
      ),
    bloodGroup: z.string(),
    adults: z.number().int().min(1).max(30),
    children: z.number().int().min(0).max(20),
    infants: z.number().int().min(0).max(10),
    includeQurbani: z.boolean(),
    includeTrainTicket: z.boolean(),
    notes: z
      .string()
      .max(1000, "Special notes must be 1,000 characters or fewer."),
    honeypot: z.string(),
  })
  .refine((v) => v.infants <= v.adults, {
    message: "Number of infants cannot exceed accompanying adults.",
    path: ["infants"],
  })

type HajjFormValues = z.infer<typeof hajjFormSchema>

export function HajjInquirySection({
  hajjPackages,
  packages,
  departureCities,
  agencyWhatsapp = DEFAULT_COMPANY_INFO.primaryWhatsapp,
  secondaryPhone = DEFAULT_COMPANY_INFO.secondaryPhone,
}: HajjInquirySectionProps = {}) {
  const queryClient = useSafeQueryClient()
  const explicitDbPackages = packages !== undefined ? packages : hajjPackages

  // SEO-025 & S15-005: Treat explicit `[]` as closed (no synthetic resurrection); fallback only when `undefined`
  const catalogPackages = useMemo(() => {
    if (explicitDbPackages === undefined) {
      return HAJJ_2027_PACKAGES
    }
    if (explicitDbPackages.length > 0) {
      return mapDbHajjPackagesToDefinitions(explicitDbPackages)
    }
    return []
  }, [explicitDbPackages])

  const [selectedMaktab, setSelectedMaktab] = useState<"all" | HajjMaktabCode>(
    "all"
  )
  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    () =>
      catalogPackages.find((p) => p.popular)?.id ?? catalogPackages[0]?.id ?? ""
  )
  const [activeGuideTab, setActiveGuideTab] =
    useState<GuideTabKey>("inclusions")
  const [submissionKey, setSubmissionKey] = useState(() =>
    createHajjSubmissionKey()
  )
  const [serverError, setServerError] = useState<string | null>(null)
  const [confirmedResult, setConfirmedResult] = useState<{
    referenceNumber: string
    whatsappUrl?: string
    selectedPkgTitle?: string
  } | null>(null)

  const form = useForm<HajjFormValues>({
    resolver: zodResolver(hajjFormSchema),
    defaultValues: {
      roomType: "quad",
      customerName: "",
      customerPhone: "",
      customerWhatsapp: "",
      customerCountry: "Pakistan",
      customerCity: departureCities?.[0]?.cityName ?? "Lahore",
      customerEmail: "",
      bloodGroup: "__none__",
      adults: 2,
      children: 0,
      infants: 0,
      includeQurbani: true,
      includeTrainTicket: false,
      notes: "",
      honeypot: "",
    },
  })

  const selectedRoomType = useWatch({
    control: form.control,
    name: "roomType",
  })
  const customerCountry = useWatch({
    control: form.control,
    name: "customerCountry",
  })
  const adults = useWatch({ control: form.control, name: "adults" })
  const children = useWatch({ control: form.control, name: "children" })
  const infants = useWatch({ control: form.control, name: "infants" })

  const activePackage: HajjPackageDefinition | null =
    catalogPackages.find((p) => p.id === selectedPackageId) ??
    catalogPackages[0] ??
    null

  const filteredPackages =
    selectedMaktab === "all"
      ? catalogPackages
      : catalogPackages.filter((p) => p.maktab === selectedMaktab)

  const countAPlus = catalogPackages.filter((p) => p.maktab === "A+").length
  const countA = catalogPackages.filter((p) => p.maktab === "A").length
  const countB = catalogPackages.filter((p) => p.maktab === "B").length
  const countC = catalogPackages.filter((p) => p.maktab === "C").length

  const maktabTabs = useMemo(() => {
    const list: Array<{ key: "all" | HajjMaktabCode; label: string }> = [
      { key: "all", label: `All Packages (${catalogPackages.length})` },
    ]
    if (countAPlus > 0) {
      list.push({ key: "A+", label: `Maktab A+ (${countAPlus})` })
    }
    if (countA > 0) {
      list.push({ key: "A", label: `Maktab A (${countA})` })
    }
    if (countB > 0) {
      list.push({ key: "B", label: `Maktab B (${countB})` })
    }
    if (countC > 0) {
      list.push({ key: "C", label: `Maktab C (${countC})` })
    }
    return list
  }, [catalogPackages.length, countAPlus, countA, countB, countC])

  const citySuggestions = useMemo(() => {
    const base = SUGGESTED_CITIES_BY_COUNTRY[customerCountry] ?? []
    if (customerCountry === "Pakistan" && departureCities?.length) {
      const merged = new Set<string>([
        ...departureCities.map((c) => c.cityName),
        ...base,
      ])
      return Array.from(merged)
    }
    return base
  }, [customerCountry, departureCities])

  function handleSelectPackage(
    pkg: HajjPackageDefinition,
    room: "quad" | "triple" | "double" = "quad"
  ) {
    setSelectedPackageId(pkg.id)
    form.setValue("roomType", room)
    setSubmissionKey(createHajjSubmissionKey())
    if (selectedMaktab !== "all" && selectedMaktab !== pkg.maktab) {
      setSelectedMaktab(pkg.maktab)
    }

    const target = document.getElementById("hajj-reservation-card")
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  function updateAdults(delta: number) {
    const nextAdults = Math.max(1, Math.min(30, adults + delta))
    form.setValue("adults", nextAdults, { shouldValidate: true })
    if (infants > nextAdults) {
      form.setValue("infants", nextAdults, { shouldValidate: true })
    }
    setSubmissionKey(createHajjSubmissionKey())
  }

  function updateChildren(delta: number) {
    const next = Math.max(0, Math.min(20, children + delta))
    form.setValue("children", next, { shouldValidate: true })
    setSubmissionKey(createHajjSubmissionKey())
  }

  function updateInfants(delta: number) {
    const next = Math.max(0, Math.min(10, adults, infants + delta))
    form.setValue("infants", next, { shouldValidate: true })
    setSubmissionKey(createHajjSubmissionKey())
  }

  const hajjMutation = useMutation(
    {
      mutationFn: async (values: HajjFormValues) => {
        const roomLabel =
          values.roomType === "quad"
            ? "Quad Bed"
            : values.roomType === "triple"
              ? "Triple Bed"
              : "Double Bed"

        const chosenPrice = activePackage
          ? activePackage.pricing[values.roomType]
          : undefined
        const consultationType = activePackage
          ? `Maktab ${activePackage.maktab} (${activePackage.title}, ${roomLabel})`
          : `Hajj 2027 General Priority Consultation (${roomLabel})`

        return {
          roomLabel,
          res: await submitHajjInquiryApplication({
            clientSubmissionId: submissionKey,
            honeypot: values.honeypot,
            attribution: readStoredAttribution(),
            hajjConsultationType: consultationType,
            hajjPackageSlug: activePackage?.slug,
            maktabTier: activePackage?.maktab,
            roomType: values.roomType,
            indicativePricePkr: chosenPrice,
            durationLabel: activePackage?.duration,
            includeQurbani: values.includeQurbani,
            includeTrainTicket: values.includeTrainTicket,
            bloodGroup:
              values.bloodGroup && values.bloodGroup !== "__none__"
                ? values.bloodGroup
                : undefined,
            passengers: {
              adults: values.adults,
              children: values.children,
              infants: values.infants,
            },
            contact: {
              customerName: values.customerName.trim(),
              customerPhone: values.customerPhone.trim(),
              customerWhatsapp: (
                values.customerWhatsapp || values.customerPhone
              ).trim(),
              customerCountry: values.customerCountry,
              customerCity: values.customerCity.trim(),
              customerEmail: values.customerEmail.trim() || undefined,
            },
            notes: values.notes.trim() || undefined,
          }),
        }
      },
      onSuccess: ({ res, roomLabel }) => {
        if (res.success && res.referenceNumber) {
          setServerError(null)
          setConfirmedResult({
            referenceNumber: res.referenceNumber,
            whatsappUrl: res.whatsappUrl,
            selectedPkgTitle: activePackage
              ? `${activePackage.title} (${roomLabel})`
              : `Hajj 2027 Priority Consultation (${roomLabel})`,
          })
          toast.add({
            title: "Hajj 2027 Pre-Registration Dispatched",
            description: `Reference ${res.referenceNumber} assigned to Senior Hajj Director.`,
            type: "success",
          })
        } else {
          const msg =
            res.error || "Failed to submit Hajj pre-registration inquiry."
          setServerError(msg)
          if (res.fieldErrors) {
            const map: Record<string, keyof HajjFormValues> = {
              "contact.customerName": "customerName",
              "contact.customerCity": "customerCity",
              "contact.customerPhone": "customerPhone",
              "contact.customerWhatsapp": "customerWhatsapp",
              "contact.customerEmail": "customerEmail",
              notes: "notes",
            }
            for (const [k, v] of Object.entries(res.fieldErrors)) {
              const target = map[k]
              if (target) form.setError(target, { message: v })
            }
          }
          toast.add({
            title: "Pre-Registration Error",
            description: msg,
            type: "error",
          })
        }
      },
      onError: (err) => {
        const msg =
          err instanceof Error ? err.message : "Failed to submit inquiry."
        setServerError(msg)
        toast.add({
          title: "Submission Error",
          description: msg,
          type: "error",
        })
      },
    },
    queryClient
  )

  const onSubmit = form.handleSubmit((values) => {
    if (hajjMutation.isPending) return
    setServerError(null)
    hajjMutation.mutate(values)
  })

  function handleTrackStatus() {
    const refCode = confirmedResult?.referenceNumber ?? ""
    const element = document.getElementById("track-status")
    if (element) {
      if (refCode && typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("alramlah:prefill-tracker", {
            detail: { referenceNumber: refCode },
          })
        )
      }
      element.scrollIntoView({ behavior: "smooth" })
      return
    }
    const targetUrl = refCode
      ? `/?trackRef=${encodeURIComponent(refCode)}#track-status`
      : "/#track-status"
    if (typeof window !== "undefined") {
      window.location.assign(targetUrl)
    }
  }

  return (
    <section
      id="hajj-inquiry"
      className="relative scroll-mt-16 overflow-hidden bg-sidebar py-14 text-white sm:py-16"
    >
      <div
        aria-hidden="true"
        className="bg-haramain-dark-pattern pointer-events-none absolute inset-0 opacity-60"
      />

      <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-7 px-4 sm:px-6 lg:px-8">
        {/* ======================================================== */}
        {/* HEADER, ARABIC INVOCATION & REGULATORY NOTICE (`OD-09e`) */}
        {/* ======================================================== */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex max-w-2xl flex-col gap-2">
              <h2 className="text-3xl font-bold tracking-[-0.025em] text-white sm:text-4xl">
                Indicative Hajj 2027 Package Guide
              </h2>
              <p className="text-sm leading-relaxed text-sidebar-foreground/85">
                <strong className="font-semibold text-gold">
                  Where Purpose Meets Excellence
                </strong>
                : Open to Pakistani residents and overseas diaspora families
                worldwide. Indicative per-person PKR estimates with hotels
                listed in order across Madinah, Makkah, and Azizia.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-gold/40 bg-sidebar-accent px-4 py-1.5">
                <ArabicText className="text-base font-bold text-gold sm:text-lg">
                  حَجٌّ مَبْرُورٌ وَسَعْيٌ مَشْكُورٌ
                </ArabicText>
              </div>
              <Link
                href="/hajj-2027"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-gold/50 bg-primary px-4 py-1.5 text-xs font-semibold text-gold transition-colors hover:bg-gold hover:text-gold-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none"
              >
                <span>View Full Hajj 2027 Maktab Guide</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Mandatory Regulatory Disclaimer (`OD-09e`) */}
          <div className="flex items-start gap-2.5 rounded-xl border border-gold/35 bg-sidebar-accent px-4 py-2.5 text-xs text-sidebar-foreground/90">
            <Info
              className="mt-0.5 size-4 shrink-0 text-gold"
              aria-hidden="true"
            />
            <p className="leading-relaxed">{HAJJ_2027_REGULATORY_DISCLAIMER}</p>
          </div>

          {/* Maktab Filter Pills with MotionPillIndicator */}
          {catalogPackages.length > 0 && (
            <div
              role="group"
              aria-label="Filter Hajj 2027 packages by Maktab tier"
              className="flex flex-wrap items-center gap-2"
            >
              {maktabTabs.map((tab) => {
                const isActive = selectedMaktab === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setSelectedMaktab(tab.key)}
                    aria-pressed={isActive}
                    className="relative inline-flex min-h-8 items-center justify-center rounded-full border border-white/15 bg-sidebar-accent px-3.5 py-1.5 text-xs font-semibold transition-colors hover:border-gold/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none"
                  >
                    {isActive && (
                      <MotionPillIndicator
                        layoutId="home-hajj-maktab-pill"
                        className="absolute inset-0 rounded-full bg-gold"
                      />
                    )}
                    <span
                      className={cn(
                        "relative z-10",
                        isActive
                          ? "font-bold text-gold-foreground"
                          : "text-white/90"
                      )}
                    >
                      {tab.label}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* ======================================================== */}
        {/* BALANCED 4-COLUMN MAKTAB SHOWCASE (`AC-7`)               */}
        {/* ======================================================== */}
        {catalogPackages.length === 0 ? (
          <div className="mx-auto w-full max-w-3xl rounded-2xl border border-gold/40 bg-sidebar-accent p-6 text-center">
            <h3 className="text-xl font-bold tracking-[-0.02em] text-white">
              Hajj 2027 Tier Allotments Currently Updating
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-sidebar-foreground/85 sm:text-sm">
              Individual Hajj 2027 Maktab tier cards are currently paused
              pending official Government of Pakistan Ministry of Religious
              Affairs (MoRA) and Saudi Nusuk tariff notifications. You may
              register priority consultation interest below to receive immediate
              notification when official quotas open.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {filteredPackages.map((pkg) => {
              const isSelected = selectedPackageId === pkg.id

              return (
                <div
                  key={pkg.id}
                  className={cn(
                    "flex flex-col justify-between rounded-2xl border p-4 transition-colors motion-reduce:transition-none",
                    isSelected
                      ? "border-gold bg-primary ring-1 ring-gold"
                      : "border-white/15 bg-sidebar-accent hover:border-gold/50"
                  )}
                >
                  <div className="flex flex-col gap-3">
                    {/* Tier + Duration Header */}
                    <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs font-semibold text-white">
                          Maktab {pkg.maktab}
                        </span>
                        {pkg.popular && (
                          <span className="rounded-md bg-gold px-2 py-0.5 text-[11px] font-bold text-gold-foreground">
                            Featured
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-gold">
                        <Clock className="size-3 shrink-0" aria-hidden="true" />
                        <span>
                          <span className="font-mono tabular-nums">
                            {pkg.daysCount}
                          </span>{" "}
                          Days
                        </span>
                      </span>
                    </div>

                    {/* Title & Camp Category */}
                    <div>
                      <h3 className="line-clamp-2 text-base leading-snug font-bold text-white">
                        {pkg.title}
                      </h3>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-gold/90">
                        <Tent
                          className="size-3.5 shrink-0 text-gold"
                          aria-hidden="true"
                        />
                        <span>Mina &amp; Arafat Maktab {pkg.maktab}</span>
                      </p>
                    </div>

                    {/* Compact Hotel Summary Lines */}
                    <div className="flex flex-col gap-1.5 border-t border-white/10 pt-2.5 text-xs">
                      {pkg.hotels.map((hotel, hIdx) => (
                        <div
                          key={hIdx}
                          className="flex min-w-0 items-baseline gap-1.5"
                        >
                          <span className="shrink-0 font-semibold text-gold">
                            {hotel.city}:
                          </span>
                          <span
                            className="truncate text-white/85"
                            title={hotel.name}
                          >
                            {hotel.name}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* 3-Column Indicative PKR Strip */}
                    <div className="flex flex-col gap-1.5 border-t border-white/10 pt-2.5">
                      <span className="text-[11px] font-medium text-white/75">
                        Indicative per person (PKR)
                      </span>
                      <div className="grid grid-cols-3 gap-1.5 text-center">
                        {(["quad", "triple", "double"] as const).map(
                          (tierKey) => {
                            const rateVal = pkg.pricing[tierKey]
                            const shortLabel =
                              tierKey === "quad"
                                ? "Quad"
                                : tierKey === "triple"
                                  ? "Triple"
                                  : "Double"
                            const activeCell =
                              isSelected && selectedRoomType === tierKey
                            return (
                              <button
                                key={tierKey}
                                type="button"
                                onClick={() =>
                                  handleSelectPackage(pkg, tierKey)
                                }
                                title={formatPkr(rateVal)}
                                className={cn(
                                  "cursor-pointer rounded-xl border px-1.5 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none",
                                  activeCell
                                    ? "border-gold bg-gold/15 text-gold"
                                    : "border-white/15 bg-sidebar/80 text-white hover:border-gold/40"
                                )}
                              >
                                <span className="block text-[11px] font-medium text-white/80">
                                  {shortLabel}
                                </span>
                                <span className="mt-0.5 block font-mono text-xs font-bold text-white tabular-nums">
                                  {`${(rateVal / 1000000).toFixed(2)}M`}
                                </span>
                              </button>
                            )
                          }
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Select Tier Button */}
                  <div className="mt-3 border-t border-white/10 pt-3">
                    <Button
                      type="button"
                      onClick={() => handleSelectPackage(pkg, selectedRoomType)}
                      className={cn(
                        "min-h-9 w-full justify-center text-xs font-bold focus-visible:border-gold focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold",
                        isSelected
                          ? "bg-gold text-gold-foreground hover:bg-gold/90"
                          : "border border-gold/50 bg-sidebar text-gold hover:bg-gold hover:text-gold-foreground"
                      )}
                    >
                      {isSelected ? (
                        <>
                          <Check data-icon="inline-start" aria-hidden="true" />
                          <span>Selected</span>
                        </>
                      ) : (
                        <>
                          <span>Select Tier</span>
                          <ArrowRight
                            data-icon="inline-end"
                            aria-hidden="true"
                          />
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* ======================================================== */}
        {/* 2-COLUMN SPLIT: MOTION READINESS GUIDE + COMPACT FORM    */}
        {/* ======================================================== */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Column (5 cols): Motion-Tabbed Readiness Guide */}
          <div className="flex flex-col gap-5 rounded-2xl border border-white/15 bg-sidebar-accent p-5 sm:p-6 lg:col-span-5">
            <Tabs
              value={activeGuideTab}
              onValueChange={(nextTab) => {
                if (
                  nextTab === "inclusions" ||
                  nextTab === "documents" ||
                  nextTab === "process"
                ) {
                  setActiveGuideTab(nextTab)
                }
              }}
              className="gap-5"
            >
              <TabsList
                aria-label="Hajj 2027 readiness information tabs"
                render={({ role, "aria-label": ariaLabel, ...restProps }) => (
                  <div
                    role={role ?? "tablist"}
                    aria-label={
                      ariaLabel ?? "Hajj 2027 readiness information tabs"
                    }
                    {...restProps}
                  />
                )}
                className="grid h-auto w-full grid-cols-3 gap-1 rounded-xl border border-white/10 bg-sidebar p-1"
              >
                {READINESS_TABS.map((tab) => {
                  const isActive = activeGuideTab === tab.key
                  return (
                    <TabsTrigger
                      key={tab.key}
                      value={tab.key}
                      id={`hajj-guide-tab-${tab.key}`}
                      className="relative min-h-9 rounded-lg border-0 bg-transparent px-2 py-1.5 text-xs font-semibold text-white/85 transition-colors hover:text-white focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold motion-reduce:transition-none data-active:bg-transparent data-active:font-bold data-active:text-gold-foreground data-active:shadow-none"
                    >
                      {isActive && (
                        <MotionPillIndicator
                          layoutId="home-hajj-readiness-tab"
                          className="absolute inset-0 rounded-lg bg-gold"
                        />
                      )}
                      <span className="relative z-10 block truncate">
                        {tab.label}
                      </span>
                    </TabsTrigger>
                  )
                })}
              </TabsList>

              <AnimatePresence mode="wait" initial={false}>
                {activeGuideTab === "inclusions" && (
                  <TabsContent value="inclusions">
                    <motion.div
                      key="inclusions"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: HARAMAIN_EASE }}
                      className="flex flex-col gap-4"
                    >
                      <div className="flex items-center gap-2">
                        <Sparkles
                          className="size-4 shrink-0 text-gold"
                          aria-hidden="true"
                        />
                        <h3 className="text-lg font-bold tracking-[-0.02em] text-white">
                          Target Inclusions &amp; Optional Add-Ons
                        </h3>
                      </div>

                      <ul className="flex flex-col gap-2 text-xs text-white/90">
                        {CORE_INCLUSIONS.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <Check
                              className="mt-0.5 size-3.5 shrink-0 text-gold"
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="flex flex-col gap-2 border-t border-white/10 pt-3.5">
                        <span className="text-xs font-semibold text-gold">
                          Optional Add-Ons (Estimated)
                        </span>
                        <div className="flex items-center justify-between border-b border-white/10 pb-2 text-xs">
                          <span className="text-white/85">
                            Qurbani / Adahi Sacrifice
                          </span>
                          <span className="font-mono font-bold text-gold tabular-nums">
                            {`~${formatPkr(55000)}`}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-white/85">
                            Haramain High-Speed Train Ticket
                          </span>
                          <span className="font-mono font-bold text-gold tabular-nums">
                            {`~${formatPkr(61000)}`}
                          </span>
                        </div>
                        <p className="text-[11px] text-white/65">
                          * Subject to official Saudi Ministry of Hajj &amp; SAR
                          railway 2027 tariff confirmations.
                        </p>
                      </div>
                    </motion.div>
                  </TabsContent>
                )}

                {activeGuideTab === "documents" && (
                  <TabsContent value="documents">
                    <motion.div
                      key="documents"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: HARAMAIN_EASE }}
                      className="flex flex-col gap-3.5"
                    >
                      <div className="flex items-center gap-2">
                        <FileText
                          className="size-4 shrink-0 text-gold"
                          aria-hidden="true"
                        />
                        <h3 className="text-lg font-bold tracking-[-0.02em] text-white">
                          6 Documents for Hajj 2027 Readiness
                        </h3>
                      </div>

                      <ol className="flex flex-col gap-2.5 text-xs">
                        {HAJJ_READINESS_DOCUMENTS.map((doc, idx) => (
                          <li
                            key={doc.title}
                            className="flex items-start gap-2.5 border-b border-white/10 pb-2.5 last:border-b-0 last:pb-0"
                          >
                            <span className="shrink-0 font-mono text-xs font-bold text-gold tabular-nums">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <div>
                              <span className="block font-semibold text-white">
                                {doc.title}
                              </span>
                              <p className="mt-0.5 text-[11px] leading-relaxed text-white/75">
                                {doc.detail}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </motion.div>
                  </TabsContent>
                )}

                {activeGuideTab === "process" && (
                  <TabsContent value="process">
                    <motion.div
                      key="process"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: HARAMAIN_EASE }}
                      className="flex flex-col gap-4"
                    >
                      <div className="flex items-center gap-2">
                        <UserCheck
                          className="size-4 shrink-0 text-gold"
                          aria-hidden="true"
                        />
                        <h3 className="text-lg font-bold tracking-[-0.02em] text-white">
                          3-Step Priority Quota Process
                        </h3>
                      </div>

                      <ol className="flex flex-col gap-3.5 text-xs">
                        <li className="flex items-start gap-3">
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gold font-mono text-xs font-bold text-gold-foreground tabular-nums">
                            1
                          </span>
                          <div>
                            <span className="block font-semibold text-white">
                              Select Preferred Maktab Tier
                            </span>
                            <p className="mt-0.5 leading-relaxed text-white/75">
                              Choose your target Maktab (A+, A, B, or C),
                              duration, and room occupancy.
                            </p>
                          </div>
                        </li>
                        <li className="flex items-start gap-3">
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gold font-mono text-xs font-bold text-gold-foreground tabular-nums">
                            2
                          </span>
                          <div>
                            <span className="block font-semibold text-white">
                              Priority Readiness Review
                            </span>
                            <p className="mt-0.5 leading-relaxed text-white/75">
                              Our Askari 10 Lahore desk verifies passport
                              validity and Pakistan or Diaspora routing.
                            </p>
                          </div>
                        </li>
                        <li className="flex items-start gap-3">
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gold font-mono text-xs font-bold text-gold-foreground tabular-nums">
                            3
                          </span>
                          <div>
                            <span className="block font-semibold text-white">
                              Official Quota Confirmation
                            </span>
                            <p className="mt-0.5 leading-relaxed text-white/75">
                              Upon official MoRA and Saudi Nusuk quota release,
                              pre-registered families receive priority allotment
                              notice.
                            </p>
                          </div>
                        </li>
                      </ol>
                    </motion.div>
                  </TabsContent>
                )}
              </AnimatePresence>
            </Tabs>

            {/* Always-mounted Askari 10 Desk Hotlines + /hajj-2027 Hub Link */}
            <div className="flex flex-col gap-2.5 border-t border-white/10 pt-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-white/90">
                  Askari 10 Lahore Hajj Desk
                </span>
                <span className="text-[11px] text-white/70">
                  Mon to Sat, 9:00 AM to 8:00 PM PKT
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono font-semibold text-gold tabular-nums">
                <a
                  href={toTelHref(agencyWhatsapp)}
                  className="inline-flex min-h-6 items-center gap-1.5 rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                >
                  <Phone className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{agencyWhatsapp}</span>
                </a>
                {secondaryPhone && (
                  <a
                    href={toTelHref(secondaryPhone)}
                    className="inline-flex min-h-6 items-center gap-1.5 rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                  >
                    <Phone className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{secondaryPhone}</span>
                  </a>
                )}
              </div>
              <Link
                href="/hajj-2027"
                className="inline-flex min-h-8 items-center gap-1.5 rounded-sm pt-1 text-xs font-semibold text-gold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              >
                <span>Explore Full Hajj 2027 Maktab Guide</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Right Column (7 cols): Compact Pre-Registration Concierge Card */}
          <div
            id="hajj-reservation-card"
            className="flex scroll-mt-20 flex-col gap-5 rounded-2xl border border-gold/40 bg-primary p-5 shadow-lg sm:p-6 lg:col-span-7"
          >
            <AnimatePresence mode="wait" initial={false}>
              {confirmedResult ? (
                <motion.div
                  key="hajj-confirmed"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25, ease: HARAMAIN_EASE }}
                  className="flex flex-col gap-5 py-4 text-center"
                >
                  <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-gold/50 bg-gold/20 text-gold">
                    <CheckCircle2 className="size-8" aria-hidden="true" />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-2xl font-bold tracking-[-0.02em] text-white">
                      Hajj 2027 Pre-Registration Dispatched
                    </h3>
                    <p className="mx-auto max-w-md text-xs text-white/85 sm:text-sm">
                      Your priority pre-registration for{" "}
                      <strong className="text-gold">
                        {confirmedResult.selectedPkgTitle}
                      </strong>{" "}
                      has been assigned to our Senior Hajj Director in Lahore.
                    </p>
                  </div>

                  <div className="mx-auto flex w-full max-w-sm flex-col gap-1 rounded-xl border border-gold/40 bg-sidebar px-5 py-4">
                    <span className="text-xs font-semibold text-gold">
                      Application Reference Code
                    </span>
                    <div className="font-mono text-xl font-bold text-white tabular-nums sm:text-2xl">
                      {confirmedResult.referenceNumber}
                    </div>
                  </div>

                  <p className="mx-auto max-w-md text-xs leading-relaxed text-white/75">
                    Our Hajj operations team will connect with you via WhatsApp
                    and phone to review passport validity and notify you first
                    when official MoRA and Nusuk 2027 quotas open.
                  </p>

                  <div className="flex flex-col flex-wrap items-center justify-center gap-2.5 pt-1 sm:flex-row">
                    <a
                      href={
                        confirmedResult.whatsappUrl ||
                        toWaMeUrl(
                          agencyWhatsapp,
                          `Assalam-o-Alaikum Al Ramlah Travels, I have submitted Hajj 2027 pre-registration ${confirmedResult.referenceNumber} for ${activePackage?.title ?? "Hajj 2027 Consultation"}. Please connect me with the Senior Hajj Director.`
                        )
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-xs font-bold text-gold-foreground transition-colors hover:bg-gold/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none sm:w-auto sm:text-sm"
                    >
                      <MessageCircle className="size-4" aria-hidden="true" />
                      <span>Connect on WhatsApp</span>
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      onClick={handleTrackStatus}
                      className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-gold/40 bg-sidebar px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-gold transition-colors hover:bg-gold/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none sm:w-auto"
                    >
                      <Search className="size-3.5" aria-hidden="true" />
                      <span>Track Status Live</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setConfirmedResult(null)
                        setSubmissionKey(createHajjSubmissionKey())
                      }}
                      className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-white/20 bg-sidebar-accent px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none sm:w-auto"
                    >
                      New Pre-Registration
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.form
                  key="hajj-form"
                  onSubmit={onSubmit}
                  className="flex flex-col gap-4"
                  noValidate
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: HARAMAIN_EASE }}
                >
                  {/* Hidden Honeypot Trap (`T-055`) */}
                  <Controller
                    name="honeypot"
                    control={form.control}
                    render={({ field }) => (
                      <div className="sr-only" aria-hidden="true">
                        <label htmlFor="h-website">Company Website</label>
                        <input
                          id="h-website"
                          name="website"
                          type="text"
                          tabIndex={-1}
                          autoComplete="off"
                          value={field.value}
                          onChange={(e) => field.onChange(e.target.value)}
                        />
                      </div>
                    )}
                  />

                  {/* Selected Package Header */}
                  <div className="flex flex-col justify-between gap-3 border-b border-white/15 pb-3.5 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="text-xl font-bold tracking-[-0.02em] text-white">
                        {activePackage
                          ? `Maktab ${activePackage.maktab}: ${activePackage.title}`
                          : "Hajj 2027 Priority Consultation"}
                      </h3>
                      <p className="mt-0.5 text-xs text-white/75">
                        {activePackage
                          ? `Mina & Arafat Maktab ${activePackage.maktab}, ${activePackage.duration}`
                          : "Priority notification upon official MoRA and Saudi Nusuk 2027 quota release"}
                      </p>
                    </div>

                    {activePackage && (
                      <div className="shrink-0 rounded-xl border border-gold/40 bg-sidebar px-3.5 py-2 text-right">
                        <span className="block text-[11px] font-semibold text-gold capitalize">
                          Indicative {selectedRoomType} rate
                        </span>
                        <span className="font-mono text-base font-bold text-white tabular-nums">
                          {formatPkr(activePackage.pricing[selectedRoomType])}
                        </span>
                        <span className="block text-[10px] text-white/70">
                          per person (non-binding)
                        </span>
                      </div>
                    )}
                  </div>

                  {serverError && (
                    <Alert
                      variant="destructive"
                      className="border-red-400/50 bg-red-950 text-red-100"
                    >
                      <AlertCircle
                        className="text-red-300"
                        aria-hidden="true"
                      />
                      <AlertTitle className="text-red-100">
                        Pre-Registration Notice
                      </AlertTitle>
                      <AlertDescription className="text-red-100/90">
                        {serverError}
                      </AlertDescription>
                    </Alert>
                  )}

                  {/* Room Occupancy Switcher */}
                  <div className="flex flex-col gap-1.5">
                    <span
                      id="h-room-category-label"
                      className="text-xs font-medium text-white/90"
                    >
                      Room Accommodation Category *
                    </span>
                    <Controller
                      name="roomType"
                      control={form.control}
                      render={({ field }) => (
                        <ToggleGroup
                          multiple={false}
                          spacing={2}
                          value={[field.value]}
                          onValueChange={(vals) => {
                            const next = vals[0]
                            if (
                              next === "quad" ||
                              next === "triple" ||
                              next === "double"
                            ) {
                              field.onChange(next)
                            }
                          }}
                          aria-labelledby="h-room-category-label"
                          className="grid w-full grid-cols-3"
                        >
                          {(["quad", "triple", "double"] as const).map(
                            (tierKey) => (
                              <ToggleGroupItem
                                key={tierKey}
                                value={tierKey}
                                className="flex h-auto flex-col items-center justify-center rounded-xl border border-white/15 bg-sidebar-accent px-2.5 py-2 text-center text-white/85 transition-colors hover:border-gold/40 hover:bg-sidebar-accent/80 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold aria-pressed:border-gold aria-pressed:bg-gold/20 aria-pressed:text-gold data-pressed:border-gold data-pressed:bg-gold/20 data-pressed:text-gold data-pressed:ring-1 data-pressed:ring-gold motion-reduce:transition-none"
                              >
                                <span className="block text-xs font-semibold">
                                  {tierKey === "quad"
                                    ? "Quad (4-Bed)"
                                    : tierKey === "triple"
                                      ? "Triple (3-Bed)"
                                      : "Double (2-Bed)"}
                                </span>
                                {activePackage && (
                                  <span className="mt-0.5 block font-mono text-xs font-bold text-white tabular-nums">
                                    {formatPkr(activePackage.pricing[tierKey])}
                                  </span>
                                )}
                              </ToggleGroupItem>
                            )
                          )}
                        </ToggleGroup>
                      )}
                    />
                  </div>

                  <FieldGroup className="gap-3.5">
                    {/* Lead Pilgrim Name, Country & City (`T-084`) */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <Controller
                        name="customerName"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel
                              htmlFor="h-name"
                              className="text-xs text-white/90"
                            >
                              Lead Pilgrim Name *
                            </FieldLabel>
                            <Input
                              {...field}
                              id="h-name"
                              placeholder="e.g. Tariq Mansoor"
                              aria-invalid={fieldState.invalid}
                              className="h-9 border-white/25 bg-sidebar text-white placeholder:text-white/45 focus-visible:border-gold focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                              required
                            />
                            <FieldError
                              errors={[fieldState.error]}
                              className="text-xs font-medium text-gold"
                            />
                          </Field>
                        )}
                      />

                      <Controller
                        name="customerCountry"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel
                              htmlFor="h-country"
                              className="flex items-center gap-1 text-xs text-white/90"
                            >
                              <Globe
                                className="size-3 text-gold"
                                aria-hidden="true"
                              />
                              <span>Country *</span>
                            </FieldLabel>
                            <Select
                              items={COUNTRY_SELECT_ITEMS}
                              value={field.value}
                              onValueChange={(nextCountry) => {
                                if (nextCountry !== null) {
                                  field.onChange(nextCountry)
                                  const nextDefaultCity =
                                    SUGGESTED_CITIES_BY_COUNTRY[
                                      nextCountry
                                    ]?.[0] ?? ""
                                  if (nextDefaultCity) {
                                    form.setValue(
                                      "customerCity",
                                      nextDefaultCity
                                    )
                                  }
                                }
                              }}
                            >
                              <SelectTrigger
                                id="h-country"
                                className="h-9 w-full border-white/25 bg-sidebar px-2.5 text-sm text-white focus-visible:border-gold focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold data-[size=default]:h-9"
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent alignItemWithTrigger={false}>
                                <SelectGroup>
                                  {COUNTRY_SELECT_ITEMS.map((c) => (
                                    <SelectItem key={c.value} value={c.value}>
                                      {c.label}
                                    </SelectItem>
                                  ))}
                                </SelectGroup>
                              </SelectContent>
                            </Select>
                            <FieldError
                              errors={[fieldState.error]}
                              className="text-xs font-medium text-gold"
                            />
                          </Field>
                        )}
                      />

                      <Controller
                        name="customerCity"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel
                              htmlFor="h-city"
                              className="text-xs text-white/90"
                            >
                              City of Residence *
                            </FieldLabel>
                            <Input
                              {...field}
                              id="h-city"
                              list="hajj-city-suggestions"
                              placeholder={
                                customerCountry === "Pakistan"
                                  ? "Lahore / Karachi"
                                  : "London / Toronto"
                              }
                              aria-invalid={fieldState.invalid}
                              className="h-9 border-white/25 bg-sidebar text-white placeholder:text-white/45 focus-visible:border-gold focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                              required
                            />
                            <datalist id="hajj-city-suggestions">
                              {citySuggestions.map((cityName) => (
                                <option key={cityName} value={cityName} />
                              ))}
                            </datalist>
                            <FieldError
                              errors={[fieldState.error]}
                              className="text-xs font-medium text-gold"
                            />
                          </Field>
                        )}
                      />
                    </div>

                    {/* Phone & WhatsApp */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Controller
                        name="customerPhone"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel
                              htmlFor="h-phone"
                              className="text-xs text-white/90"
                            >
                              Phone Number (PK or International) *
                            </FieldLabel>
                            <Input
                              {...field}
                              id="h-phone"
                              type="tel"
                              placeholder="0327 4029701 or +44 7911 123456"
                              aria-invalid={fieldState.invalid}
                              onChange={(e) => {
                                const val = e.target.value
                                const prevPhone =
                                  form.getValues("customerPhone")
                                const prevWa =
                                  form.getValues("customerWhatsapp")
                                field.onChange(val)
                                if (!prevWa || prevWa === prevPhone) {
                                  form.setValue("customerWhatsapp", val)
                                }
                              }}
                              className="h-9 border-white/25 bg-sidebar font-mono text-white tabular-nums placeholder:text-white/45 focus-visible:border-gold focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                              required
                            />
                            <FieldError
                              errors={[fieldState.error]}
                              className="text-xs font-medium text-gold"
                            />
                          </Field>
                        )}
                      />

                      <Controller
                        name="customerWhatsapp"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel
                              htmlFor="h-wa"
                              className="text-xs text-white/90"
                            >
                              WhatsApp Number *
                            </FieldLabel>
                            <Input
                              {...field}
                              id="h-wa"
                              type="tel"
                              placeholder="0327 4029701 or +44 7911 123456"
                              aria-invalid={fieldState.invalid}
                              className="h-9 border-white/25 bg-sidebar font-mono text-white tabular-nums placeholder:text-white/45 focus-visible:border-gold focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                              required
                            />
                            <FieldError
                              errors={[fieldState.error]}
                              className="text-xs font-medium text-gold"
                            />
                          </Field>
                        )}
                      />
                    </div>

                    {/* Email & Blood Group */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Controller
                        name="customerEmail"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel
                              htmlFor="h-email"
                              className="text-xs text-white/90"
                            >
                              Email Address (Optional)
                            </FieldLabel>
                            <Input
                              {...field}
                              id="h-email"
                              type="email"
                              placeholder="tariq@example.com"
                              aria-invalid={fieldState.invalid}
                              className="h-9 border-white/25 bg-sidebar text-white placeholder:text-white/45 focus-visible:border-gold focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                            />
                            <FieldError
                              errors={[fieldState.error]}
                              className="text-xs font-medium text-gold"
                            />
                          </Field>
                        )}
                      />

                      <Controller
                        name="bloodGroup"
                        control={form.control}
                        render={({ field }) => (
                          <Field>
                            <FieldLabel
                              htmlFor="h-blood"
                              className="text-xs text-white/90"
                            >
                              Blood Group (Optional)
                            </FieldLabel>
                            <Select
                              items={BLOOD_GROUP_SELECT_ITEMS}
                              value={field.value}
                              onValueChange={(nextVal) => {
                                if (nextVal !== null) field.onChange(nextVal)
                              }}
                            >
                              <SelectTrigger
                                id="h-blood"
                                className="h-9 w-full border-white/25 bg-sidebar px-2.5 text-sm text-white focus-visible:border-gold focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold data-[size=default]:h-9"
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent alignItemWithTrigger={false}>
                                <SelectGroup>
                                  {BLOOD_GROUP_SELECT_ITEMS.map((bg) => (
                                    <SelectItem key={bg.value} value={bg.value}>
                                      {bg.label}
                                    </SelectItem>
                                  ))}
                                </SelectGroup>
                              </SelectContent>
                            </Select>
                          </Field>
                        )}
                      />
                    </div>

                    {/* Travellers Steppers */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <Controller
                        name="adults"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel
                              htmlFor="h-adults"
                              className="text-xs text-white/90"
                            >
                              Adults (12+ yrs) *
                            </FieldLabel>
                            <ButtonGroup
                              aria-label="Adults count"
                              className="w-full"
                            >
                              <Button
                                type="button"
                                variant="outline"
                                size="icon-sm"
                                aria-label="Decrease Adults"
                                disabled={adults <= 1}
                                onClick={() => updateAdults(-1)}
                                className="min-h-9 min-w-9 border-white/25 bg-sidebar text-white hover:bg-sidebar-accent hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                              >
                                <Minus aria-hidden="true" />
                              </Button>
                              <Input
                                id="h-adults"
                                type="number"
                                min={1}
                                max={30}
                                value={field.value}
                                onBlur={field.onBlur}
                                onChange={(e) => {
                                  const raw = Number.parseInt(
                                    e.target.value,
                                    10
                                  )
                                  const next = Number.isNaN(raw)
                                    ? 1
                                    : Math.max(1, Math.min(30, raw))
                                  field.onChange(next)
                                  if (infants > next) {
                                    form.setValue("infants", next, {
                                      shouldValidate: true,
                                    })
                                  }
                                }}
                                aria-invalid={fieldState.invalid}
                                className="h-9 min-w-0 flex-1 [appearance:textfield] border-white/25 bg-sidebar text-center font-mono text-sm font-bold text-white tabular-nums focus-visible:border-gold focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                required
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="icon-sm"
                                aria-label="Increase Adults"
                                disabled={adults >= 30}
                                onClick={() => updateAdults(1)}
                                className="min-h-9 min-w-9 border-white/25 bg-sidebar text-white hover:bg-sidebar-accent hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                              >
                                <Plus aria-hidden="true" />
                              </Button>
                            </ButtonGroup>
                            <FieldError
                              errors={[fieldState.error]}
                              className="text-xs font-medium text-gold"
                            />
                          </Field>
                        )}
                      />

                      <Controller
                        name="children"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel
                              htmlFor="h-children"
                              className="text-xs text-white/90"
                            >
                              Children (2 to 11 yrs)
                            </FieldLabel>
                            <ButtonGroup
                              aria-label="Children count"
                              className="w-full"
                            >
                              <Button
                                type="button"
                                variant="outline"
                                size="icon-sm"
                                aria-label="Decrease Children"
                                disabled={children <= 0}
                                onClick={() => updateChildren(-1)}
                                className="min-h-9 min-w-9 border-white/25 bg-sidebar text-white hover:bg-sidebar-accent hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                              >
                                <Minus aria-hidden="true" />
                              </Button>
                              <Input
                                id="h-children"
                                type="number"
                                min={0}
                                max={20}
                                value={field.value}
                                onBlur={field.onBlur}
                                onChange={(e) => {
                                  const raw = Number.parseInt(
                                    e.target.value,
                                    10
                                  )
                                  const next = Number.isNaN(raw)
                                    ? 0
                                    : Math.max(0, Math.min(20, raw))
                                  field.onChange(next)
                                }}
                                aria-invalid={fieldState.invalid}
                                className="h-9 min-w-0 flex-1 [appearance:textfield] border-white/25 bg-sidebar text-center font-mono text-sm font-bold text-white tabular-nums focus-visible:border-gold focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="icon-sm"
                                aria-label="Increase Children"
                                disabled={children >= 20}
                                onClick={() => updateChildren(1)}
                                className="min-h-9 min-w-9 border-white/25 bg-sidebar text-white hover:bg-sidebar-accent hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                              >
                                <Plus aria-hidden="true" />
                              </Button>
                            </ButtonGroup>
                            <FieldError
                              errors={[fieldState.error]}
                              className="text-xs font-medium text-gold"
                            />
                          </Field>
                        )}
                      />

                      <Controller
                        name="infants"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel
                              htmlFor="h-infants"
                              className="text-xs text-white/90"
                            >
                              Infants (&lt;2 yrs)
                            </FieldLabel>
                            <ButtonGroup
                              aria-label="Infants count"
                              className="w-full"
                            >
                              <Button
                                type="button"
                                variant="outline"
                                size="icon-sm"
                                aria-label="Decrease Infants"
                                disabled={infants <= 0}
                                onClick={() => updateInfants(-1)}
                                className="min-h-9 min-w-9 border-white/25 bg-sidebar text-white hover:bg-sidebar-accent hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                              >
                                <Minus aria-hidden="true" />
                              </Button>
                              <Input
                                id="h-infants"
                                type="number"
                                min={0}
                                max={Math.min(10, adults)}
                                value={field.value}
                                onBlur={field.onBlur}
                                onChange={(e) => {
                                  const raw = Number.parseInt(
                                    e.target.value,
                                    10
                                  )
                                  const next = Number.isNaN(raw)
                                    ? 0
                                    : Math.max(0, Math.min(10, adults, raw))
                                  field.onChange(next)
                                }}
                                aria-invalid={fieldState.invalid}
                                className="h-9 min-w-0 flex-1 [appearance:textfield] border-white/25 bg-sidebar text-center font-mono text-sm font-bold text-white tabular-nums focus-visible:border-gold focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="icon-sm"
                                aria-label="Increase Infants"
                                disabled={infants >= Math.min(10, adults)}
                                onClick={() => updateInfants(1)}
                                className="min-h-9 min-w-9 border-white/25 bg-sidebar text-white hover:bg-sidebar-accent hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                              >
                                <Plus aria-hidden="true" />
                              </Button>
                            </ButtonGroup>
                            <FieldError
                              errors={[fieldState.error]}
                              className="text-xs font-medium text-gold"
                            />
                          </Field>
                        )}
                      />
                    </div>

                    {/* Compact Optional Add-Ons */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <Controller
                        name="includeQurbani"
                        control={form.control}
                        render={({ field }) => (
                          <label
                            htmlFor="opt-qurbani"
                            className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/15 bg-sidebar-accent px-3 py-2 text-xs transition-colors hover:border-gold/40 motion-reduce:transition-none"
                          >
                            <span className="flex items-center gap-2 text-white">
                              <Checkbox
                                id="opt-qurbani"
                                checked={field.value}
                                onCheckedChange={(checked) =>
                                  field.onChange(checked === true)
                                }
                                className="border-white/40 focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold data-checked:border-gold data-checked:bg-gold data-checked:text-gold-foreground"
                              />
                              <span>Qurbani / Adahi</span>
                            </span>
                            <span className="font-mono font-semibold text-gold tabular-nums">
                              {`~${formatPkr(55000)}`}
                            </span>
                          </label>
                        )}
                      />

                      <Controller
                        name="includeTrainTicket"
                        control={form.control}
                        render={({ field }) => (
                          <label
                            htmlFor="opt-train"
                            className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/15 bg-sidebar-accent px-3 py-2 text-xs transition-colors hover:border-gold/40 motion-reduce:transition-none"
                          >
                            <span className="flex items-center gap-2 text-white">
                              <Checkbox
                                id="opt-train"
                                checked={field.value}
                                onCheckedChange={(checked) =>
                                  field.onChange(checked === true)
                                }
                                className="border-white/40 focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold data-checked:border-gold data-checked:bg-gold data-checked:text-gold-foreground"
                              />
                              <span>Haramain Train</span>
                            </span>
                            <span className="font-mono font-semibold text-gold tabular-nums">
                              {`~${formatPkr(61000)}`}
                            </span>
                          </label>
                        )}
                      />
                    </div>

                    {/* Special Notes */}
                    <Controller
                      name="notes"
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel
                            htmlFor="h-notes"
                            className="text-xs text-white/90"
                          >
                            Special Accommodation, Wheelchair or Diaspora Notes
                          </FieldLabel>
                          <Textarea
                            {...field}
                            id="h-notes"
                            rows={2}
                            maxLength={1000}
                            placeholder="Elderly mobility assistance, overseas gateway, or suite requests…"
                            aria-invalid={fieldState.invalid}
                            className="min-h-14 border-white/25 bg-sidebar text-white placeholder:text-white/45 focus-visible:border-gold focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                          />
                          <FieldError
                            errors={[fieldState.error]}
                            className="text-xs font-medium text-gold"
                          />
                        </Field>
                      )}
                    />
                  </FieldGroup>

                  <Button
                    type="submit"
                    disabled={hajjMutation.isPending}
                    className="min-h-11 w-full bg-gold py-2.5 text-sm font-bold text-gold-foreground hover:bg-gold/90 focus-visible:border-gold focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                  >
                    {hajjMutation.isPending && (
                      <Spinner data-icon="inline-start" aria-hidden="true" />
                    )}
                    <span>Submit Indicative Hajj 2027 Pre-Registration</span>
                  </Button>

                  <div className="flex items-center gap-2 border-t border-white/10 pt-3 text-xs text-white/75">
                    <ShieldCheck
                      className="size-4 shrink-0 text-gold"
                      aria-hidden="true"
                    />
                    <span>
                      Non-binding priority queue with zero online payment or
                      seat checkout.
                    </span>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
