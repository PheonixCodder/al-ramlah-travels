ALTER TYPE "public"."payment_status" ADD VALUE IF NOT EXISTS 'refund_pending';--> statement-breakpoint
ALTER TYPE "public"."payment_status" ADD VALUE IF NOT EXISTS 'refunded';--> statement-breakpoint
DO $$
BEGIN
  CREATE TYPE "public"."payment_entry_type" AS ENUM ('payment', 'refund');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
ALTER TABLE "application_payments" ADD COLUMN IF NOT EXISTS "entry_type" "payment_entry_type" DEFAULT 'payment' NOT NULL;--> statement-breakpoint
ALTER TABLE "application_payments" ADD COLUMN IF NOT EXISTS "voided_by_id" text;--> statement-breakpoint
ALTER TABLE "application_payments" ADD COLUMN IF NOT EXISTS "voided_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "application_payments" ADD COLUMN IF NOT EXISTS "void_reason" text;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'application_payments'
      AND c.conname = 'application_payments_voided_by_id_user_id_fk'
  ) THEN
    ALTER TABLE "application_payments"
      ADD CONSTRAINT "application_payments_voided_by_id_user_id_fk"
      FOREIGN KEY ("voided_by_id") REFERENCES "public"."user"("id")
      ON DELETE set null ON UPDATE no action;
  END IF;
END $$;--> statement-breakpoint
ALTER TABLE "application_payments" DROP CONSTRAINT IF EXISTS "chk_app_payments_void_reason";--> statement-breakpoint
ALTER TABLE "application_payments" ADD CONSTRAINT "chk_app_payments_void_reason" CHECK ("application_payments"."voided_at" IS NULL OR ("application_payments"."void_reason" IS NOT NULL AND length(btrim("application_payments"."void_reason")) >= 5));--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN IF NOT EXISTS "hajj_package_id" uuid;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'applications'
      AND c.conname = 'applications_hajj_package_id_hajj_packages_id_fk'
  ) THEN
    ALTER TABLE "applications"
      ADD CONSTRAINT "applications_hajj_package_id_hajj_packages_id_fk"
      FOREIGN KEY ("hajj_package_id") REFERENCES "public"."hajj_packages"("id")
      ON DELETE restrict ON UPDATE no action;
  END IF;
END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_app_hajj_package" ON "applications" USING btree ("hajj_package_id");--> statement-breakpoint
ALTER TABLE "applications" DROP CONSTRAINT IF EXISTS "chk_applications_single_inventory_target";--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "chk_applications_single_inventory_target" CHECK ("applications"."group_departure_id" IS NULL OR "applications"."group_ticket_id" IS NULL);--> statement-breakpoint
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
      AND t.relname IN ('applications', 'group_packages', 'group_tickets', 'vendor_sync_items')
      AND a.attname = 'supplier_id'
  LOOP
    EXECUTE format('ALTER TABLE %I.%I DROP CONSTRAINT IF EXISTS %I', 'public', fk.table_name, fk.conname);
  END LOOP;
END $$;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_packages" ADD CONSTRAINT "group_packages_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_tickets" ADD CONSTRAINT "group_tickets_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vendor_sync_items" ADD CONSTRAINT "vendor_sync_items_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_tickets" DROP CONSTRAINT IF EXISTS "chk_group_tickets_seats_and_prices";--> statement-breakpoint
ALTER TABLE "group_tickets" ADD CONSTRAINT "chk_group_tickets_seats_and_prices" CHECK ("group_tickets"."total_seats" > 0 AND "group_tickets"."booked_seats" >= 0 AND "group_tickets"."booked_seats" <= "group_tickets"."total_seats" AND "group_tickets"."adult_price_pkr" > 0 AND "group_tickets"."child_price_pkr" >= 0 AND "group_tickets"."infant_price_pkr" >= 0 AND (NOT "group_tickets"."is_round_trip" OR ("group_tickets"."return_date" IS NOT NULL AND "group_tickets"."return_date" >= "group_tickets"."outbound_date")) AND ("group_tickets"."return_date" IS NULL OR "group_tickets"."return_date" >= "group_tickets"."outbound_date"));--> statement-breakpoint
ALTER TABLE "application_documents" DROP CONSTRAINT IF EXISTS "chk_app_doc_uploaded_storage_key";--> statement-breakpoint
ALTER TABLE "application_documents" ADD CONSTRAINT "chk_app_doc_uploaded_storage_key" CHECK ("application_documents"."status" NOT IN ('uploaded', 'approved') OR ("application_documents"."storage_key" IS NOT NULL AND length(btrim("application_documents"."storage_key")) > 0));--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "uq_app_travellers_passport_per_booking" ON "application_travellers" USING btree ("application_id", upper(btrim("passport_number"))) WHERE "passport_number" IS NOT NULL AND length(btrim("passport_number")) > 0;
