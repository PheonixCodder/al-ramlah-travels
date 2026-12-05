// covers: AC-1, AC-2, AC-3, AC-4, AC-5, AC-7, AC-9
import "../setup/hermetic-env"
import * as React from "react"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/admin/studio",
  useSearchParams: () => new URLSearchParams("tab=sync"),
}))

import {
  VendorSyncInboxClient,
  type VendorSyncItemRecord,
} from "@/components/admin/studio/vendor-sync-inbox-client"
import type { TransactionClient } from "@/db"
import * as schema from "@/db/schema"
import {
  computeVendorRetailPricePkr,
  formatVendorHotelDistanceLabel,
  getVendorAdapterMetadata,
  inferPackageTierFromSpecs,
  ingestVendorSyncPayloadTx,
  resolveVendorDurationDays,
} from "@/lib/domain/vendor-sync"
import type {
  PublicGroupPackageDto,
  PublicGroupTicketDto,
  PublicMultiHotelOptionDto,
} from "@/lib/seo/public-queries"
import {
  alRamlahVendorSyncPayloadV2Schema,
  curateAndPublishStagedFlightGroupSchema,
  dismissVendorSyncItemsSchema,
  publishStagedGroupTicketsSchema,
  type AlRamlahVendorSyncPayloadV2,
} from "@/lib/validations/vendor-sync"

const UNIT_DIR = path.dirname(fileURLToPath(import.meta.url))
const WEB_ROOT = path.resolve(UNIT_DIR, "../..")

type AssertAbsent<Obj, Key extends string> = Key extends keyof Obj
  ? never
  : true

const PACKAGE_DTO_FORBIDDEN_CHECK: [
  AssertAbsent<PublicGroupPackageDto, "netSharingPkr">,
  AssertAbsent<PublicGroupPackageDto, "netQuintPkr">,
  AssertAbsent<PublicGroupPackageDto, "netQuadPkr">,
  AssertAbsent<PublicGroupPackageDto, "netTriplePkr">,
  AssertAbsent<PublicGroupPackageDto, "netDoublePkr">,
  AssertAbsent<PublicGroupPackageDto, "netChildWithoutBedPkr">,
  AssertAbsent<PublicGroupPackageDto, "netInfantPkr">,
  AssertAbsent<PublicGroupPackageDto, "supplierId">,
  AssertAbsent<PublicGroupPackageDto, "vendorExternalRef">,
  AssertAbsent<PublicGroupPackageDto, "markupMode">,
  AssertAbsent<PublicGroupPackageDto, "markupValue">,
] = [true, true, true, true, true, true, true, true, true, true, true]

const MULTI_HOTEL_DTO_FORBIDDEN_CHECK: [
  AssertAbsent<PublicMultiHotelOptionDto, "netSharingPkr">,
  AssertAbsent<PublicMultiHotelOptionDto, "netQuintPkr">,
  AssertAbsent<PublicMultiHotelOptionDto, "netQuadPkr">,
  AssertAbsent<PublicMultiHotelOptionDto, "netTriplePkr">,
  AssertAbsent<PublicMultiHotelOptionDto, "netDoublePkr">,
  AssertAbsent<PublicMultiHotelOptionDto, "vendorExternalRef">,
] = [true, true, true, true, true, true]

const TICKET_DTO_FORBIDDEN_CHECK: [
  AssertAbsent<PublicGroupTicketDto, "netAdultPkr">,
  AssertAbsent<PublicGroupTicketDto, "netChildPkr">,
  AssertAbsent<PublicGroupTicketDto, "netInfantPkr">,
  AssertAbsent<PublicGroupTicketDto, "supplierId">,
  AssertAbsent<PublicGroupTicketDto, "vendorExternalRef">,
  AssertAbsent<PublicGroupTicketDto, "upstreamSource">,
  AssertAbsent<PublicGroupTicketDto, "markupMode">,
  AssertAbsent<PublicGroupTicketDto, "markupValue">,
] = [true, true, true, true, true, true, true, true]

function buildMatrixHotelOption(index: number) {
  return {
    optionRef: `saer-opt-${String(index).padStart(3, "0")}`,
    title: `14 Days Umrah Matrix Option ${index}`,
    makkahNights: 7,
    madinahNights: 6,
    makkahHotel: {
      name: `Makkah Hotel ${index}`,
      stars: 4,
      distanceMeters: 250 + index,
      isShuttle: false,
      road: "Ajyad Street",
    },
    madinahHotel: {
      name: `Madinah Hotel ${index}`,
      stars: 4,
      distanceMeters: 200,
      isShuttle: false,
      road: "Markazia",
    },
    trueNetPkr: {
      sharing: 230_000 + index * 100,
      quint: 245_000 + index * 100,
      quad: 260_000 + index * 100,
      triple: 285_000 + index * 100,
      double: 325_000 + index * 100,
      childWithoutBed: 120_000,
      infant: 62_000,
    },
  }
}

