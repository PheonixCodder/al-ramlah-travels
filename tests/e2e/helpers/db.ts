import { hashPassword } from "better-auth/crypto"
import { eq, sql } from "drizzle-orm"
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres"
import pg from "pg"
import * as schema from "../../../db/schema"
import { encryptVaultSecret } from "../../../lib/security/vault"
import { assertAuditSafeEnvironment } from "../../helpers/audit-guard"
import { applyHermeticAuditEnvToProcess } from "./env"

export const E2E_SUPER_ADMIN_EMAIL = "e2e-superadmin@alramlahtravels.com"
export const E2E_STAFF_EMAIL = "e2e-staff@alramlahtravels.com"
export const E2E_DEACTIVATED_EMAIL = "e2e-deactivated@alramlahtravels.com"
export const E2E_PASSWORD = "E2eStrongPass!2026"

export const E2E_POST_CODE = "ART-E2E-PKG01"
export const E2E_OPEN_BATCH_CODE = "BATCH-E2E-DEC26"
export const E2E_SOLDOUT_BATCH_CODE = "BATCH-E2E-SOLDOUT"
export const E2E_GROUP_TICKET_CODE = "E2E-KHI-JED-01"

let sharedPool: pg.Pool | null = null
let sharedDb: NodePgDatabase<typeof schema> | null = null

export function getE2eDb(): {
  pool: pg.Pool
  db: NodePgDatabase<typeof schema>
} {
  applyHermeticAuditEnvToProcess()
  assertAuditSafeEnvironment(process.env)

  if (!sharedPool || !sharedDb) {
    const connString = process.env.DATABASE_URL
    if (!connString) {
      throw new Error("[E2E-DB] DATABASE_URL missing after .env.audit load")
    }
    sharedPool = new pg.Pool({
      connectionString: connString,
      max: 6,
    })
    sharedDb = drizzle(sharedPool, { schema })
  }

  return { pool: sharedPool, db: sharedDb }
}

export async function closeE2eDb(): Promise<void> {
  if (sharedPool) {
    await sharedPool.end()
    sharedPool = null
    sharedDb = null
  }
}

export async function clearAuthRateLimits(): Promise<void> {
  const { db } = getE2eDb()
  await db.execute(sql`DELETE FROM rate_limit`)
  await db.execute(sql`DELETE FROM rate_limit_buckets`)
}

async function upsertE2eCredentialUser(params: {
  id: string
  email: string
  name: string
  role: "super_admin" | "staff"
  isActive: boolean
  passwordHash: string
}): Promise<void> {
  const { db } = getE2eDb()

  const existing = await db.query.user.findFirst({
    where: eq(schema.user.email, params.email),
  })

  const userId = existing?.id ?? params.id

  if (existing) {
    await db
      .update(schema.user)
      .set({
        name: params.name,
        role: params.role,
        isActive: params.isActive,
        mustChangePassword: false,
        emailVerified: true,
        updatedAt: new Date(),
      })
      .where(eq(schema.user.id, userId))
  } else {
    await db.insert(schema.user).values({
      id: userId,
      email: params.email,
      name: params.name,
      role: params.role,
      isActive: params.isActive,
      mustChangePassword: false,
      emailVerified: true,
    })
  }

  const existingAcc = await db.query.account.findFirst({
    where: eq(schema.account.userId, userId),
  })

  if (existingAcc) {
    await db
      .update(schema.account)
      .set({
        providerId: "credential",
        accountId: userId,
        password: params.passwordHash,
        updatedAt: new Date(),
      })
      .where(eq(schema.account.id, existingAcc.id))
  } else {
    await db.insert(schema.account).values({
      id: `acc_${userId}`,
      userId,
      accountId: userId,
      providerId: "credential",
      password: params.passwordHash,
    })
  }
}

export interface E2eSeedFixturesSummary {
  openGroupPackageId: string
  otherGroupPackageId: string
  openDepartureId: string
  soldOutDepartureId: string
  supplierId: string
  groupTicketId: string
  instagramIntegrationId: string
}

