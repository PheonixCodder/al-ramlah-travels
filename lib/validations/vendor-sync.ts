import { z } from "zod"
import { isValidIsoCalendarDate } from "../domain/date-chaining"
import { groupTicketSchema, type GroupTicketInput } from "./catalog"

export { groupTicketSchema, type GroupTicketInput }

const isoCalendarDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format: YYYY-MM-DD")
  .refine(
    isValidIsoCalendarDate,
    "Must be a real Gregorian calendar date (YYYY-MM-DD)"
  )

const nullableNonNegativeNetPkrSchema = z
  .number()
  .finite()
  .min(0)
  .max(500_000_000)
  .nullable()

export const alRamlahVendorSyncHotelV2Schema = z.object({
  name: z.string().trim().min(1).max(200),
  stars: z.number().finite().min(0).max(7).nullable(),
  distanceMeters: z.number().int().min(0).max(100_000).nullable(),
  isShuttle: z.boolean(),
  road: z.string().trim().max(160).nullable().optional().default(null),
})

export const alRamlahVendorSyncHotelOptionV2Schema = z.object({
  optionRef: z.string().trim().min(1).max(160),
  title: z.string().trim().min(1).max(240),
  makkahNights: z.number().int().min(0).max(90),
  madinahNights: z.number().int().min(0).max(90),
  makkahHotel: alRamlahVendorSyncHotelV2Schema,
  madinahHotel: alRamlahVendorSyncHotelV2Schema.nullable(),
  trueNetPkr: z.object({
    sharing: nullableNonNegativeNetPkrSchema,
    quint: nullableNonNegativeNetPkrSchema,
    quad: nullableNonNegativeNetPkrSchema,
    triple: nullableNonNegativeNetPkrSchema,
    double: nullableNonNegativeNetPkrSchema,
    childWithoutBed: nullableNonNegativeNetPkrSchema,
    infant: nullableNonNegativeNetPkrSchema,
  }),
})

export const alRamlahVendorSyncOutboundFlightV2Schema = z.object({
  flightNumber: z.string().trim().min(1).max(32),
  departureDate: isoCalendarDateSchema,
  departureTime: z.string().trim().max(32).nullable(),
  arrivalTime: z.string().trim().max(32).nullable(),
  baggage: z.string().trim().max(160).nullable(),
  mealIncluded: z
    .boolean()
    .nullable()
    .transform((v) => Boolean(v)),
  isDirect: z.boolean(),
})

export const alRamlahVendorSyncReturnFlightV2Schema = z.object({
  flightNumber: z.string().trim().min(1).max(32),
  departureDate: isoCalendarDateSchema,
  departureTime: z.string().trim().max(32).nullable(),
  arrivalTime: z.string().trim().max(32).nullable(),
  baggage: z.string().trim().max(160).nullable(),
})

export const alRamlahVendorSyncPackageV2Schema = z.object({
  vendorExternalRef: z.string().trim().min(1).max(160),
  flightGroupKey: z.string().trim().min(1).max(160),
  upstreamSource: z.string().trim().max(64).nullable().optional().default(null),
  packageMode: z.enum(["with_flight", "land_only"]),
  title: z.string().trim().min(1).max(240),
  durationDays: z.number().int().min(0).max(120),
  makkahNights: z.number().int().min(0).max(90),
  madinahNights: z.number().int().min(0).max(90),
  gatewayCode: z.string().trim().min(2).max(8).toUpperCase(),
  arrivalAirportCode: z.string().trim().min(2).max(8).toUpperCase(),
  returnAirportCode: z.string().trim().max(8).toUpperCase().nullable(),
  sectorSummary: z.string().trim().max(120),
  airlineName: z.string().trim().min(1).max(120),
  airlineIataCode: z.string().trim().max(4).toUpperCase().nullable(),
  outboundFlight: alRamlahVendorSyncOutboundFlightV2Schema.nullable(),
  returnFlight: alRamlahVendorSyncReturnFlightV2Schema.nullable(),
  seatsAvailable: z.number().int().min(0).max(2000),
  makkahHotel: alRamlahVendorSyncHotelV2Schema,
  madinahHotel: alRamlahVendorSyncHotelV2Schema.nullable(),
  includesVisa: z.boolean(),
  includesTransport: z.boolean(),
  includesZiyarat: z.boolean(),
  trueNetPkr: z.object({
    sharing: nullableNonNegativeNetPkrSchema,
    quint: nullableNonNegativeNetPkrSchema,
    quad: nullableNonNegativeNetPkrSchema,
    triple: nullableNonNegativeNetPkrSchema,
    double: nullableNonNegativeNetPkrSchema,
    childWithoutBed: nullableNonNegativeNetPkrSchema,
    infant: nullableNonNegativeNetPkrSchema,
  }),
  hotelOptions: z
    .array(alRamlahVendorSyncHotelOptionV2Schema)
    .max(2000)
    .optional(),
})

