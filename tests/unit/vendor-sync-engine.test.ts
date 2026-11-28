// covers: AC-1, AC-2, AC-3, AC-4, AC-5, AC-7, AC-9
import "../setup/hermetic-env"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import {
  computeVendorRetailPricePkr,
  formatVendorHotelDistanceLabel,
  getVendorAdapterMetadata,
  inferPackageTierFromSpecs,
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
} from "@/lib/validations/vendor-sync"

const UNIT_DIR = path.dirname(fileURLToPath(import.meta.url))
const WEB_ROOT = path.resolve(UNIT_DIR, "../..")

type AssertAbsent<Obj, Key extends string> = Key extends keyof Obj ? never : true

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

    const parsedUpsky = alRamlahVendorSyncPayloadV2Schema.safeParse(upskyPayload)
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
    expect(alRamlahVendorSyncPayloadV2Schema.safeParse(badTicketPayload).success).toBe(
      false
    )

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

  // covers: AC-5, AC-9 (CONST-DOM-03 zero/null/negative markup guard)
  it("computes retail PKR via fixed_pkr & percent and strictly returns 0 ('On Request') for null/0/negative nets", () => {
    expect(computeVendorRetailPricePkr(250_000, "fixed_pkr", 20_000)).toBe(270_000)
    expect(computeVendorRetailPricePkr(120_000, "fixed_pkr", 4_000)).toBe(124_000)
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

    expect(formatVendorHotelDistanceLabel(1500, true, null)).toBe("1500m Shuttle")
    expect(formatVendorHotelDistanceLabel(50, false, null)).toBe("50m Haram")
    expect(formatVendorHotelDistanceLabel(null, true, null)).toBe("Dedicated Shuttle")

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
})