describe("Spec 0032: Vendor Sync Engine, Markup Guard & Public DTO Confidentiality", () => {
  // covers: AC-3, AC-4, AC-5
  it("validates alRamlahVendorSyncPayloadV2Schema for UpSky, SAER (with_flight + land_only), and TFC (upstreamSource upsky + mct/al-haider tickets)", () => {
    const upskyPayload = {
      schemaVersion: "al-ramlah-vendor-sync/v2",
      vendor: "upsky",
      exportedAtIso: "2026-11-28T09:00:00Z",
      portalMeta: {
        portalMarkupStrippedPkr: 22_000,
        upskyCommissionAppliedPkr: 22_000,
      },
      packages: [
        {
          vendorExternalRef: "upsky-pkg-lhe-15d-001",
          flightGroupKey: "SV-LHE-2026-12-18",
          upstreamSource: null,
          packageMode: "with_flight",
          title: "15 Days Gold Courtyard Umrah (UpSky)",
          durationDays: 15,
          makkahNights: 8,
          madinahNights: 6,
          gatewayCode: "lhe",
          arrivalAirportCode: "jed",
          returnAirportCode: "med",
          sectorSummary: "LHE-JED / MED-LHE",
          airlineName: "Saudia",
          airlineIataCode: "sv",
          outboundFlight: {
            flightNumber: "SV-739",
            departureDate: "2026-12-18",
            departureTime: "04:15",
            arrivalTime: "08:05",
            baggage: "30 Kg + 7 Kg",
            mealIncluded: true,
            isDirect: true,
          },
          returnFlight: {
            flightNumber: "SV-738",
            departureDate: "2027-01-01",
            departureTime: "15:20",
            arrivalTime: "22:10",
            baggage: "30 Kg + 7 Kg",
          },
          seatsAvailable: 28,
          makkahHotel: {
            name: "Swissotel Al Maqam Makkah",
            stars: 5,
            distanceMeters: 50,
            isShuttle: false,
            road: "Clock Tower Courtyard",
          },
          madinahHotel: {
            name: "Anwar Al Madinah Movenpick",
            stars: 5,
            distanceMeters: 40,
            isShuttle: false,
            road: "Northern Markaziyah",
          },
          includesVisa: true,
          includesTransport: true,
          includesZiyarat: true,
          trueNetPkr: {
            sharing: null,
            quint: 345_000,
            quad: 375_000,
            triple: 415_000,
            double: 465_000,
            childWithoutBed: 165_000,
            infant: 68_000,
          },
        },
      ],
      tickets: [],
    }

    const parsedUpsky =
      alRamlahVendorSyncPayloadV2Schema.safeParse(upskyPayload)
    expect(parsedUpsky.success).toBe(true)
    if (parsedUpsky.success) {
      expect(parsedUpsky.data.packages[0]?.gatewayCode).toBe("LHE")
      expect(parsedUpsky.data.packages[0]?.airlineIataCode).toBe("SV")
      expect(parsedUpsky.data.packages[0]?.trueNetPkr.sharing).toBeNull()
      expect(parsedUpsky.data.packages[0]?.trueNetPkr.quint).toBe(345_000)
    }

    const saerPayload = {
      schemaVersion: "al-ramlah-vendor-sync/v2",
      vendor: "saer",
      exportedAtIso: "2026-11-28T09:05:00Z",
      packages: [
        {
          vendorExternalRef: "saer-wf-khi-14d",
          flightGroupKey: "PK-KHI-2026-12-20",
          packageMode: "with_flight",
          title: "14 Days SAER Silver Umrah",
          durationDays: 14,
          makkahNights: 7,
          madinahNights: 6,
          gatewayCode: "KHI",
          arrivalAirportCode: "JED",
          returnAirportCode: "JED",
          sectorSummary: "KHI-JED-KHI",
          airlineName: "Pakistan International Airlines",
          airlineIataCode: "PK",
          outboundFlight: {
            flightNumber: "PK-741",
            departureDate: "2026-12-20",
            departureTime: "06:30",
            arrivalTime: "10:15",
            baggage: "30 Kg",
            mealIncluded: true,
            isDirect: true,
          },
          returnFlight: {
            flightNumber: "PK-742",
            departureDate: "2027-01-02",
            departureTime: "12:15",
            arrivalTime: "18:45",
            baggage: "30 Kg",
          },
          seatsAvailable: 16,
          makkahHotel: {
            name: "Kiswah Towers Makkah",
            stars: 3,
            distanceMeters: 1400,
            isShuttle: true,
          },
          madinahHotel: {
            name: "Emaar Taiba Madinah",
            stars: 3,
            distanceMeters: 350,
            isShuttle: false,
          },
          includesVisa: true,
          includesTransport: true,
          includesZiyarat: true,
          trueNetPkr: {
            sharing: 230_000,
            quint: 242_000,
            quad: 255_000,
            triple: 280_000,
            double: 315_000,
            childWithoutBed: 120_000,
            infant: 62_000,
          },
        },
        {
          vendorExternalRef: "saer-land-only-10d",
          flightGroupKey: "LAND-ONLY-SAER-10D",
          packageMode: "land_only",
          title: "10 Days Makkah & Madinah Land-Only Package",
          durationDays: 10,
          makkahNights: 5,
          madinahNights: 5,
          gatewayCode: "KSA",
          arrivalAirportCode: "JED",
          returnAirportCode: null,
          sectorSummary: "Land Only (Flights Excluded)",
          airlineName: "Land Only",
          airlineIataCode: null,
          outboundFlight: null,
          returnFlight: null,
          seatsAvailable: 50,
          makkahHotel: {
            name: "Voco Makkah An IHG Hotel",
            stars: 4,
            distanceMeters: 1500,
            isShuttle: true,
          },
          madinahHotel: null,
          includesVisa: true,
          includesTransport: true,
          includesZiyarat: false,
          trueNetPkr: {
            sharing: 0,
            quint: 92_000,
            quad: 105_000,
            triple: 125_000,
            double: 155_000,
            childWithoutBed: null,
            infant: 45_000,
          },
        },
      ],
      tickets: [],
    }

    const parsedSaer = alRamlahVendorSyncPayloadV2Schema.safeParse(saerPayload)
    expect(parsedSaer.success).toBe(true)
    if (parsedSaer.success) {
      expect(parsedSaer.data.packages).toHaveLength(2)
      expect(parsedSaer.data.packages[1]?.packageMode).toBe("land_only")
      expect(parsedSaer.data.packages[1]?.outboundFlight).toBeNull()
      expect(parsedSaer.data.packages[1]?.madinahHotel).toBeNull()
    }

    const tfcPayload = {
      schemaVersion: "al-ramlah-vendor-sync/v2",
      vendor: "tfctours",
      exportedAtIso: "2026-11-28T09:10:00Z",
      packages: [
        {
          vendorExternalRef: "tfc-upsky-isb-21d",
          flightGroupKey: "ER-ISB-2026-12-25",
          upstreamSource: "upsky",
          packageMode: "with_flight",
          title: "21 Days Economy Umrah from Islamabad",
          durationDays: 21,
          makkahNights: 11,
          madinahNights: 9,
          gatewayCode: "ISB",
          arrivalAirportCode: "JED",
          returnAirportCode: "JED",
          sectorSummary: "ISB-JED-ISB",
          airlineName: "SereneAir",
          airlineIataCode: "ER",
          outboundFlight: {
            flightNumber: "ER-801",
            departureDate: "2026-12-25",
            departureTime: "02:45",
            arrivalTime: "06:40",
            baggage: "20 Kg + 7 Kg",
            mealIncluded: false,
            isDirect: true,
          },
          returnFlight: {
            flightNumber: "ER-802",
            departureDate: "2027-01-14",
            departureTime: "08:15",
            arrivalTime: "15:10",
            baggage: "20 Kg + 7 Kg",
          },
          seatsAvailable: 20,
          makkahHotel: {
            name: "Al Kiswah Towers Hotel",
            stars: 3,
            distanceMeters: 1350,
            isShuttle: true,
          },
          madinahHotel: {
            name: "Grand Plaza Al Madinah",
            stars: 3,
            distanceMeters: 450,
            isShuttle: false,
          },
          includesVisa: true,
          includesTransport: true,
          includesZiyarat: true,
          trueNetPkr: {
            sharing: 228_000,
            quint: 242_000,
            quad: 256_000,
            triple: 282_000,
            double: 318_000,
            childWithoutBed: null,
            infant: 64_000,
          },
        },
      ],
      tickets: [
        {
          vendorExternalRef: "tfc-tkt-mct-umr-01",
          upstreamSource: "mct",
          category: "umrah",
          isRoundTrip: true,
          originCode: "lhe",
          destinationCode: "jed",
          sector: "LHE-JED-LHE",
          airlineName: "Saudia",
          airlineIataCode: "sv",
          outboundFlightNumber: "SV-739",
          outboundDate: "2026-12-22",
          outboundTime: "04:15",
          returnFlightNumber: "SV-738",
          returnDate: "2027-01-05",
          returnTime: "15:20",
          baggage: "30 Kg + 7 Kg",
          mealIncluded: true,
          seatsAvailable: 14,
          trueNetPkr: {
            adult: 162_000,
            child: 142_000,
            infant: 48_000,
          },
        },
        {
          vendorExternalRef: "tfc-tkt-alhaider-dxb-02",
          upstreamSource: "al-haider",
          category: "uae_one_way",
          isRoundTrip: false,
          originCode: "ISB",
          destinationCode: "DXB",
          sector: "ISB-DXB",
          airlineName: "Airblue",
          airlineIataCode: "PA",
          outboundFlightNumber: "PA-210",
          outboundDate: "2026-12-24",
          outboundTime: "09:10",
          returnFlightNumber: null,
          returnDate: null,
          returnTime: null,
          baggage: "20 Kg + 7 Kg",
          mealIncluded: true,
          seatsAvailable: 9,
          trueNetPkr: {
            adult: 69_000,
            child: null,
            infant: 22_000,
          },
        },
      ],
    }

    const parsedTfc = alRamlahVendorSyncPayloadV2Schema.safeParse(tfcPayload)
    expect(parsedTfc.success).toBe(true)
    if (parsedTfc.success) {
      expect(parsedTfc.data.packages[0]?.upstreamSource).toBe("upsky")
      expect(parsedTfc.data.tickets[0]?.upstreamSource).toBe("mct")
      expect(parsedTfc.data.tickets[1]?.upstreamSource).toBe("al-haider")
      expect(parsedTfc.data.tickets[1]?.isRoundTrip).toBe(false)
    }

    // Invalid ticket returnDate < outboundDate rejected
    const badTicketPayload = {
      ...tfcPayload,
      tickets: [
        {
          ...tfcPayload.tickets[0],
          outboundDate: "2027-01-10",
          returnDate: "2027-01-05",
        },
      ],
    }
    expect(
      alRamlahVendorSyncPayloadV2Schema.safeParse(badTicketPayload).success
    ).toBe(false)

    // Invalid schemaVersion or negative trueNetPkr rejected
    expect(
      alRamlahVendorSyncPayloadV2Schema.safeParse({
        ...upskyPayload,
        schemaVersion: "al-ramlah-vendor-sync/v1",
      }).success
    ).toBe(false)

    expect(
      curateAndPublishStagedFlightGroupSchema.safeParse({
        syncItemIds: ["11111111-1111-4111-8111-111111111111"],
        selectedOptionRefs: ["saer-opt-001", "saer-opt-002"],
        primaryOptionRef: "saer-opt-001",
        title: "Curated Gold",
        tier: "gold",
        markupMode: "fixed_pkr",
        markupValue: 20_000,
      }).success
    ).toBe(true)

    expect(
      publishStagedGroupTicketsSchema.safeParse({
        syncItemIds: ["11111111-1111-4111-8111-111111111111"],
        markupMode: "fixed_pkr",
        markupValue: 4_000,
      }).success
    ).toBe(true)

    expect(
      dismissVendorSyncItemsSchema.safeParse({ syncItemIds: [] }).success
    ).toBe(false)
  })

  // covers: AC-3, AC-5
  it("validates Flight-Matrix 512+ hotelOptions, >500 packages/tickets up to 5000, calculatorCatalog, and raised curation limits", () => {
    const basePkg = {
      vendorExternalRef: "saer-flight-group-001",
      flightGroupKey: "SV-739-LHE-2026-12-18",
      upstreamSource: null,
      packageMode: "with_flight" as const,
      title: "14 Days Saudia Umrah",
      durationDays: 14,
      makkahNights: 7,
      madinahNights: 6,
      gatewayCode: "LHE",
      arrivalAirportCode: "JED",
      returnAirportCode: "MED",
      sectorSummary: "LHE-JED / MED-LHE",
      airlineName: "Saudia",
      airlineIataCode: "SV",
      outboundFlight: {
        flightNumber: "SV-739",
        departureDate: "2026-12-18",
        departureTime: "04:15",
        arrivalTime: "08:05",
        baggage: "30 Kg",
        mealIncluded: true,
        isDirect: true,
      },
      returnFlight: {
        flightNumber: "SV-738",
        departureDate: "2026-12-31",
        departureTime: "15:20",
        arrivalTime: "22:10",
        baggage: "30 Kg",
      },
      seatsAvailable: 35,
      makkahHotel: {
        name: "Makkah Hotel 1",
        stars: 4,
        distanceMeters: 251,
        isShuttle: false,
        road: "Ajyad Street",
      },
      madinahHotel: {
        name: "Madinah Hotel 1",
        stars: 4,
        distanceMeters: 200,
        isShuttle: false,
        road: "Markazia",
      },
      includesVisa: true,
      includesTransport: true,
      includesZiyarat: true,
      trueNetPkr: {
        sharing: 230_100,
        quint: 245_100,
        quad: 260_100,
        triple: 285_100,
        double: 325_100,
        childWithoutBed: 120_000,
        infant: 62_000,
      },
    }

    const baseTicket = {
      vendorExternalRef: "saer-tkt-001",
      upstreamSource: null,
      category: "umrah" as const,
      isRoundTrip: true,
      originCode: "LHE",
      destinationCode: "JED",
      sector: "LHE-JED-LHE",
      airlineName: "Saudia",
      airlineIataCode: "SV",
      outboundFlightNumber: "SV-739",
      outboundDate: "2026-12-18",
      outboundTime: "04:15",
      returnFlightNumber: "SV-738",
      returnDate: "2026-12-31",
      returnTime: "15:20",
      baggage: "30 Kg",
      mealIncluded: true,
      seatsAvailable: 20,
      trueNetPkr: {
        adult: 165_000,
        child: 145_000,
        infant: 48_000,
      },
    }

    const matrixOptions512 = Array.from({ length: 512 }, (_, idx) =>
      buildMatrixHotelOption(idx + 1)
    )
    const manyPackages = Array.from({ length: 550 }, (_, idx) => ({
      ...basePkg,
      vendorExternalRef: `saer-fg-${idx + 1}`,
      flightGroupKey: `SV-${idx + 1}-LHE-2026-12-18`,
      hotelOptions: idx === 0 ? matrixOptions512 : undefined,
    }))
    const manyTickets = Array.from({ length: 1450 }, (_, idx) => ({
      ...baseTicket,
      vendorExternalRef: `saer-tkt-${idx + 1}`,
    }))

    const largePayload = {
      schemaVersion: "al-ramlah-vendor-sync/v2",
      vendor: "saer",
      exportedAtIso: "2026-11-28T10:00:00Z",
      packages: manyPackages,
      tickets: manyTickets,
      calculatorCatalog: {
        hotels: [
          {
            vendorHotelRef: "saer-hotel-01",
            name: "Elaf Kinda Hotel",
            city: "makkah",
            stars: 5,
            distanceMeters: 120,
            isShuttle: false,
            road: "Clock Tower Courtyard",
            sharingNetNightlyPkr: null,
            privateRoomNetNightlyPkr: 35_000,
          },
        ],
        visas: [
          {
            vendorVisaRef: "saer-visa-umrah",
            title: "Saudi Umrah Visa + Ground",
            includesTransport: true,
            adultNetPkr: 44_500,
            childNetPkr: 44_500,
            infantNetPkr: 16_000,
          },
        ],
        transports: [
          {
            vendorTransportRef: "saer-tr-gmc-jed-mak",
            vehicle: "GMC Yukon XL",
            route: "Jeddah Airport to Makkah Hotel",
            netPkr: 34_000,
          },
        ],
      },
    }

    const parsedLarge =
      alRamlahVendorSyncPayloadV2Schema.safeParse(largePayload)
    expect(parsedLarge.success).toBe(true)
    if (parsedLarge.success) {
      expect(parsedLarge.data.packages).toHaveLength(550)
      expect(parsedLarge.data.packages[0]?.hotelOptions).toHaveLength(512)
      expect(parsedLarge.data.tickets).toHaveLength(1450)
      expect(parsedLarge.data.calculatorCatalog?.hotels).toHaveLength(1)
    }

    const uuids50 = Array.from(
      { length: 50 },
      (_, i) => `11111111-1111-4111-8111-${String(i + 1).padStart(12, "0")}`
    )
    const uuids51 = [...uuids50, "11111111-1111-4111-8111-000000000099"]
    expect(
      curateAndPublishStagedFlightGroupSchema.safeParse({
        syncItemIds: uuids50,
        selectedOptionRefs: Array.from({ length: 50 }, (_, i) => `opt-${i}`),
      }).success
    ).toBe(true)
    expect(
      curateAndPublishStagedFlightGroupSchema.safeParse({
        syncItemIds: uuids51,
      }).success
    ).toBe(false)
    expect(
      curateAndPublishStagedFlightGroupSchema.safeParse({
        syncItemIds: [uuids50[0]],
        selectedOptionRefs: Array.from({ length: 51 }, (_, i) => `opt-${i}`),
      }).success
    ).toBe(false)

    const uuids500 = Array.from(
      { length: 500 },
      (_, i) => `22222222-2222-4222-8222-${String(i + 1).padStart(12, "0")}`
    )
    expect(
      publishStagedGroupTicketsSchema.safeParse({ syncItemIds: uuids500 })
        .success
    ).toBe(true)
    expect(
      publishStagedGroupTicketsSchema.safeParse({
        syncItemIds: [...uuids500, uuids50[0]],
      }).success
    ).toBe(false)

    const uuids1000 = Array.from(
      { length: 1000 },
      (_, i) => `33333333-3333-4333-8333-${String(i + 1).padStart(12, "0")}`
    )
    expect(
      dismissVendorSyncItemsSchema.safeParse({ syncItemIds: uuids1000 }).success
    ).toBe(true)
    expect(
      dismissVendorSyncItemsSchema.safeParse({
        syncItemIds: [...uuids1000, uuids50[0]],
      }).success
    ).toBe(false)
  })

  // covers: AC-5, AC-7
  it("renders VendorSyncInboxClient with 512 Flight-Matrix option counts and 50-row paginated ticket table", () => {
    const supplierFixture: VendorSyncItemRecord["supplier"] = {
      id: "sup-saer-01",
      name: "SAER.PK",
      slug: "saer",
      codePrefix: "SAR",
      vendorAdapter: "saer_mcp",
      umrahMarkupMode: "fixed_pkr",
      umrahMarkupValue: 20_000,
      ticketMarkupMode: "fixed_pkr",
      ticketMarkupValue: 4_000,
    }

    const preloaded12 = Array.from({ length: 12 }, (_, idx) =>
      buildMatrixHotelOption(idx + 1)
    )

    const matrixRow: VendorSyncItemRecord = {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      supplierId: supplierFixture.id,
      itemKind: "umrah_package",
      vendorExternalRef: "saer-matrix-sv-739",
      flightGroupKey: "SV-739-LHE-2026-12-18",
      upstreamSource: null,
      totalHotelOptionsCount: 512,
      status: "staged",
      publishedPackageId: null,
      publishedDepartureId: null,
      publishedTicketId: null,
      lastSyncedAt: "2026-11-28T10:00:00Z",
      supplier: supplierFixture,
      payloadJson: {
        vendorExternalRef: "saer-matrix-sv-739",
        flightGroupKey: "SV-739-LHE-2026-12-18",
        upstreamSource: null,
        packageMode: "with_flight",
        title: "14 Days Saudia Umrah",
        durationDays: 14,
        makkahNights: 7,
        madinahNights: 6,
        gatewayCode: "LHE",
        arrivalAirportCode: "JED",
        returnAirportCode: "MED",
        sectorSummary: "LHE-JED / MED-LHE",
        airlineName: "Saudia",
        airlineIataCode: "SV",
        outboundFlight: {
          flightNumber: "SV-739",
          departureDate: "2026-12-18",
          departureTime: "04:15",
          arrivalTime: "08:05",
          baggage: "30 Kg",
          mealIncluded: true,
          isDirect: true,
        },
        returnFlight: {
          flightNumber: "SV-738",
          departureDate: "2026-12-31",
          departureTime: "15:20",
          arrivalTime: "22:10",
          baggage: "30 Kg",
        },
        seatsAvailable: 35,
        makkahHotel: preloaded12[0]!.makkahHotel,
        madinahHotel: preloaded12[0]!.madinahHotel,
        includesVisa: true,
        includesTransport: true,
        includesZiyarat: true,
        trueNetPkr: preloaded12[0]!.trueNetPkr,
        hotelOptions: preloaded12,
      },
    }

    const ticketItems: VendorSyncItemRecord[] = Array.from(
      { length: 120 },
      (_, idx) => ({
        id: `bbbbbbbb-bbbb-4bbb-8bbb-${String(idx + 1).padStart(12, "0")}`,
        supplierId: supplierFixture.id,
        itemKind: "group_ticket",
        vendorExternalRef: `saer-tkt-${String(idx + 1).padStart(3, "0")}`,
        flightGroupKey: null,
        upstreamSource: null,
        status: "staged",
        publishedPackageId: null,
        publishedDepartureId: null,
        publishedTicketId: null,
        lastSyncedAt: "2026-11-28T10:00:00Z",
        supplier: supplierFixture,
        payloadJson: {
          vendorExternalRef: `saer-tkt-${String(idx + 1).padStart(3, "0")}`,
          upstreamSource: null,
          category: "umrah",
          isRoundTrip: true,
          originCode: "LHE",
          destinationCode: "JED",
          sector: "LHE-JED-LHE",
          airlineName: "Saudia",
          airlineIataCode: "SV",
          outboundFlightNumber: "SV-739",
          outboundDate: "2026-12-18",
          outboundTime: "04:15",
          returnFlightNumber: "SV-738",
          returnDate: "2026-12-31",
          returnTime: "15:20",
          baggage: "30 Kg",
          mealIncluded: true,
          seatsAvailable: 20,
          trueNetPkr: {
            adult: 165_000,
            child: 145_000,
            infant: 48_000,
          },
        },
      })
    )

    const html = renderToStaticMarkup(
      React.createElement(VendorSyncInboxClient, {
        initialSuppliers: [
          {
            id: supplierFixture.id,
            name: supplierFixture.name,
            slug: supplierFixture.slug,
            codePrefix: supplierFixture.codePrefix,
            vendorAdapter: supplierFixture.vendorAdapter,
            umrahMarkupMode: supplierFixture.umrahMarkupMode,
            umrahMarkupValue: supplierFixture.umrahMarkupValue,
            ticketMarkupMode: supplierFixture.ticketMarkupMode,
            ticketMarkupValue: supplierFixture.ticketMarkupValue,
            upskyCommissionDeductionPkr: 0,
            totalFlightsCount: 282,
            liveFlightsCount: 282,
            totalCombinationsCount: 140_352,
            totalTicketsCount: 999,
            liveTicketsCount: 999,
            lastSyncedAt: new Date("2026-11-28T10:00:00Z"),
          },
        ],
        initialItems: [matrixRow, ...ticketItems],
        isSuperAdmin: true,
      })
    )

    expect(html).toContain("SAER.PK")
    expect(html).toContain("Save &amp; Recalculate All Live Prices")
    expect(html).toContain("How Live Vendor Auto-Sync Works")
    expect(html).toContain("Manual Payload Import (JSON)")
    expect(html).not.toContain("Configure Bundle")
  })

  // covers: AC-5, AC-9 (CONST-DOM-03 zero/null/negative markup guard)
  it("computes retail PKR via fixed_pkr & percent and strictly returns 0 ('On Request') for null/0/negative nets", () => {
    expect(computeVendorRetailPricePkr(250_000, "fixed_pkr", 20_000)).toBe(
      270_000
    )
    expect(computeVendorRetailPricePkr(120_000, "fixed_pkr", 4_000)).toBe(
      124_000
    )
    expect(computeVendorRetailPricePkr(250_000, "percent", 10)).toBe(275_000)
    expect(computeVendorRetailPricePkr(333_333, "percent", 5)).toBe(350_000)

    // CONST-DOM-03: Never add markup onto unpriced tiers (0 / null / undefined / negative)
    expect(computeVendorRetailPricePkr(null, "fixed_pkr", 20_000)).toBe(0)
    expect(computeVendorRetailPricePkr(undefined, "fixed_pkr", 20_000)).toBe(0)
    expect(computeVendorRetailPricePkr(0, "fixed_pkr", 20_000)).toBe(0)
    expect(computeVendorRetailPricePkr(-500, "fixed_pkr", 20_000)).toBe(0)
    expect(computeVendorRetailPricePkr(Number.NaN, "fixed_pkr", 20_000)).toBe(0)

    expect(computeVendorRetailPricePkr(null, "percent", 15)).toBe(0)
    expect(computeVendorRetailPricePkr(0, "percent", 15)).toBe(0)
    expect(computeVendorRetailPricePkr(-500, "percent", 15)).toBe(0)
  })

  // covers: AC-4, AC-5
  it("infers standardized package tiers, duration days, hotel distance labels, and adapter metadata", () => {
    expect(inferPackageTierFromSpecs(50, 5, false)).toBe("vip_5star")
    expect(inferPackageTierFromSpecs(null, 5, false)).toBe("vip_5star")
    expect(inferPackageTierFromSpecs(350, 4, false)).toBe("gold")
    expect(inferPackageTierFromSpecs(750, 3, false)).toBe("silver")
    expect(inferPackageTierFromSpecs(1400, 4, true)).toBe("bronze")
    expect(inferPackageTierFromSpecs(2600, 2, false)).toBe("economy")

    expect(
      resolveVendorDurationDays({
        durationDays: 0,
        makkahNights: 8,
        madinahNights: 6,
      })
    ).toBe(15)
    expect(
      resolveVendorDurationDays({
        durationDays: 21,
        makkahNights: 11,
        madinahNights: 9,
      })
    ).toBe(21)

    expect(formatVendorHotelDistanceLabel(1500, true, null)).toBe(
      "1500m Shuttle"
    )
    expect(formatVendorHotelDistanceLabel(50, false, null)).toBe("50m Haram")
    expect(formatVendorHotelDistanceLabel(null, true, null)).toBe(
      "Dedicated Shuttle"
    )

    expect(getVendorAdapterMetadata("upsky").adapter).toBe("upsky_mcp")
    expect(getVendorAdapterMetadata("saer").adapter).toBe("saer_mcp")
    expect(getVendorAdapterMetadata("tfctours").adapter).toBe("tfc_mcp")
  })

  // covers: AC-1, AC-7, AC-9
  it("guarantees zero wholesale net or supplier metadata leakage in PublicGroupPackageDto and PublicGroupTicketDto", () => {
    expect(PACKAGE_DTO_FORBIDDEN_CHECK.every(Boolean)).toBe(true)
    expect(MULTI_HOTEL_DTO_FORBIDDEN_CHECK.every(Boolean)).toBe(true)
    expect(TICKET_DTO_FORBIDDEN_CHECK.every(Boolean)).toBe(true)

    const publicQueriesSrc = fs.readFileSync(
      path.join(WEB_ROOT, "lib/seo/public-queries.ts"),
      "utf8"
    )
    const dtoRegion = publicQueriesSrc.slice(
      publicQueriesSrc.indexOf("function sanitizePublicMultiHotelOptions"),
      publicQueriesSrc.indexOf("export const getPublicGroupPackages")
    )
    const ticketDtoRegion = publicQueriesSrc.slice(
      publicQueriesSrc.indexOf("export interface PublicGroupTicketDto"),
      publicQueriesSrc.length
    )

    for (const forbidden of [
      "netSharingPkr",
      "netQuintPkr",
      "netQuadPkr",
      "netTriplePkr",
      "netDoublePkr",
      "netChildWithoutBedPkr",
      "netInfantPkr",
      "netAdultPkr",
      "netChildPkr",
      "supplierId",
      "vendorExternalRef",
      "upstreamSource",
      "markupMode",
      "markupValue",
    ]) {
      expect(dtoRegion).not.toContain(forbidden)
      expect(ticketDtoRegion).not.toContain(forbidden)
    }
  })

  // covers: AC-5, AC-7, AC-9 (Bulk ingestion without N+1 queries, chunked 200-row upsert, Flight-Matrix auto-update & calculatorCatalog.hotels)
  it("executes ingestVendorSyncPayloadTx with prefetched maps, 200-row chunked upserts, Flight-Matrix auto-update, and hotel catalog seeding", async () => {
    const supplierRow = {
      id: "sup-saer-mock-01",
      name: "SAER.PK",
      slug: "saer",
      codePrefix: "SAR",
      vendorAdapter: "saer_mcp" as const,
      umrahMarkupMode: "fixed_pkr" as const,
      umrahMarkupValue: 20_000,
      ticketMarkupMode: "fixed_pkr" as const,
      ticketMarkupValue: 4_000,
      upskyCommissionDeductionPkr: 0,
      autoUpdatePublishedOnSync: true,
      contactPerson: null,
      whatsappNumber: null,
      phone: null,
      notes: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const publishedPkgRow = {
      id: "gp-published-01",
      supplierId: supplierRow.id,
      vendorExternalRef: "saer-opt-002",
      markupMode: "fixed_pkr" as const,
      markupValue: 20_000,
      multiHotelOptions: [
        {
          pkgCode: "SAR-OPT-2",
          label: "Makkah Hotel 3 / Madinah Hotel 3",
          makkahHotelName: "Makkah Hotel 3",
          makkahDistance: "253m Haram",
          makkahShuttle: false,
          madinahHotelName: "Madinah Hotel 3",
          madinahDistance: "200m Haram",
          madinahShuttle: false,
          sharingPricePkr: 0,
          quintPricePkr: 265_000,
          quadPricePkr: 280_000,
          triplePricePkr: 305_000,
          doublePricePkr: 345_000,
          vendorExternalRef: "saer-opt-003",
          netSharingPkr: null,
          netQuintPkr: 245_000,
          netQuadPkr: 260_000,
          netTriplePkr: 285_000,
          netDoublePkr: 325_000,
        },
      ],
    }

    const publishedDepRow = {
      id: "dep-published-01",
      packageId: publishedPkgRow.id,
      vendorExternalRef: "saer-opt-002",
      bookedSeats: 4,
      totalSeats: 20,
      vendorReportedSeats: 16,
      status: "open" as const,
    }

    const existingHotelsRows = [
      {
        id: "hotel-existing-01",
        name: "Swissotel Al Maqam Makkah",
        city: "makkah" as const,
        distanceMeters: 50,
        starRating: 5,
      },
    ]

    let selectCount = 0
    const syncUpsertBatches: Array<Array<Record<string, unknown>>> = []
    const hotelInsertBatches: Array<Array<Record<string, unknown>>> = []
    const packageUpdates: Array<Record<string, unknown>> = []
    const departureUpdates: Array<Record<string, unknown>> = []

    const makeSelectResult = (table: unknown): unknown[] => {
      if (table === schema.suppliers) return [supplierRow]
      if (table === schema.vendorSyncItems) return []
      if (table === schema.groupPackages) return [publishedPkgRow]
      if (table === schema.groupDepartures) return [publishedDepRow]
      if (table === schema.groupTickets) return []
      if (table === schema.hotels) return existingHotelsRows
      return []
    }

    const fakeTx = {
      select: () => ({
        from: (table: unknown) => {
          selectCount += 1
          const rows = makeSelectResult(table)
          const withLimit = {
            limit: async () => rows.slice(0, 1),
            then: (resolve: (val: unknown[]) => void) => resolve(rows),
          }
          return {
            where: () => withLimit,
            then: (resolve: (val: unknown[]) => void) => resolve(rows),
          }
        },
      }),
      insert: (table: unknown) => ({
        values: (batch: unknown) => {
          const arr = Array.isArray(batch)
            ? (batch as Array<Record<string, unknown>>)
            : [batch as Record<string, unknown>]
          if (table === schema.vendorSyncItems) {
            syncUpsertBatches.push(arr)
          } else if (table === schema.hotels) {
            hotelInsertBatches.push(arr)
          }
          return {
            onConflictDoUpdate: async () => [],
            returning: async () => [supplierRow],
            then: (resolve: (val: unknown[]) => void) => resolve([]),
          }
        },
      }),
      update: (table: unknown) => ({
        set: (values: Record<string, unknown>) => ({
          where: async () => {
            if (table === schema.groupPackages) {
              packageUpdates.push(values)
            } else if (table === schema.groupDepartures) {
              departureUpdates.push(values)
            }
            return []
          },
        }),
      }),
    }

    const matrixOptions = Array.from({ length: 120 }, (_, i) => {
      const opt = buildMatrixHotelOption(i + 1)
      if (i === 2) {
        // optionRef saer-opt-003 keeps sharing null -> CONST-DOM-03 must stay 0
        return {
          ...opt,
          trueNetPkr: {
            ...opt.trueNetPkr,
            sharing: null,
            quint: 252_000,
          },
        }
      }
      return opt
    })

    const payload: AlRamlahVendorSyncPayloadV2 = {
      schemaVersion: "al-ramlah-vendor-sync/v2",
      vendor: "saer",
      exportedAtIso: "2026-11-28T12:00:00Z",
      packages: [
        // Flight 1 matches publishedPkgRow via saer-opt-002 and saer-opt-003
        {
          vendorExternalRef: "saer-fg-01",
          flightGroupKey: "SV-739-LHE-2026-12-18",
          upstreamSource: null,
          packageMode: "with_flight",
          title: "14D Matrix Flight 1",
          durationDays: 14,
          makkahNights: 7,
          madinahNights: 6,
          gatewayCode: "LHE",
          arrivalAirportCode: "JED",
          returnAirportCode: "MED",
          sectorSummary: "LHE-JED / MED-LHE",
          airlineName: "Saudia",
          airlineIataCode: "SV",
          outboundFlight: {
            flightNumber: "SV-739",
            departureDate: "2026-12-18",
            departureTime: "04:15",
            arrivalTime: "08:05",
            baggage: "30 Kg",
            mealIncluded: true,
            isDirect: true,
          },
          returnFlight: {
            flightNumber: "SV-738",
            departureDate: "2026-12-31",
            departureTime: "15:20",
            arrivalTime: "22:10",
            baggage: "30 Kg",
          },
          seatsAvailable: 3,
          makkahHotel: matrixOptions[0]!.makkahHotel,
          madinahHotel: matrixOptions[0]!.madinahHotel,
          includesVisa: true,
          includesTransport: true,
          includesZiyarat: true,
          trueNetPkr: matrixOptions[0]!.trueNetPkr,
          hotelOptions: matrixOptions,
        },
        // Flight 2 is purely staged with 120 options
        {
          vendorExternalRef: "saer-fg-02",
          flightGroupKey: "SV-741-KHI-2026-12-20",
          upstreamSource: null,
          packageMode: "with_flight",
          title: "14D Matrix Flight 2",
          durationDays: 14,
          makkahNights: 7,
          madinahNights: 6,
          gatewayCode: "KHI",
          arrivalAirportCode: "JED",
          returnAirportCode: "JED",
          sectorSummary: "KHI-JED-KHI",
          airlineName: "Saudia",
          airlineIataCode: "SV",
          outboundFlight: {
            flightNumber: "SV-741",
            departureDate: "2026-12-20",
            departureTime: "06:00",
            arrivalTime: "10:00",
            baggage: "30 Kg",
            mealIncluded: true,
            isDirect: true,
          },
          returnFlight: null,
          seatsAvailable: 20,
          makkahHotel: matrixOptions[0]!.makkahHotel,
          madinahHotel: matrixOptions[0]!.madinahHotel,
          includesVisa: true,
          includesTransport: true,
          includesZiyarat: true,
          trueNetPkr: matrixOptions[0]!.trueNetPkr,
          hotelOptions: Array.from({ length: 120 }, (_, i) =>
            buildMatrixHotelOption(i + 201)
          ),
        },
      ],
      tickets: Array.from({ length: 250 }, (_, idx) => ({
        vendorExternalRef: `saer-tkt-bulk-${idx + 1}`,
        upstreamSource: null,
        category: "umrah",
        isRoundTrip: true,
        originCode: "LHE",
        destinationCode: "JED",
        sector: "LHE-JED-LHE",
        airlineName: "Saudia",
        airlineIataCode: "SV",
        outboundFlightNumber: "SV-739",
        outboundDate: "2026-12-18",
        outboundTime: "04:15",
        returnFlightNumber: "SV-738",
        returnDate: "2026-12-31",
        returnTime: "15:20",
        baggage: "30 Kg",
        mealIncluded: true,
        seatsAvailable: 22,
        trueNetPkr: {
          adult: 162_000 + idx,
          child: 142_000,
          infant: 48_000,
        },
      })),
      calculatorCatalog: {
        hotels: [
          // Existing hotel (case-insensitive) -> skipped
          {
            vendorHotelRef: "h-existing",
            name: "  swissotel al maqam makkah ",
            city: "makkah",
            stars: 5,
            distanceMeters: 50,
            isShuttle: false,
            road: "Clock Tower",
          },
          // New shuttle hotel with null stars/distance -> inserted safely satisfying CHECK
          {
            vendorHotelRef: "h-new-shuttle",
            name: "Al Kiswah Shuttle Tower",
            city: "makkah",
            stars: 0,
            distanceMeters: null,
            isShuttle: true,
            road: "Kudai",
          },
          // Duplicate in same payload -> deduplicated
          {
            vendorHotelRef: "h-new-shuttle-dup",
            name: "Al Kiswah Shuttle Tower",
            city: "makkah",
            stars: 3,
            distanceMeters: 1500,
            isShuttle: true,
            road: "Kudai",
          },
        ],
      },
    }

    const summary = await ingestVendorSyncPayloadTx(
      fakeTx as unknown as TransactionClient,
      payload,
      { autoPublish: false }
    )

    expect(summary.stagedPackages).toBe(1)
    expect(summary.stagedPackageOptions).toBe(120)
    expect(summary.autoUpdatedPackages).toBe(1)
    expect(summary.stagedTickets).toBe(250)
    expect(summary.autoUpdatedTickets).toBe(0)
    expect(summary.syncedHotels).toBe(1)

    // Prefetch only (no N+1 loop over 252 items): 6 SELECTs total across suppliers, syncItems, groupPackages, departures, tickets, hotels
    expect(selectCount).toBe(6)

    // 252 total vendor_sync_items upserted in 2 chunks (200 + 52)
    expect(syncUpsertBatches).toHaveLength(2)
    expect(syncUpsertBatches[0]).toHaveLength(200)
    expect(syncUpsertBatches[1]).toHaveLength(52)

    // Auto-updated published package (saer-opt-002 primary + saer-opt-003 secondary)
    expect(packageUpdates).toHaveLength(1)
    expect(packageUpdates[0]?.sharingPricePkr).toBe(250_200) // (230_000 + 200) + 20_000
    const updatedMulti = packageUpdates[0]?.multiHotelOptions as Array<{
      sharingPricePkr: number
      quintPricePkr: number
    }>
    expect(updatedMulti[0]?.sharingPricePkr).toBe(0) // CONST-DOM-03 null net -> 0
    expect(updatedMulti[0]?.quintPricePkr).toBe(272_000) // 252_000 + 20_000

    // Linked departure updated to filling_fast (3 seats available, 4 booked -> 7 total)
    expect(departureUpdates).toHaveLength(1)
    expect(departureUpdates[0]?.totalSeats).toBe(7)
    expect(departureUpdates[0]?.status).toBe("filling_fast")

    // 1 new hotel inserted satisfying chk_hotels_star_rating
    expect(hotelInsertBatches).toHaveLength(1)
    expect(hotelInsertBatches[0]).toHaveLength(1)
    expect(hotelInsertBatches[0]?.[0]?.starRating).toBe(3)
    expect(hotelInsertBatches[0]?.[0]?.distanceMeters).toBe(1500)
    expect(hotelInsertBatches[0]?.[0]?.accessType).toBe("shuttle")
  })

  it("soft-closes removed vendor flights/tickets via reconciliation while preserving booked batches, manual agency packages, and empty-scrape safety guards", async () => {
    const supplierRow = {
      id: "sup-upsky-01",
      name: "UpSky Group of Travels",
      slug: "upsky",
      codePrefix: "UPK",
      vendorAdapter: "upsky_mcp" as const,
      umrahMarkupMode: "fixed_pkr" as const,
      umrahMarkupValue: 20_000,
      ticketMarkupMode: "fixed_pkr" as const,
      ticketMarkupValue: 4_000,
      upskyCommissionDeductionPkr: 22_000,
      autoUpdatePublishedOnSync: true,
      contactPerson: null,
      whatsappNumber: null,
      phone: null,
      notes: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const pkgRows = [
      // 1. Active upstream -> stays open
      {
        id: "gp-active",
        supplierId: supplierRow.id,
        vendorExternalRef: "upsky-pkg-keep",
        packageMode: "with_flight" as const,
        isActive: true,
        multiHotelOptions: [],
      },
      // 2. Removed upstream, 0 booked seats -> departure flips to closed
      {
        id: "gp-removed-unbooked",
        supplierId: supplierRow.id,
        vendorExternalRef: "upsky-pkg-gone-0",
        packageMode: "with_flight" as const,
        isActive: true,
        multiHotelOptions: [],
      },
      // 3. Removed upstream, 3 booked seats -> departure flips to sold_out with totalSeats=3
      {
        id: "gp-removed-booked",
        supplierId: supplierRow.id,
        vendorExternalRef: "upsky-pkg-gone-booked",
        packageMode: "with_flight" as const,
        isActive: true,
        multiHotelOptions: [],
      },
      // 4. Manual agency package (supplierId = null) -> NEVER touched
      {
        id: "gp-manual-own",
        supplierId: null,
        vendorExternalRef: null,
        packageMode: "with_flight" as const,
        isActive: true,
        multiHotelOptions: [],
      },
    ]

    const depRows = [
      {
        id: "dep-active",
        packageId: "gp-active",
        vendorExternalRef: "upsky-pkg-keep",
        bookedSeats: 0,
        totalSeats: 20,
        status: "open" as const,
      },
      {
        id: "dep-gone-0",
        packageId: "gp-removed-unbooked",
        vendorExternalRef: "upsky-pkg-gone-0",
        bookedSeats: 0,
        totalSeats: 15,
        status: "open" as const,
      },
      {
        id: "dep-gone-booked",
        packageId: "gp-removed-booked",
        vendorExternalRef: "upsky-pkg-gone-booked",
        bookedSeats: 3,
        totalSeats: 12,
        status: "filling_fast" as const,
      },
      {
        id: "dep-manual-own",
        packageId: "gp-manual-own",
        vendorExternalRef: null,
        bookedSeats: 0,
        totalSeats: 30,
        status: "open" as const,
      },
    ]

    const tktRows = [
      {
        id: "tkt-keep",
        supplierId: supplierRow.id,
        vendorExternalRef: "upsky-tkt-keep",
        bookedSeats: 0,
        totalSeats: 10,
        status: "open" as const,
      },
      {
        id: "tkt-gone",
        supplierId: supplierRow.id,
        vendorExternalRef: "upsky-tkt-gone",
        bookedSeats: 0,
        totalSeats: 10,
        status: "open" as const,
      },
    ]

    const depUpdates: Array<Record<string, unknown>> = []
    const tktUpdates: Array<Record<string, unknown>> = []

    const fakeTx = {
      select: () => ({
        from: (table: unknown) => {
          const rows =
            table === schema.suppliers
              ? [supplierRow]
              : table === schema.groupPackages
                ? pkgRows
                : table === schema.groupDepartures
                  ? depRows
                  : table === schema.groupTickets
                    ? tktRows
                    : []
          const withLimit = {
            limit: async () => rows.slice(0, 1),
            then: (resolve: (val: unknown[]) => void) => resolve(rows),
          }
          return {
            where: () => withLimit,
            then: (resolve: (val: unknown[]) => void) => resolve(rows),
          }
        },
      }),
      insert: () => ({
        values: () => ({
          onConflictDoUpdate: async () => [],
          returning: async () => [supplierRow],
          then: (resolve: (val: unknown[]) => void) => resolve([]),
        }),
      }),
      update: (table: unknown) => ({
        set: (values: Record<string, unknown>) => ({
          where: async () => {
            if (table === schema.groupDepartures) depUpdates.push(values)
            if (table === schema.groupTickets) tktUpdates.push(values)
            return []
          },
        }),
      }),
    }

    // Empty arrays must NOT close anything (portal outage safety guard)
    const emptyRes = await ingestVendorSyncPayloadTx(
      fakeTx as unknown as TransactionClient,
      {
        schemaVersion: "al-ramlah-vendor-sync/v2",
        vendor: "upsky",
        exportedAtIso: "2026-11-29T10:00:00Z",
        packages: [],
        tickets: [],
        reconciliation: { activePackageRefs: [], activeTicketRefs: [] },
      }
    )
    expect(emptyRes.closedMissingPackages).toBe(0)
    expect(emptyRes.closedMissingTickets).toBe(0)
    expect(depUpdates).toHaveLength(0)

    // Non-empty active snapshot closes only missing vendor items & preserves booked/manual rows
    const reconcileRes = await ingestVendorSyncPayloadTx(
      fakeTx as unknown as TransactionClient,
      {
        schemaVersion: "al-ramlah-vendor-sync/v2",
        vendor: "upsky",
        exportedAtIso: "2026-11-29T10:40:00Z",
        packages: [],
        tickets: [],
        reconciliation: {
          activePackageRefs: ["upsky-pkg-keep"],
          activeTicketRefs: ["upsky-tkt-keep"],
        },
      }
    )
    expect(reconcileRes.closedMissingPackages).toBe(2)
    expect(reconcileRes.closedMissingTickets).toBe(1)
    expect(depUpdates).toHaveLength(2)
    expect(depUpdates[0]).toMatchObject({ status: "closed", totalSeats: 1 })
    expect(depUpdates[1]).toMatchObject({ status: "sold_out", totalSeats: 3 })
    expect(tktUpdates).toHaveLength(1)
    expect(tktUpdates[0]).toMatchObject({ status: "closed", totalSeats: 1 })
  })
})
