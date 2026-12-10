ALTER TYPE "public"."vendor_sync_status" ADD VALUE IF NOT EXISTS 'removed_upstream';--> statement-breakpoint
DO $$
BEGIN
  CREATE TYPE "public"."inventory_closed_reason" AS ENUM ('manual_admin', 'vendor_missing', 'expired');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$
BEGIN
  CREATE TYPE "public"."vendor_catalog_rate_kind" AS ENUM ('hotel_nightly', 'umrah_visa', 'transport_route');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'suppliers'
      AND column_name = 'upsky_commission_deduction_pkr'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'suppliers'
      AND column_name = 'commission_deduction_pkr'
  ) THEN
    ALTER TABLE "suppliers" RENAME COLUMN "upsky_commission_deduction_pkr" TO "commission_deduction_pkr";
  END IF;
END $$;--> statement-breakpoint
ALTER TABLE "suppliers" ALTER COLUMN "commission_deduction_pkr" SET DEFAULT 0;--> statement-breakpoint
ALTER TABLE "suppliers" DROP CONSTRAINT IF EXISTS "chk_suppliers_markups_non_negative";--> statement-breakpoint
ALTER TABLE "suppliers" ADD CONSTRAINT "chk_suppliers_markups_non_negative" CHECK ("suppliers"."umrah_markup_value" >= 0 AND "suppliers"."ticket_markup_value" >= 0 AND "suppliers"."commission_deduction_pkr" >= 0);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "uq_suppliers_vendor_adapter_non_manual" ON "suppliers" USING btree ("vendor_adapter") WHERE "suppliers"."vendor_adapter" <> 'manual';--> statement-breakpoint
ALTER TABLE "hotels" ALTER COLUMN "star_rating" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "hotels" ALTER COLUMN "distance_meters" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "hotels" DROP CONSTRAINT IF EXISTS "chk_hotels_star_rating";--> statement-breakpoint
ALTER TABLE "hotels" ADD CONSTRAINT "chk_hotels_star_rating" CHECK (("hotels"."star_rating" IS NULL OR "hotels"."star_rating" BETWEEN 1 AND 5) AND ("hotels"."distance_meters" IS NULL OR "hotels"."distance_meters" >= 0));--> statement-breakpoint
ALTER TABLE "hotels" ADD COLUMN IF NOT EXISTS "canonical_key" varchar(160);--> statement-breakpoint
ALTER TABLE "hotels" ADD COLUMN IF NOT EXISTS "is_verified" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "hotels" ADD COLUMN IF NOT EXISTS "google_maps_url" text;--> statement-breakpoint
ALTER TABLE "hotels" ADD COLUMN IF NOT EXISTS "latitude" double precision;--> statement-breakpoint
ALTER TABLE "hotels" ADD COLUMN IF NOT EXISTS "longitude" double precision;--> statement-breakpoint
WITH base AS (
  SELECT
    "id",
    "city",
    COALESCE(
      NULLIF(btrim("canonical_key"), ''),
      left(
        COALESCE(
          NULLIF(
            btrim(
              regexp_replace(lower(COALESCE("name", '')), '[^a-z0-9]+', '-', 'g'),
              '-'
            ),
            ''
          ),
          'hotel-' || substr("id"::text, 1, 8)
        ),
        150
      )
    ) AS "raw_key"
  FROM "hotels"
),
ranked AS (
  SELECT
    "id",
    "raw_key",
    row_number() OVER (
      PARTITION BY "city", "raw_key"
      ORDER BY "id"
    ) AS "rn"
  FROM base
)
UPDATE "hotels" h
SET "canonical_key" = CASE
  WHEN r."rn" = 1 THEN r."raw_key"
  ELSE left(r."raw_key", 150) || '-' || substr(h."id"::text, 1, 8)
END
FROM ranked r
WHERE h."id" = r."id"
  AND (
    h."canonical_key" IS NULL
    OR btrim(h."canonical_key") = ''
    OR r."rn" > 1
  );--> statement-breakpoint
ALTER TABLE "hotels" ALTER COLUMN "canonical_key" SET NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "uq_hotels_city_canonical_key" ON "hotels" USING btree ("city", "canonical_key");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_hotel_verified_active" ON "hotels" USING btree ("is_verified", "is_active");--> statement-breakpoint
ALTER TABLE "hotels" DROP CONSTRAINT IF EXISTS "chk_hotels_coordinates";--> statement-breakpoint
ALTER TABLE "hotels" ADD CONSTRAINT "chk_hotels_coordinates" CHECK (("hotels"."latitude" IS NULL AND "hotels"."longitude" IS NULL) OR ("hotels"."latitude" IS NOT NULL AND "hotels"."longitude" IS NOT NULL AND "hotels"."latitude" BETWEEN -90 AND 90 AND "hotels"."longitude" BETWEEN -180 AND 180));--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "hotel_aliases" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "hotel_id" uuid NOT NULL,
  "city" "public"."city_name" NOT NULL,
  "alias_name" text NOT NULL,
  "normalized_alias" varchar(160) NOT NULL,
  "supplier_id" uuid,
  "vendor_hotel_ref" varchar(160),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'hotel_aliases'
      AND c.conname = 'hotel_aliases_hotel_id_hotels_id_fk'
  ) THEN
    ALTER TABLE "hotel_aliases"
      ADD CONSTRAINT "hotel_aliases_hotel_id_hotels_id_fk"
      FOREIGN KEY ("hotel_id") REFERENCES "public"."hotels"("id")
      ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'hotel_aliases'
      AND c.conname = 'hotel_aliases_supplier_id_suppliers_id_fk'
  ) THEN
    ALTER TABLE "hotel_aliases"
      ADD CONSTRAINT "hotel_aliases_supplier_id_suppliers_id_fk"
      FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id")
      ON DELETE set null ON UPDATE no action;
  END IF;
