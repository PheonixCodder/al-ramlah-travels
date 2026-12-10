import { relations, sql } from "drizzle-orm"
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"
import { applications } from "./applications"
import { cityNameEnum, hotels } from "./catalog"
import { groupDepartures, groupPackages, groupTickets } from "./packages"
import { markupModeEnum, type MarkupMode } from "./shared-enums"

export { markupModeEnum, type MarkupMode }

// ==========================================
// 1. SUPPLIER & VENDOR SYNC ENUMS (`OD-12`)
// ==========================================

export const vendorAdapterEnum = pgEnum("vendor_adapter", [
  "manual",
  "upsky_mcp",
  "saer_mcp",
  "tfc_mcp",
  "jinnah_mcp",
])

export const vendorSyncKindEnum = pgEnum("vendor_sync_kind", [
  "umrah_package",
  "group_ticket",
])

export const vendorSyncStatusEnum = pgEnum("vendor_sync_status", [
  "staged",
  "published",
  "dismissed",
  "removed_upstream",
])

export const vendorCatalogRateKindEnum = pgEnum("vendor_catalog_rate_kind", [
  "hotel_nightly",
  "umrah_visa",
  "transport_route",
])

export type VendorAdapter = (typeof vendorAdapterEnum.enumValues)[number]
export type VendorSyncKind = (typeof vendorSyncKindEnum.enumValues)[number]
export type VendorSyncStatus = (typeof vendorSyncStatusEnum.enumValues)[number]
export type VendorCatalogRateKind =
  (typeof vendorCatalogRateKindEnum.enumValues)[number]

// ==========================================
// 2. B2B SUPPLIERS & VENDOR MARKUP RULES
// ==========================================

export const suppliers = pgTable(
  "suppliers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: varchar("slug", { length: 64 }).notNull().unique(),
    codePrefix: varchar("code_prefix", { length: 12 }).notNull(),
    vendorAdapter: vendorAdapterEnum("vendor_adapter")
      .notNull()
      .default("manual"),
    umrahMarkupMode: markupModeEnum("umrah_markup_mode")
      .notNull()
      .default("fixed_pkr"),
    umrahMarkupValue: integer("umrah_markup_value").notNull().default(20000),
    ticketMarkupMode: markupModeEnum("ticket_markup_mode")
      .notNull()
      .default("fixed_pkr"),
    ticketMarkupValue: integer("ticket_markup_value").notNull().default(4000),
    commissionDeductionPkr: integer("commission_deduction_pkr")
      .notNull()
      .default(0),
    autoUpdatePublishedOnSync: boolean("auto_update_published_on_sync")
      .notNull()
      .default(true),
    contactPerson: text("contact_person"),
    whatsappNumber: varchar("whatsapp_number", { length: 32 }),
    phone: varchar("phone", { length: 32 }),
    notes: text("notes"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("idx_supplier_active").on(table.isActive),
    uniqueIndex("uq_suppliers_vendor_adapter_non_manual")
      .on(table.vendorAdapter)
      .where(sql`${table.vendorAdapter} <> 'manual'`),
    check(
      "chk_suppliers_markups_non_negative",
      sql`${table.umrahMarkupValue} >= 0 AND ${table.ticketMarkupValue} >= 0 AND ${table.commissionDeductionPkr} >= 0`
    ),
  ]
)

// ==========================================
// 3. STAGED VENDOR SYNC ITEMS (`Spec 0032`)
// ==========================================

export const vendorSyncItems = pgTable(
  "vendor_sync_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "restrict" }),
    itemKind: vendorSyncKindEnum("item_kind").notNull(),
    vendorExternalRef: varchar("vendor_external_ref", {
      length: 160,
    }).notNull(),
    flightGroupKey: varchar("flight_group_key", { length: 160 }),
    upstreamSource: varchar("upstream_source", { length: 64 }),
    payloadJson: jsonb("payload_json")
      .$type<Record<string, unknown>>()
      .notNull(),
    status: vendorSyncStatusEnum("status").notNull().default("staged"),
    publishedPackageId: uuid("published_package_id").references(
      () => groupPackages.id,
      { onDelete: "set null" }
    ),
    publishedDepartureId: uuid("published_departure_id").references(
      () => groupDepartures.id,
      { onDelete: "set null" }
    ),
    publishedTicketId: uuid("published_ticket_id").references(
      () => groupTickets.id,
      { onDelete: "set null" }
    ),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("uq_vendor_sync_supplier_ref").on(
      table.supplierId,
      table.vendorExternalRef
    ),
    index("idx_vendor_sync_status_kind_group").on(
      table.status,
      table.itemKind,
      table.flightGroupKey
    ),
    index("idx_vsi_published_pkg").on(table.publishedPackageId),
    index("idx_vsi_published_tkt").on(table.publishedTicketId),
  ]
)

// ==========================================
// 4. CANONICAL HOTEL ALIASES & VENDOR CATALOG RATES (`Spec 0046`)
// ==========================================
// Note: `hotelAliases` lives alongside `vendorCatalogRates` here (and is
// re-exported from `@/db/schema`) because `catalog.ts` owns enums like
// `cityNameEnum` that `applications.ts`, `packages.ts`, and `suppliers.ts`
// invoke synchronously at module load time; keeping `catalog.ts` free of
// runtime imports from `./suppliers` avoids ESM circular TDZ crashes.

