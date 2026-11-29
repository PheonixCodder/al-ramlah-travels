ALTER TABLE "applications" DROP CONSTRAINT IF EXISTS "applications_source_channel_id_marketing_channels_id_fk";--> statement-breakpoint
ALTER TABLE "application_payments" DROP CONSTRAINT IF EXISTS "application_payments_quote_id_application_quotes_id_fk";--> statement-breakpoint
ALTER TABLE "scheduled_posts" DROP CONSTRAINT IF EXISTS "scheduled_posts_post_asset_id_post_assets_id_fk";--> statement-breakpoint
DROP INDEX IF EXISTS "idx_payment_quote_id";--> statement-breakpoint
ALTER TABLE "application_payments" DROP COLUMN IF EXISTS "quote_id";--> statement-breakpoint
DROP INDEX IF EXISTS "idx_scheduled_posts_post_asset";--> statement-breakpoint
ALTER TABLE "scheduled_posts" DROP COLUMN IF EXISTS "post_asset_id";--> statement-breakpoint
ALTER TABLE "applications" DROP COLUMN IF EXISTS "source_post_code";--> statement-breakpoint
ALTER TABLE "applications" DROP COLUMN IF EXISTS "source_channel_id";--> statement-breakpoint
DROP TABLE IF EXISTS "daily_post_distributions" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "outreach_logs" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "outreach_contacts" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "post_assets" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "marketing_channels" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "supplier_flyer_packages" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "supplier_flyers" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "whatsapp_broadcast_recipients" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "whatsapp_broadcasts" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "whatsapp_auto_reply_rules" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "whatsapp_quick_replies" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "whatsapp_messages" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "whatsapp_conversations" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "whatsapp_templates" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "whatsapp_linked_device_sessions" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "whatsapp_accounts" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "application_quotes" CASCADE;--> statement-breakpoint
ALTER TABLE "suppliers" DROP COLUMN IF EXISTS "category";--> statement-breakpoint
ALTER TABLE "suppliers" DROP COLUMN IF EXISTS "default_commission_mode";--> statement-breakpoint
ALTER TABLE "suppliers" DROP COLUMN IF EXISTS "default_commission_pkr";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."supplier_category";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."commission_mode";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."flyer_status";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."poster_asset_type";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."channel_platform";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."distribution_dispatch_status";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."distribution_stage";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."contact_lead_status";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."whatsapp_auto_reply_match_type";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."whatsapp_broadcast_status";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."whatsapp_message_direction";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."whatsapp_message_status";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."whatsapp_message_type";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."whatsapp_template_category";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."whatsapp_template_status";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."whatsapp_linked_device_status";--> statement-breakpoint
CREATE TYPE "public"."vendor_adapter" AS ENUM('manual', 'upsky_mcp', 'saer_mcp', 'tfc_mcp');--> statement-breakpoint
CREATE TYPE "public"."markup_mode" AS ENUM('fixed_pkr', 'percent');--> statement-breakpoint
CREATE TYPE "public"."vendor_sync_kind" AS ENUM('umrah_package', 'group_ticket');--> statement-breakpoint
CREATE TYPE "public"."vendor_sync_status" AS ENUM('staged', 'published', 'dismissed');--> statement-breakpoint
CREATE TYPE "public"."umrah_package_mode" AS ENUM('with_flight', 'land_only');--> statement-breakpoint
CREATE TYPE "public"."group_ticket_category" AS ENUM('umrah', 'ksa_one_way', 'uae_one_way', 'gulf_other', 'uk_other');--> statement-breakpoint
ALTER TYPE "public"."room_type" ADD VALUE IF NOT EXISTS 'quint' BEFORE 'quad';--> statement-breakpoint
ALTER TYPE "public"."application_source" ADD VALUE IF NOT EXISTS 'group_ticket';--> statement-breakpoint
ALTER TYPE "public"."builder_preset_mode" ADD VALUE IF NOT EXISTS 'group_ticket';--> statement-breakpoint
ALTER TABLE "suppliers" ADD COLUMN "vendor_adapter" "vendor_adapter" DEFAULT 'manual' NOT NULL;--> statement-breakpoint
ALTER TABLE "suppliers" ADD COLUMN "umrah_markup_mode" "markup_mode" DEFAULT 'fixed_pkr' NOT NULL;--> statement-breakpoint
ALTER TABLE "suppliers" ADD COLUMN "umrah_markup_value" integer DEFAULT 20000 NOT NULL;--> statement-breakpoint
ALTER TABLE "suppliers" ADD COLUMN "ticket_markup_mode" "markup_mode" DEFAULT 'fixed_pkr' NOT NULL;--> statement-breakpoint
ALTER TABLE "suppliers" ADD COLUMN "ticket_markup_value" integer DEFAULT 4000 NOT NULL;--> statement-breakpoint
ALTER TABLE "suppliers" ADD COLUMN "upsky_commission_deduction_pkr" integer DEFAULT 22000 NOT NULL;--> statement-breakpoint
ALTER TABLE "suppliers" ADD COLUMN "auto_update_published_on_sync" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "suppliers" ADD CONSTRAINT "chk_suppliers_markups_non_negative" CHECK ("suppliers"."umrah_markup_value" >= 0 AND "suppliers"."ticket_markup_value" >= 0 AND "suppliers"."upsky_commission_deduction_pkr" >= 0);--> statement-breakpoint
ALTER TABLE "group_packages" DROP CONSTRAINT IF EXISTS "chk_group_packages_durations_and_prices";--> statement-breakpoint
ALTER TABLE "group_packages" DROP COLUMN IF EXISTS "banner_url";--> statement-breakpoint
ALTER TABLE "group_packages" DROP COLUMN IF EXISTS "cover_image_url";--> statement-breakpoint
ALTER TABLE "group_packages" DROP COLUMN IF EXISTS "internal_poster_url";--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "package_mode" "umrah_package_mode" DEFAULT 'with_flight' NOT NULL;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "quint_price_pkr" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "child_without_bed_price_pkr" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "makkah_hotel_name_snapshot" text;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "makkah_distance_meters" integer;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "makkah_stars" integer;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "makkah_is_shuttle" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "madinah_hotel_name_snapshot" text;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "madinah_distance_meters" integer;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "madinah_stars" integer;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "madinah_is_shuttle" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "supplier_id" uuid;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "vendor_external_ref" varchar(160);--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "net_sharing_pkr" bigint;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "net_quint_pkr" bigint;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "net_quad_pkr" bigint;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "net_triple_pkr" bigint;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "net_double_pkr" bigint;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "net_child_without_bed_pkr" bigint;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "net_infant_pkr" bigint;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "markup_mode" "markup_mode";--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "markup_value" integer;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN "last_synced_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "group_packages" ADD CONSTRAINT "group_packages_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_package_mode" ON "group_packages" USING btree ("package_mode");--> statement-breakpoint
CREATE INDEX "idx_package_supplier" ON "group_packages" USING btree ("supplier_id");--> statement-breakpoint
ALTER TABLE "group_packages" ADD CONSTRAINT "chk_group_packages_durations_and_prices" CHECK ("group_packages"."duration_days" >= 1 AND "group_packages"."makkah_nights" >= 0 AND "group_packages"."madinah_nights" >= 0 AND "group_packages"."quad_price_pkr" >= 0 AND "group_packages"."triple_price_pkr" >= 0 AND "group_packages"."double_price_pkr" >= 0 AND "group_packages"."sharing_price_pkr" >= 0 AND "group_packages"."quint_price_pkr" >= 0 AND "group_packages"."child_without_bed_price_pkr" >= 0 AND "group_packages"."infant_price_pkr" >= 0);--> statement-breakpoint
ALTER TABLE "group_departures" ADD COLUMN "quint_price_override_pkr" bigint;--> statement-breakpoint
ALTER TABLE "group_departures" ADD COLUMN "vendor_external_ref" varchar(160);--> statement-breakpoint
ALTER TABLE "group_departures" ADD COLUMN "last_synced_at" timestamp with time zone;--> statement-breakpoint
CREATE TABLE "group_tickets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"ticket_code" varchar(48) NOT NULL,
	"category" "group_ticket_category" DEFAULT 'umrah' NOT NULL,
	"is_round_trip" boolean DEFAULT true NOT NULL,
	"departure_city_id" uuid,
	"origin_code" varchar(8) NOT NULL,
	"destination_code" varchar(8) NOT NULL,
	"sector" varchar(64) NOT NULL,
	"airline_id" uuid,
	"airline_name_snapshot" text NOT NULL,
	"outbound_flight_number" varchar(32) NOT NULL,
	"outbound_date" date NOT NULL,
	"outbound_time" varchar(16),
	"return_flight_number" varchar(32),
	"return_date" date,
	"return_time" varchar(16),
	"baggage_allowance" text,
	"meal_included" boolean DEFAULT false NOT NULL,
	"total_seats" integer NOT NULL,
	"booked_seats" integer DEFAULT 0 NOT NULL,
	"status" "group_departure_status" DEFAULT 'open' NOT NULL,
	"adult_price_pkr" bigint NOT NULL,
	"child_price_pkr" bigint DEFAULT 0 NOT NULL,
	"infant_price_pkr" bigint DEFAULT 0 NOT NULL,
	"supplier_id" uuid,
	"vendor_external_ref" varchar(160),
	"upstream_source" varchar(64),
	"net_adult_pkr" bigint,
	"net_child_pkr" bigint,
	"net_infant_pkr" bigint,
	"markup_mode" "markup_mode",
	"markup_value" integer,
	"last_synced_at" timestamp with time zone,
	"is_featured" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "group_tickets_slug_unique" UNIQUE("slug"),
	CONSTRAINT "group_tickets_ticket_code_unique" UNIQUE("ticket_code"),
	CONSTRAINT "chk_group_tickets_seats_and_prices" CHECK ("group_tickets"."total_seats" > 0 AND "group_tickets"."booked_seats" >= 0 AND "group_tickets"."booked_seats" <= "group_tickets"."total_seats" AND "group_tickets"."adult_price_pkr" > 0 AND "group_tickets"."child_price_pkr" >= 0 AND "group_tickets"."infant_price_pkr" >= 0 AND ("group_tickets"."return_date" IS NULL OR "group_tickets"."return_date" >= "group_tickets"."outbound_date"))
);
--> statement-breakpoint
ALTER TABLE "group_tickets" ADD CONSTRAINT "group_tickets_departure_city_id_departure_cities_id_fk" FOREIGN KEY ("departure_city_id") REFERENCES "public"."departure_cities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_tickets" ADD CONSTRAINT "group_tickets_airline_id_airlines_id_fk" FOREIGN KEY ("airline_id") REFERENCES "public"."airlines"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_tickets" ADD CONSTRAINT "group_tickets_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_group_tickets_category_active" ON "group_tickets" USING btree ("category","is_active");--> statement-breakpoint
CREATE INDEX "idx_group_tickets_outbound_date" ON "group_tickets" USING btree ("outbound_date");--> statement-breakpoint
CREATE INDEX "idx_group_tickets_status" ON "group_tickets" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_group_tickets_supplier" ON "group_tickets" USING btree ("supplier_id");--> statement-breakpoint
CREATE TABLE "vendor_sync_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"supplier_id" uuid NOT NULL,
	"item_kind" "vendor_sync_kind" NOT NULL,
	"vendor_external_ref" varchar(160) NOT NULL,
	"flight_group_key" varchar(160),
	"upstream_source" varchar(64),
	"payload_json" jsonb NOT NULL,
	"status" "vendor_sync_status" DEFAULT 'staged' NOT NULL,
	"published_package_id" uuid,
	"published_departure_id" uuid,
	"published_ticket_id" uuid,
	"last_synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "vendor_sync_items" ADD CONSTRAINT "vendor_sync_items_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vendor_sync_items" ADD CONSTRAINT "vendor_sync_items_published_package_id_group_packages_id_fk" FOREIGN KEY ("published_package_id") REFERENCES "public"."group_packages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vendor_sync_items" ADD CONSTRAINT "vendor_sync_items_published_departure_id_group_departures_id_fk" FOREIGN KEY ("published_departure_id") REFERENCES "public"."group_departures"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vendor_sync_items" ADD CONSTRAINT "vendor_sync_items_published_ticket_id_group_tickets_id_fk" FOREIGN KEY ("published_ticket_id") REFERENCES "public"."group_tickets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_vendor_sync_supplier_ref" ON "vendor_sync_items" USING btree ("supplier_id","vendor_external_ref");--> statement-breakpoint
CREATE INDEX "idx_vendor_sync_status_kind_group" ON "vendor_sync_items" USING btree ("status","item_kind","flight_group_key");--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "group_ticket_id" uuid;--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "selected_hotel_option_code" varchar(64);--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "agreed_total_pkr" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "deposit_required_pkr" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "amount_paid_pkr" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "payment_status" "payment_status" DEFAULT 'unpaid' NOT NULL;--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "supplier_net_cost_pkr" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "commission_pkr" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "customer_price_notes" text;--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "internal_admin_notes" text;--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "approved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_group_ticket_id_group_tickets_id_fk" FOREIGN KEY ("group_ticket_id") REFERENCES "public"."group_tickets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_app_payment_status" ON "applications" USING btree ("payment_status");--> statement-breakpoint
CREATE INDEX "idx_app_group_ticket" ON "applications" USING btree ("group_ticket_id");--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "chk_applications_financials_non_negative" CHECK ("applications"."agreed_total_pkr" >= 0 AND "applications"."deposit_required_pkr" >= 0 AND "applications"."amount_paid_pkr" >= 0 AND "applications"."supplier_net_cost_pkr" >= 0 AND "applications"."commission_pkr" >= 0);