export async function ensureE2eBaselineFixtures(): Promise<E2eSeedFixturesSummary> {
  const { db } = getE2eDb()
  const passwordHash = await hashPassword(E2E_PASSWORD)

  await clearAuthRateLimits()

  await upsertE2eCredentialUser({
    id: "usr_e2e_superadmin",
    email: E2E_SUPER_ADMIN_EMAIL,
    name: "E2E Super Admin",
    role: "super_admin",
    isActive: true,
    passwordHash,
  })

  await upsertE2eCredentialUser({
    id: "usr_e2e_staff",
    email: E2E_STAFF_EMAIL,
    name: "E2E Staff Consultant",
    role: "staff",
    isActive: true,
    passwordHash,
  })

  await upsertE2eCredentialUser({
    id: "usr_e2e_deactivated",
    email: E2E_DEACTIVATED_EMAIL,
    name: "E2E Revocable Staff",
    role: "staff",
    isActive: true,
    passwordHash,
  })

  // Ensure baseline Transport Sectors (`JED_MAK`, `MAK_MED`, `MED_AIR`, `AIR_MED`, `MED_MAK`, `MAK_JED`, `MED_JED`) exist & are active
  const baselineSectors: Array<{
    code: string
    label: string
    originCity: string
    destinationCity: string
    originType: "airport" | "hotel"
    destinationType: "airport" | "hotel"
    sortOrder: number
  }> = [
    {
      code: "JED_MAK",
      label: "Jeddah Airport (JED) -> Makkah Hotel",
      originCity: "Jeddah",
      destinationCity: "Makkah",
      originType: "airport",
      destinationType: "hotel",
      sortOrder: 1,
    },
    {
      code: "MAK_MED",
      label: "Makkah Hotel -> Madinah Hotel",
      originCity: "Makkah",
      destinationCity: "Madinah",
      originType: "hotel",
      destinationType: "hotel",
      sortOrder: 2,
    },
    {
      code: "MED_AIR",
      label: "Madinah Hotel -> Madinah Airport (MED)",
      originCity: "Madinah",
      destinationCity: "Madinah",
      originType: "hotel",
      destinationType: "airport",
      sortOrder: 3,
    },
    {
      code: "AIR_MED",
      label: "Madinah Airport (MED) -> Madinah Hotel",
      originCity: "Madinah",
      destinationCity: "Madinah",
      originType: "airport",
      destinationType: "hotel",
      sortOrder: 4,
    },
    {
      code: "MED_MAK",
      label: "Madinah Hotel -> Makkah Hotel",
      originCity: "Madinah",
      destinationCity: "Makkah",
      originType: "hotel",
      destinationType: "hotel",
      sortOrder: 5,
    },
    {
      code: "MAK_JED",
      label: "Makkah Hotel -> Jeddah Airport (JED)",
      originCity: "Makkah",
      destinationCity: "Jeddah",
      originType: "hotel",
      destinationType: "airport",
      sortOrder: 6,
    },
    {
      code: "MED_JED",
      label: "Madinah Hotel -> Jeddah Airport (JED)",
      originCity: "Madinah",
      destinationCity: "Jeddah",
      originType: "hotel",
      destinationType: "airport",
      sortOrder: 7,
    },
  ]

  for (const sec of baselineSectors) {
    const existingSec = await db.query.transportSectors.findFirst({
      where: eq(schema.transportSectors.code, sec.code),
    })
    if (existingSec) {
      if (!existingSec.isActive) {
        await db
          .update(schema.transportSectors)
          .set({ isActive: true })
          .where(eq(schema.transportSectors.id, existingSec.id))
      }
    } else {
      await db.insert(schema.transportSectors).values({
        ...sec,
        isActive: true,
      })
    }
  }

  // Ensure Departure City (`LHE`) and Hotels exist from seed
  let lheCity = await db.query.departureCities.findFirst({
    where: eq(schema.departureCities.airportCode, "LHE"),
  })
  if (!lheCity) {
    const [createdCity] = await db
      .insert(schema.departureCities)
      .values({
        cityName: "Lahore",
        airportCode: "LHE",
        airportName: "Allama Iqbal International Airport",
        isActive: true,
      })
      .returning()
    lheCity = createdCity!
  }

  const existingOpenPkg = await db.query.groupPackages.findFirst({
    where: eq(schema.groupPackages.slug, "e2e-december-gold-umrah"),
  })

  let openPkg = existingOpenPkg
  if (openPkg) {
    const [updatedPkg] = await db
      .update(schema.groupPackages)
      .set({
        title: "December Signature 14-Day Gold Umrah",
        isFeatured: true,
        isActive: true,
        sortOrder: 0,
      })
      .where(eq(schema.groupPackages.id, openPkg.id))
      .returning()
    openPkg = updatedPkg!
  } else {
    const [createdPkg] = await db
      .insert(schema.groupPackages)
      .values({
        title: "December Signature 14-Day Gold Umrah",
        slug: "e2e-december-gold-umrah",
        tier: "gold",
        durationDays: 14,
        makkahNights: 7,
        madinahNights: 7,
        quadPricePkr: 315000,
        triplePricePkr: 340000,
        doublePricePkr: 385000,
        sharingPricePkr: 290000,
        infantPricePkr: 68000,
        isFeatured: true,
        isActive: true,
        sortOrder: 0,
      })
      .returning()
    openPkg = createdPkg!
  }

  const existingSecond = await db.query.groupPackages.findFirst({
    where: eq(schema.groupPackages.slug, "e2e-secondary-silver-umrah"),
  })

  let otherPkg = existingSecond
  if (otherPkg) {
    const [updatedSecond] = await db
      .update(schema.groupPackages)
      .set({
        title: "January Silver Haramain Group",
        isFeatured: true,
        isActive: true,
        sortOrder: 1,
      })
      .where(eq(schema.groupPackages.id, otherPkg.id))
      .returning()
    otherPkg = updatedSecond!
  } else {
    const [createdSecond] = await db
      .insert(schema.groupPackages)
      .values({
        title: "January Silver Haramain Group",
        slug: "e2e-secondary-silver-umrah",
        tier: "silver",
        durationDays: 14,
        makkahNights: 7,
        madinahNights: 7,
        quadPricePkr: 275000,
        triplePricePkr: 295000,
        doublePricePkr: 330000,
        sharingPricePkr: 255000,
        infantPricePkr: 65000,
        isFeatured: true,
        isActive: true,
        sortOrder: 1,
      })
      .returning()
    otherPkg = createdSecond!
  }

  // Upcoming relative departure dates (PKT UTC+5) so E2E fixtures never expire in CI
  const addPktDaysIso = (days: number): string =>
    new Date(Date.now() + 5 * 3_600_000 + days * 86_400_000)
      .toISOString()
      .slice(0, 10)
  const openDepDate = addPktDaysIso(30)
  const openRetDate = addPktDaysIso(44)
  const soldOutDepDate = addPktDaysIso(35)
  const soldOutRetDate = addPktDaysIso(49)
  const ticketOutboundDate = addPktDaysIso(32)

  // Upcoming open departure batch (`+30d` -> `+44d` PKT)
  let openDep = await db.query.groupDepartures.findFirst({
    where: eq(schema.groupDepartures.batchCode, E2E_OPEN_BATCH_CODE),
  })
  if (openDep) {
    await db
      .update(schema.groupDepartures)
      .set({
        packageId: openPkg.id,
        departureCityId: lheCity.id,
        departureDate: openDepDate,
        returnDate: openRetDate,
        totalSeats: 40,
        bookedSeats: 10,
        status: "open",
      })
      .where(eq(schema.groupDepartures.id, openDep.id))
  } else {
    const [insertedDep] = await db
      .insert(schema.groupDepartures)
      .values({
        packageId: openPkg.id,
        batchCode: E2E_OPEN_BATCH_CODE,
        departureCityId: lheCity.id,
        departureDate: openDepDate,
        returnDate: openRetDate,
        totalSeats: 40,
        bookedSeats: 10,
        status: "open",
        outboundFlightNumber: "SV-739",
        returnFlightNumber: "SV-738",
      })
      .returning()
    openDep = insertedDep!
  }

  // Sold-out departure batch (`J3` sold-out guard)
  let soldOutDep = await db.query.groupDepartures.findFirst({
    where: eq(schema.groupDepartures.batchCode, E2E_SOLDOUT_BATCH_CODE),
  })
  if (soldOutDep) {
    await db
      .update(schema.groupDepartures)
      .set({
        packageId: otherPkg.id,
        departureCityId: lheCity.id,
        departureDate: soldOutDepDate,
        returnDate: soldOutRetDate,
        totalSeats: 30,
        bookedSeats: 30,
        status: "sold_out",
      })
      .where(eq(schema.groupDepartures.id, soldOutDep.id))
  } else {
    const [insertedSoldOut] = await db
      .insert(schema.groupDepartures)
      .values({
        packageId: otherPkg.id,
        batchCode: E2E_SOLDOUT_BATCH_CODE,
        departureCityId: lheCity.id,
        departureDate: soldOutDepDate,
        returnDate: soldOutRetDate,
        totalSeats: 30,
        bookedSeats: 30,
        status: "sold_out",
      })
      .returning()
    soldOutDep = insertedSoldOut!
  }

  // Ensure B2B Vendor Sync Supplier & Active Group Ticket Fixture (`OD-12`)
  let supplier =
    (await db.query.suppliers.findFirst({
      where: eq(schema.suppliers.slug, "e2e-upsky-supplier"),
    })) ??
    (await db.query.suppliers.findFirst({
      where: eq(schema.suppliers.vendorAdapter, "upsky_mcp"),
    }))
  if (!supplier) {
    const [createdSupplier] = await db
      .insert(schema.suppliers)
      .values({
        name: "E2E Haramain Consolidator",
        slug: "e2e-upsky-supplier",
        codePrefix: "E2E",
        vendorAdapter: "upsky_mcp",
        umrahMarkupMode: "fixed_pkr",
        umrahMarkupValue: 20000,
        ticketMarkupMode: "fixed_pkr",
        ticketMarkupValue: 4000,
        commissionDeductionPkr: 22000,
        autoUpdatePublishedOnSync: true,
        isActive: true,
      })
      .returning()
    supplier = createdSupplier!
  }

  let groupTicket = await db.query.groupTickets.findFirst({
    where: eq(schema.groupTickets.ticketCode, E2E_GROUP_TICKET_CODE),
  })
  if (groupTicket) {
    await db
      .update(schema.groupTickets)
      .set({
        outboundDate: ticketOutboundDate,
        totalSeats: 25,
        bookedSeats: 3,
        status: "open",
        isActive: true,
        updatedAt: new Date(),
      })
      .where(eq(schema.groupTickets.id, groupTicket.id))
  } else {
    const [createdTicket] = await db
      .insert(schema.groupTickets)
      .values({
        slug: "e2e-khi-jed-group-ticket",
        ticketCode: E2E_GROUP_TICKET_CODE,
        category: "ksa_one_way",
        isRoundTrip: false,
        departureCityId: lheCity.id,
        originCode: "LHE",
        destinationCode: "JED",
        sector: "LHE-JED",
        airlineNameSnapshot: "Saudia",
        outboundFlightNumber: "SV-739",
        outboundDate: ticketOutboundDate,
        outboundTime: "04:15",
        baggageAllowance: "30 Kg + 7 Kg",
        mealIncluded: true,
        totalSeats: 25,
        bookedSeats: 3,
        status: "open",
        adultPricePkr: 138000,
        childPricePkr: 118000,
        infantPricePkr: 45000,
        supplierId: supplier.id,
        vendorExternalRef: "e2e-upsky-tkt-01",
        isFeatured: true,
        isActive: true,
      })
      .returning()
    groupTicket = createdTicket!
  }

  // Ensure Active Instagram Integration (`J20`)
  const encryptedIgToken = encryptVaultSecret("IGMockAccessTokenE2e_201")
  let igIntegration = await db.query.socialIntegrations.findFirst({
    where: eq(schema.socialIntegrations.internalAccountId, "ig_biz_e2e_201"),
  })
  if (igIntegration) {
    await db
      .update(schema.socialIntegrations)
      .set({
        encryptedAccessToken: encryptedIgToken,
        status: "ACTIVE",
        isActive: true,
        tokenExpiresAt: new Date(Date.now() + 30 * 86_400_000),
      })
      .where(eq(schema.socialIntegrations.id, igIntegration.id))
  } else {
    const [insertedIg] = await db
      .insert(schema.socialIntegrations)
      .values({
        provider: "instagram",
        name: "Al Ramlah Travels Instagram",
        handle: "@alramlahtravels",
        internalAccountId: "ig_biz_e2e_201",
        encryptedAccessToken: encryptedIgToken,
        status: "ACTIVE",
        isActive: true,
        tokenExpiresAt: new Date(Date.now() + 30 * 86_400_000),
        scopes: ["instagram_basic", "instagram_content_publish"],
        metadata: { pageId: "fb_page_e2e_101" },
      })
      .returning()
    igIntegration = insertedIg!
  }

  return {
    openGroupPackageId: openPkg.id,
    otherGroupPackageId: otherPkg.id,
    openDepartureId: openDep.id,
    soldOutDepartureId: soldOutDep.id,
    supplierId: supplier.id,
    groupTicketId: groupTicket.id,
    instagramIntegrationId: igIntegration.id,
  }
}
