-- Neon hot-lookup B-tree indexes for single-package and single-ticket vendor sync resolution
CREATE INDEX IF NOT EXISTS "idx_vsi_published_pkg" ON "vendor_sync_items" USING btree ("published_package_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_vsi_published_tkt" ON "vendor_sync_items" USING btree ("published_ticket_id");
