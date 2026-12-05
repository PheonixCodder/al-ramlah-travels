ALTER TABLE "group_packages" ADD COLUMN IF NOT EXISTS "has_custom_markup" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "group_packages" ADD COLUMN IF NOT EXISTS "is_curated_in_studio" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "group_packages"
SET "is_curated_in_studio" = true
WHERE jsonb_typeof("multi_hotel_options") = 'array'
  AND jsonb_array_length("multi_hotel_options") > 0;--> statement-breakpoint
ALTER TABLE "group_departures" ADD COLUMN IF NOT EXISTS "vendor_reported_seats" integer;--> statement-breakpoint
ALTER TABLE "group_departures" DROP CONSTRAINT IF EXISTS "chk_group_departures_seats_and_dates";--> statement-breakpoint
ALTER TABLE "group_departures" ADD CONSTRAINT "chk_group_departures_seats_and_dates" CHECK ("group_departures"."total_seats" > 0 AND "group_departures"."booked_seats" >= 0 AND "group_departures"."booked_seats" <= "group_departures"."total_seats" AND ("group_departures"."vendor_reported_seats" IS NULL OR "group_departures"."vendor_reported_seats" >= 0) AND "group_departures"."return_date" >= "group_departures"."departure_date");--> statement-breakpoint
ALTER TABLE "group_tickets" ADD COLUMN IF NOT EXISTS "vendor_reported_seats" integer;--> statement-breakpoint
ALTER TABLE "group_tickets" ADD COLUMN IF NOT EXISTS "has_custom_markup" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "group_tickets" DROP CONSTRAINT IF EXISTS "chk_group_tickets_seats_and_prices";--> statement-breakpoint
ALTER TABLE "group_tickets" ADD CONSTRAINT "chk_group_tickets_seats_and_prices" CHECK ("group_tickets"."total_seats" > 0 AND "group_tickets"."booked_seats" >= 0 AND "group_tickets"."booked_seats" <= "group_tickets"."total_seats" AND ("group_tickets"."vendor_reported_seats" IS NULL OR "group_tickets"."vendor_reported_seats" >= 0) AND "group_tickets"."adult_price_pkr" > 0 AND "group_tickets"."child_price_pkr" >= 0 AND "group_tickets"."infant_price_pkr" >= 0 AND (NOT "group_tickets"."is_round_trip" OR ("group_tickets"."return_date" IS NOT NULL AND "group_tickets"."return_date" >= "group_tickets"."outbound_date")) AND ("group_tickets"."return_date" IS NULL OR "group_tickets"."return_date" >= "group_tickets"."outbound_date"));--> statement-breakpoint
ALTER TABLE "scheduled_posts" ADD COLUMN IF NOT EXISTS "claimed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "scheduled_posts" ADD COLUMN IF NOT EXISTS "retry_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "scheduled_posts" DROP CONSTRAINT IF EXISTS "chk_scheduled_posts_non_negative_retry_count";--> statement-breakpoint
ALTER TABLE "scheduled_posts" ADD CONSTRAINT "chk_scheduled_posts_non_negative_retry_count" CHECK ("scheduled_posts"."retry_count" >= 0);