END $$;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "uq_hotel_aliases_city_normalized" ON "hotel_aliases" USING btree ("city", "normalized_alias");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_hotel_aliases_hotel" ON "hotel_aliases" USING btree ("hotel_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_hotel_aliases_supplier_ref" ON "hotel_aliases" USING btree ("supplier_id", "vendor_hotel_ref");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "vendor_catalog_rates" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "supplier_id" uuid NOT NULL,
  "rate_kind" "public"."vendor_catalog_rate_kind" NOT NULL,
  "vendor_ref" varchar(160) NOT NULL,
  "hotel_id" uuid,
  "city" "public"."city_name",
  "title" text NOT NULL,
  "route_or_vehicle" text,
  "primary_net_pkr" bigint NOT NULL,
  "secondary_net_pkr" bigint,
  "tertiary_net_pkr" bigint,
  "includes_transport" boolean,
  "metadata_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "last_synced_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'vendor_catalog_rates'
      AND c.conname = 'vendor_catalog_rates_supplier_id_suppliers_id_fk'
  ) THEN
    ALTER TABLE "vendor_catalog_rates"
      ADD CONSTRAINT "vendor_catalog_rates_supplier_id_suppliers_id_fk"
      FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id")
      ON DELETE restrict ON UPDATE no action;
  END IF;
END $$;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'vendor_catalog_rates'
      AND c.conname = 'vendor_catalog_rates_hotel_id_hotels_id_fk'
  ) THEN
    ALTER TABLE "vendor_catalog_rates"
      ADD CONSTRAINT "vendor_catalog_rates_hotel_id_hotels_id_fk"
      FOREIGN KEY ("hotel_id") REFERENCES "public"."hotels"("id")
      ON DELETE set null ON UPDATE no action;
  END IF;
END $$;--> statement-breakpoint
ALTER TABLE "vendor_catalog_rates" DROP CONSTRAINT IF EXISTS "chk_vendor_catalog_rates_non_negative";--> statement-breakpoint
ALTER TABLE "vendor_catalog_rates" ADD CONSTRAINT "chk_vendor_catalog_rates_non_negative" CHECK ("vendor_catalog_rates"."primary_net_pkr" >= 0 AND ("vendor_catalog_rates"."secondary_net_pkr" IS NULL OR "vendor_catalog_rates"."secondary_net_pkr" >= 0) AND ("vendor_catalog_rates"."tertiary_net_pkr" IS NULL OR "vendor_catalog_rates"."tertiary_net_pkr" >= 0));--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "uq_vendor_catalog_rates_supplier_kind_ref" ON "vendor_catalog_rates" USING btree ("supplier_id", "rate_kind", "vendor_ref");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_vendor_catalog_rates_hotel" ON "vendor_catalog_rates" USING btree ("hotel_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_vendor_catalog_rates_kind_city" ON "vendor_catalog_rates" USING btree ("rate_kind", "city");--> statement-breakpoint
ALTER TABLE "group_departures" ADD COLUMN IF NOT EXISTS "closed_reason" "public"."inventory_closed_reason";--> statement-breakpoint
ALTER TABLE "group_tickets" ADD COLUMN IF NOT EXISTS "closed_reason" "public"."inventory_closed_reason";--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "uq_group_packages_supplier_ref" ON "group_packages" USING btree ("supplier_id", "vendor_external_ref") WHERE "group_packages"."supplier_id" IS NOT NULL AND "group_packages"."vendor_external_ref" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "group_packages" DROP CONSTRAINT IF EXISTS "chk_group_packages_net_non_negative";--> statement-breakpoint
ALTER TABLE "group_packages" ADD CONSTRAINT "chk_group_packages_net_non_negative" CHECK (("group_packages"."net_sharing_pkr" IS NULL OR "group_packages"."net_sharing_pkr" >= 0) AND ("group_packages"."net_quint_pkr" IS NULL OR "group_packages"."net_quint_pkr" >= 0) AND ("group_packages"."net_quad_pkr" IS NULL OR "group_packages"."net_quad_pkr" >= 0) AND ("group_packages"."net_triple_pkr" IS NULL OR "group_packages"."net_triple_pkr" >= 0) AND ("group_packages"."net_double_pkr" IS NULL OR "group_packages"."net_double_pkr" >= 0) AND ("group_packages"."net_child_without_bed_pkr" IS NULL OR "group_packages"."net_child_without_bed_pkr" >= 0) AND ("group_packages"."net_infant_pkr" IS NULL OR "group_packages"."net_infant_pkr" >= 0) AND ("group_packages"."makkah_stars" IS NULL OR "group_packages"."makkah_stars" BETWEEN 1 AND 5) AND ("group_packages"."madinah_stars" IS NULL OR "group_packages"."madinah_stars" BETWEEN 1 AND 5));--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "uq_group_tickets_supplier_ref" ON "group_tickets" USING btree ("supplier_id", "vendor_external_ref") WHERE "group_tickets"."supplier_id" IS NOT NULL AND "group_tickets"."vendor_external_ref" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "group_tickets" DROP CONSTRAINT IF EXISTS "chk_group_tickets_net_non_negative";--> statement-breakpoint
ALTER TABLE "group_tickets" ADD CONSTRAINT "chk_group_tickets_net_non_negative" CHECK (("group_tickets"."net_adult_pkr" IS NULL OR "group_tickets"."net_adult_pkr" >= 0) AND ("group_tickets"."net_child_pkr" IS NULL OR "group_tickets"."net_child_pkr" >= 0) AND ("group_tickets"."net_infant_pkr" IS NULL OR "group_tickets"."net_infant_pkr" >= 0));--> statement-breakpoint
ALTER TABLE "applications" ALTER COLUMN "selected_hotel_option_code" TYPE varchar(160);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_app_group_package" ON "applications" USING btree ("group_package_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_app_group_departure" ON "applications" USING btree ("group_departure_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_app_supplier" ON "applications" USING btree ("supplier_id");--> statement-breakpoint
DO $$
DECLARE
  fk RECORD;