export const hotelAliases = pgTable(
  "hotel_aliases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    hotelId: uuid("hotel_id")
      .notNull()
      .references(() => hotels.id, { onDelete: "cascade" }),
    city: cityNameEnum("city").notNull(),
    aliasName: text("alias_name").notNull(),
    normalizedAlias: varchar("normalized_alias", { length: 160 }).notNull(),
    supplierId: uuid("supplier_id").references(() => suppliers.id, {
      onDelete: "set null",
    }),
    vendorHotelRef: varchar("vendor_hotel_ref", { length: 160 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_hotel_aliases_city_normalized").on(
      table.city,
      table.normalizedAlias
    ),
    index("idx_hotel_aliases_hotel").on(table.hotelId),
    index("idx_hotel_aliases_supplier_ref").on(
      table.supplierId,
      table.vendorHotelRef
    ),
  ]
)

export const vendorCatalogRates = pgTable(
  "vendor_catalog_rates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "restrict" }),
    rateKind: vendorCatalogRateKindEnum("rate_kind").notNull(),
    vendorRef: varchar("vendor_ref", { length: 160 }).notNull(),
    hotelId: uuid("hotel_id").references(() => hotels.id, {
      onDelete: "set null",
    }),
    city: cityNameEnum("city"),
    title: text("title").notNull(),
    routeOrVehicle: text("route_or_vehicle"),
    primaryNetPkr: bigint("primary_net_pkr", { mode: "number" }).notNull(),
    secondaryNetPkr: bigint("secondary_net_pkr", { mode: "number" }),
    tertiaryNetPkr: bigint("tertiary_net_pkr", { mode: "number" }),
    includesTransport: boolean("includes_transport"),
    metadataJson: jsonb("metadata_json")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("uq_vendor_catalog_rates_supplier_kind_ref").on(
      table.supplierId,
      table.rateKind,
      table.vendorRef
    ),
    index("idx_vendor_catalog_rates_hotel").on(table.hotelId),
    index("idx_vendor_catalog_rates_kind_city").on(table.rateKind, table.city),
    check(
      "chk_vendor_catalog_rates_non_negative",
      sql`${table.primaryNetPkr} >= 0 AND (${table.secondaryNetPkr} IS NULL OR ${table.secondaryNetPkr} >= 0) AND (${table.tertiaryNetPkr} IS NULL OR ${table.tertiaryNetPkr} >= 0)`
    ),
  ]
)

// ==========================================
// 5. DRIZZLE RELATIONS & INFERENCES
// ==========================================

export const hotelsRelations = relations(hotels, ({ many }) => ({
  aliases: many(hotelAliases),
  catalogRates: many(vendorCatalogRates),
}))

export const hotelAliasesRelations = relations(hotelAliases, ({ one }) => ({
  hotel: one(hotels, {
    fields: [hotelAliases.hotelId],
    references: [hotels.id],
  }),
  supplier: one(suppliers, {
    fields: [hotelAliases.supplierId],
    references: [suppliers.id],
  }),
}))

export const vendorCatalogRatesRelations = relations(
  vendorCatalogRates,
  ({ one }) => ({
    supplier: one(suppliers, {
      fields: [vendorCatalogRates.supplierId],
      references: [suppliers.id],
    }),
    hotel: one(hotels, {
      fields: [vendorCatalogRates.hotelId],
      references: [hotels.id],
    }),
  })
)

export const suppliersRelations = relations(suppliers, ({ many }) => ({
  syncItems: many(vendorSyncItems),
  catalogRates: many(vendorCatalogRates),
  hotelAliases: many(hotelAliases),
  packages: many(groupPackages),
  tickets: many(groupTickets),
  applications: many(applications),
}))

export const vendorSyncItemsRelations = relations(
  vendorSyncItems,
  ({ one }) => ({
    supplier: one(suppliers, {
      fields: [vendorSyncItems.supplierId],
      references: [suppliers.id],
    }),
    publishedPackage: one(groupPackages, {
      fields: [vendorSyncItems.publishedPackageId],
      references: [groupPackages.id],
    }),
    publishedDeparture: one(groupDepartures, {
      fields: [vendorSyncItems.publishedDepartureId],
      references: [groupDepartures.id],
    }),
    publishedTicket: one(groupTickets, {
      fields: [vendorSyncItems.publishedTicketId],
      references: [groupTickets.id],
    }),
  })
)

export type Supplier = typeof suppliers.$inferSelect
export type NewSupplier = typeof suppliers.$inferInsert

export type VendorSyncItem = typeof vendorSyncItems.$inferSelect
export type NewVendorSyncItem = typeof vendorSyncItems.$inferInsert

export type HotelAlias = typeof hotelAliases.$inferSelect
export type NewHotelAlias = typeof hotelAliases.$inferInsert

export type VendorCatalogRate = typeof vendorCatalogRates.$inferSelect
export type NewVendorCatalogRate = typeof vendorCatalogRates.$inferInsert
