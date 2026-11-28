import { eq, ilike, inArray, or } from "drizzle-orm"
import * as schema from "../db/schema"
import { resolveGuardedScriptDatabaseUrl } from "./_guard"

async function purge(): Promise<void> {
  // Enforce safe non-production / --confirm-env guard BEFORE importing ../db
  resolveGuardedScriptDatabaseUrl()
  const { db, closeDatabasePool } = await import("../db")

  try {
    console.log("🚀 Starting database purge of demo and mock data...")

    const adilApps = await db.query.applications.findMany({
      where: or(
        eq(schema.applications.referenceNumber, "ART-2026-ADIL"),
        ilike(schema.applications.customerName, "%Barrister Adil%")
      ),
    })

    if (adilApps.length > 0) {
      const appIds = adilApps.map((a) => a.id)
      console.log(`Deleting ${appIds.length} demo application(s)...`)
      await db
        .delete(schema.applicationPayments)
        .where(inArray(schema.applicationPayments.applicationId, appIds))
      await db
        .delete(schema.applicationHotelStays)
        .where(inArray(schema.applicationHotelStays.applicationId, appIds))
      await db
        .delete(schema.applicationTransportSegments)
        .where(inArray(schema.applicationTransportSegments.applicationId, appIds))
      await db
        .delete(schema.applications)
        .where(inArray(schema.applications.id, appIds))
      console.log("   ✅ Demo applications & child records deleted.")
    } else {
      console.log("   ℹ️ No demo applications found.")
    }

    const fakePilgrims = [
      "Dr. Farooq Malik",
      "Saima & Tariq Abbasi",
      "Salman Siddiqui",
    ]
    const deletedTestimonials = await db
      .delete(schema.testimonials)
      .where(inArray(schema.testimonials.pilgrimName, fakePilgrims))
      .returning()
    console.log(
      `   ✅ Deleted ${deletedTestimonials.length} fake testimonials.`
    )

    console.log("🎉 Database purge completed successfully!")
  } finally {
    await closeDatabasePool()
  }
}

purge()
  .then(() => process.exit(0))
  .catch((err: unknown) => {
    console.error("Purge error:", err)
    process.exit(1)
  })