BEGIN
  FOR fk IN
    SELECT c.conname, t.relname AS table_name
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(c.conkey)
    WHERE n.nspname = 'public'
      AND c.contype = 'f'
      AND (
        (t.relname = 'group_packages' AND a.attname IN ('airline_id', 'makkah_hotel_id', 'madinah_hotel_id'))
        OR (t.relname = 'group_departures' AND a.attname = 'departure_city_id')
        OR (t.relname = 'group_tickets' AND a.attname IN ('departure_city_id', 'airline_id'))
        OR (t.relname = 'applications' AND a.attname IN ('departure_city_id', 'preferred_airline_id', 'group_package_id', 'group_departure_id', 'ziyarat_vehicle_id'))
        OR (t.relname = 'application_hotel_stays' AND a.attname = 'hotel_id')
        OR (t.relname = 'application_transport_segments' AND a.attname IN ('sector_id', 'vehicle_id'))
      )
  LOOP
    EXECUTE format('ALTER TABLE %I.%I DROP CONSTRAINT IF EXISTS %I', 'public', fk.table_name, fk.conname);
  END LOOP;
END $$;--> statement-breakpoint
ALTER TABLE "group_packages" ADD CONSTRAINT "group_packages_airline_id_airlines_id_fk" FOREIGN KEY ("airline_id") REFERENCES "public"."airlines"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_packages" ADD CONSTRAINT "group_packages_makkah_hotel_id_hotels_id_fk" FOREIGN KEY ("makkah_hotel_id") REFERENCES "public"."hotels"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_packages" ADD CONSTRAINT "group_packages_madinah_hotel_id_hotels_id_fk" FOREIGN KEY ("madinah_hotel_id") REFERENCES "public"."hotels"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_departures" ADD CONSTRAINT "group_departures_departure_city_id_departure_cities_id_fk" FOREIGN KEY ("departure_city_id") REFERENCES "public"."departure_cities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_tickets" ADD CONSTRAINT "group_tickets_departure_city_id_departure_cities_id_fk" FOREIGN KEY ("departure_city_id") REFERENCES "public"."departure_cities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_tickets" ADD CONSTRAINT "group_tickets_airline_id_airlines_id_fk" FOREIGN KEY ("airline_id") REFERENCES "public"."airlines"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_departure_city_id_departure_cities_id_fk" FOREIGN KEY ("departure_city_id") REFERENCES "public"."departure_cities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_preferred_airline_id_airlines_id_fk" FOREIGN KEY ("preferred_airline_id") REFERENCES "public"."airlines"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_group_package_id_group_packages_id_fk" FOREIGN KEY ("group_package_id") REFERENCES "public"."group_packages"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_group_departure_id_group_departures_id_fk" FOREIGN KEY ("group_departure_id") REFERENCES "public"."group_departures"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_ziyarat_vehicle_id_vehicles_id_fk" FOREIGN KEY ("ziyarat_vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "application_hotel_stays" ADD CONSTRAINT "application_hotel_stays_hotel_id_hotels_id_fk" FOREIGN KEY ("hotel_id") REFERENCES "public"."hotels"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "application_transport_segments" ADD CONSTRAINT "application_transport_segments_sector_id_transport_sectors_id_fk" FOREIGN KEY ("sector_id") REFERENCES "public"."transport_sectors"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "application_transport_segments" ADD CONSTRAINT "application_transport_segments_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE restrict ON UPDATE no action;