export const alRamlahVendorSyncTicketV2Schema = z
  .object({
    vendorExternalRef: z.string().trim().min(1).max(160),
    upstreamSource: z
      .string()
      .trim()
      .max(64)
      .nullable()
      .optional()
      .default(null),
    category: z.enum([
      "umrah",
      "ksa_one_way",
      "uae_one_way",
      "gulf_other",
      "uk_other",
    ]),
    isRoundTrip: z.boolean(),
    originCode: z.string().trim().min(2).max(8).toUpperCase(),
    destinationCode: z.string().trim().min(2).max(8).toUpperCase(),
    sector: z.string().trim().min(3).max(64),
    airlineName: z.string().trim().min(1).max(120),
    airlineIataCode: z.string().trim().max(4).toUpperCase().nullable(),
    outboundFlightNumber: z.string().trim().min(1).max(32),
    outboundDate: isoCalendarDateSchema,
    outboundTime: z.string().trim().max(16).nullable(),
    returnFlightNumber: z.string().trim().max(32).nullable(),
    returnDate: isoCalendarDateSchema.nullable(),
    returnTime: z.string().trim().max(16).nullable(),
    baggage: z.string().trim().max(160).nullable(),
    mealIncluded: z.boolean(),
    seatsAvailable: z.number().int().min(0).max(2000),
    trueNetPkr: z.object({
      adult: z.number().finite().positive().max(500_000_000),
      child: nullableNonNegativeNetPkrSchema,
      infant: nullableNonNegativeNetPkrSchema,
    }),
  })
  .superRefine((data, ctx) => {
    if (data.returnDate && data.returnDate < data.outboundDate) {
      ctx.addIssue({
        code: "custom",
        path: ["returnDate"],
        message: `returnDate (${data.returnDate}) must be on or after outboundDate (${data.outboundDate})`,
      })
    }
  })

export const alRamlahVendorSyncCalculatorCatalogV2Schema = z.object({
  hotels: z
    .array(
      z.object({
        vendorHotelRef: z.string().trim().min(1).max(160),
        name: z.string().trim().min(1).max(200),
        city: z.enum(["makkah", "madinah"]),
        stars: z.number().finite().min(0).max(7).nullable(),
        distanceMeters: z.number().int().min(0).max(100_000).nullable(),
        isShuttle: z.boolean(),
        road: z.string().trim().max(160).nullable().optional().default(null),
        sharingNetNightlyPkr: nullableNonNegativeNetPkrSchema.optional(),
        privateRoomNetNightlyPkr: nullableNonNegativeNetPkrSchema.optional(),
      })
    )
    .max(1000)
    .optional(),
  visas: z
    .array(
      z.object({
        vendorVisaRef: z.string().trim().min(1).max(160),
        title: z.string().trim().min(1).max(200),
        includesTransport: z.boolean(),
        adultNetPkr: z.number().finite().positive().max(500_000_000),
        childNetPkr: nullableNonNegativeNetPkrSchema,
        infantNetPkr: nullableNonNegativeNetPkrSchema,
      })
    )
    .max(100)
    .optional(),
  transports: z
    .array(
      z.object({
        vendorTransportRef: z.string().trim().min(1).max(160),
        vehicle: z.string().trim().min(1).max(160),
        route: z.string().trim().min(1).max(240),
        netPkr: z.number().finite().positive().max(500_000_000),
      })
    )
    .max(500)
    .optional(),
})

export const alRamlahVendorSyncPayloadV2Schema = z.object({
  schemaVersion: z.literal("al-ramlah-vendor-sync/v2"),
  vendor: z.enum(["upsky", "saer", "tfctours"]),
  exportedAtIso: z.string().trim().min(1),
  portalMeta: z
    .object({
      portalMarkupStrippedPkr: z.number().finite().optional(),
      upskyCommissionAppliedPkr: z.number().finite().optional(),
    })
    .optional(),
  packages: z.array(alRamlahVendorSyncPackageV2Schema).max(5000).default([]),
  tickets: z.array(alRamlahVendorSyncTicketV2Schema).max(5000).default([]),
  calculatorCatalog: alRamlahVendorSyncCalculatorCatalogV2Schema.optional(),
  reconciliation: z
    .object({
      activePackageRefs: z
        .array(z.string().trim().min(1).max(160))
        .max(10_000)
        .optional(),
      activeTicketRefs: z
        .array(z.string().trim().min(1).max(160))
        .max(20_000)
        .optional(),
    })
    .optional(),
})

export const curateAndPublishStagedFlightGroupSchema = z.object({
  syncItemIds: z
    .array(z.string().uuid("Invalid vendor sync item ID"))
    .min(1, "Select at least one staged hotel option to publish")
    .max(50, "Cannot bundle more than 50 hotel options in one group package"),
  primarySyncItemId: z.string().uuid().optional(),
  selectedOptionRefs: z
    .array(z.string().trim().min(1).max(160))
    .max(50, "Cannot bundle more than 50 hotel options in one group package")
    .optional(),
  primaryOptionRef: z.string().trim().min(1).max(160).optional(),
  title: z.string().trim().min(2).max(200).optional(),
  tier: z.enum(["economy", "bronze", "silver", "gold", "vip_5star"]).optional(),
  markupMode: z.enum(["fixed_pkr", "percent"]).optional(),
  markupValue: z.number().int().min(0).max(50_000_000).optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  totalSeatsOverride: z.number().int().min(1).max(1000).optional(),
})

export const publishStagedGroupTicketsSchema = z.object({
  syncItemIds: z
    .array(z.string().uuid("Invalid vendor sync item ID"))
    .min(1, "Select at least one staged ticket to publish")
    .max(500),
  markupMode: z.enum(["fixed_pkr", "percent"]).optional(),
  markupValue: z.number().int().min(0).max(50_000_000).optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
})

export const dismissVendorSyncItemsSchema = z.object({
  syncItemIds: z
    .array(z.string().uuid("Invalid vendor sync item ID"))
    .min(1, "Select at least one item to dismiss")
    .max(1000),
})

export type AlRamlahVendorSyncHotelV2 = z.infer<
  typeof alRamlahVendorSyncHotelV2Schema
>
export type AlRamlahVendorSyncHotelOptionV2 = z.infer<
  typeof alRamlahVendorSyncHotelOptionV2Schema
>
export type AlRamlahVendorSyncPackageV2 = z.infer<
  typeof alRamlahVendorSyncPackageV2Schema
>
export type AlRamlahVendorSyncTicketV2 = z.infer<
  typeof alRamlahVendorSyncTicketV2Schema
>
export type AlRamlahVendorSyncCalculatorCatalogV2 = z.infer<
  typeof alRamlahVendorSyncCalculatorCatalogV2Schema
>
export type AlRamlahVendorSyncPayloadV2 = z.infer<
  typeof alRamlahVendorSyncPayloadV2Schema
>
export type CurateAndPublishStagedFlightGroupInput = z.infer<
  typeof curateAndPublishStagedFlightGroupSchema
>
export type PublishStagedGroupTicketsInput = z.infer<
  typeof publishStagedGroupTicketsSchema
>
export type DismissVendorSyncItemsInput = z.infer<
  typeof dismissVendorSyncItemsSchema
>
