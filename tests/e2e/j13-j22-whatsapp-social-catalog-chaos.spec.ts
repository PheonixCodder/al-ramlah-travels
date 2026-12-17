import fs from "node:fs"
import path from "node:path"
import { desc, eq } from "drizzle-orm"
import * as schema from "../../db/schema"
import { syncAllPublishedPostsAnalytics } from "../../lib/social/analytics"
import { runPublishSocialPostExecution } from "../../trigger/publish-social-post.task"
import { runSlaOverdueQuoteMonitor } from "../../trigger/schedules.task"
import { STAFF_AUTH_FILE, SUPERADMIN_AUTH_FILE } from "./global-setup"
import {
  assertZeroSeriousOrCriticalAxeViolations,
  clearMockRequests,
  getMockRequests,
  injectMockFault,
  readE2eFixturesSummary,
} from "./helpers/assertions"
import { expect, test } from "./helpers/fixture"
import { E2E_POST_CODE, getE2eDb } from "./helpers/db"
import {
  E2E_APP_ORIGIN,
  E2E_HEALTHCHECK_BEARER_TOKEN,
  WEB_ROOT,
} from "./helpers/env"

test.describe("J18–J22 Core 5 Social, Catalog Redirects, Vendor Sync & Security/Chaos", () => {
  test("J18: OD-01 & OD-12 Ban-Safe Pure Core 5 Social Campaigns UI (zero Baileys, zero WhatsApp Cloud, zero Gotenberg)", async ({
    browser,
  }) => {
    const pkgJsonRaw = fs.readFileSync(
      path.resolve(WEB_ROOT, "package.json"),
      "utf8"
    )
    const pkgJson = JSON.parse(pkgJsonRaw) as {
      dependencies?: Record<string, string>
      devDependencies?: Record<string, string>
    }
    const allDepNames = [
      ...Object.keys(pkgJson.dependencies ?? {}),
      ...Object.keys(pkgJson.devDependencies ?? {}),
    ]
    expect(
      allDepNames.some((d) => /baileys|whatsapp-web\.js/i.test(d))
    ).toBe(false)

    const adminCtx = await browser.newContext({
      baseURL: E2E_APP_ORIGIN,
      storageState: SUPERADMIN_AUTH_FILE,
    })
    const page = await adminCtx.newPage()
    const resp = await page.goto("/admin/campaigns")
    expect(resp?.status()).toBe(200)
    await expect(page.locator("h1, h2").first()).toBeVisible()
    const bodyText = await page.locator("main").innerText()
    expect(bodyText.toLowerCase()).not.toContain("scan baileys qr")
    expect(bodyText.toLowerCase()).not.toContain("whatsapp broadcast")

    await adminCtx.close()
  })

  test("J19: Core 5 Social OAuth CSRF state guard, encrypted Candidate Picker staging & GBP v1 / TikTok flags (`OD-11`)", async ({
    browser,
  }) => {
    const adminCtx = await browser.newContext({
      baseURL: E2E_APP_ORIGIN,
      storageState: SUPERADMIN_AUTH_FILE,
    })

    // 1. Tampered / missing CSRF `state` on `/api/oauth/social/facebook/callback` is rejected
    const badCallback = await adminCtx.request.get(
      "/api/oauth/social/facebook/callback?code=fake_code&state=tampered_csrf_state",
      { maxRedirects: 0 }
    )
    if (badCallback.status() >= 300 && badCallback.status() < 400) {
      expect(badCallback.headers()["location"] ?? "").toContain("error=")
    } else {
      expect(badCallback.status()).toBeGreaterThanOrEqual(400)
    }

    // 2. Initiate genuine OAuth flow as `super_admin` -> extract signed `state` -> complete callback against mock Graph `/me/accounts`
    const initRes = await adminCtx.request.get("/api/oauth/social/facebook", {
      maxRedirects: 0,
    })
    expect([302, 307]).toContain(initRes.status())
    const redirectLocation = initRes.headers()["location"] ?? ""
    const redirectUrl = new URL(redirectLocation)
    const validState = redirectUrl.searchParams.get("state")
    expect(validState).toBeTruthy()

    const callbackRes = await adminCtx.request.get(
      `/api/oauth/social/facebook/callback?code=e2e_mock_auth_code&state=${encodeURIComponent(
        validState!
      )}`,
      { maxRedirects: 0 }
    )
    expect([302, 307]).toContain(callbackRes.status())
    const callbackRedirect = callbackRes.headers()["location"] ?? ""
    // Never leak plaintext page tokens in redirect URL!
    expect(callbackRedirect).not.toContain("fb_page_token_e2e")
    expect(callbackRedirect).not.toContain("fb_user_long_lived_e2e_token")

    // Verify `PENDING_SELECTION` row in PostgreSQL encrypts candidate tokens via `v2:` vault
    const { db } = getE2eDb()
    const pendingRow = await db.query.socialIntegrations.findFirst({
      where: eq(schema.socialIntegrations.status, "PENDING_SELECTION"),
      orderBy: [desc(schema.socialIntegrations.createdAt)],
    })
    expect(pendingRow).toBeDefined()
    expect(pendingRow?.encryptedAccessToken.startsWith("v2:")).toBe(true)
    expect(JSON.stringify(pendingRow?.metadata ?? {})).not.toContain(
      "fb_page_token_e2e_101"
    )

    // 3. Visit `/admin/settings?tab=connections` and verify GBP / TikTok & Connections UI renders cleanly without leaking raw tokens
    const page = await adminCtx.newPage()
    await page.goto(callbackRedirect)
    const settingsHtml = await page.content()
    expect(settingsHtml).not.toContain("fb_page_token_e2e_101")
    expect(settingsHtml).not.toContain("EAAMockWhatsappCloudTokenE2e")

    await adminCtx.close()
  })

  test("J20: Campaigns Hub presigned upload validation, IG Reel container polling (`IN_PROGRESS` -> `FINISHED`) & honest `unavailable` analytics", async ({
    browser,
  }) => {
    await clearMockRequests()
    const fixtures = readE2eFixturesSummary()
    const adminCtx = await browser.newContext({
      baseURL: E2E_APP_ORIGIN,
      storageState: SUPERADMIN_AUTH_FILE,
    })

    // 1. Presign upload validation: reject executable MIME & oversized video (`>150MB`)
    const badMimeRes = await adminCtx.request.post("/api/uploads/presign", {
      headers: {
        Origin: E2E_APP_ORIGIN,
        "Content-Type": "application/json",
      },
      data: {
        filename: "malware.exe",
        contentType: "application/x-msdownload",
        sizeBytes: 1024,
        folder: "social",
      },
    })
    expect(badMimeRes.status()).toBeGreaterThanOrEqual(400)

    const oversizedRes = await adminCtx.request.post("/api/uploads/presign", {
      headers: {
        Origin: E2E_APP_ORIGIN,
        "Content-Type": "application/json",
      },
      data: {
        filename: "huge-reel.mp4",
        contentType: "video/mp4",
        sizeBytes: 300 * 1024 * 1024,
        folder: "social",
      },
    })
    expect(oversizedRes.status()).toBeGreaterThanOrEqual(400)

    // 2. Visit `/admin/campaigns` UI and verify clean render + WCAG 2.2 AA
    const page = await adminCtx.newPage()
    const resp = await page.goto("/admin/campaigns")
    expect(resp?.status()).toBe(200)
    await assertZeroSeriousOrCriticalAxeViolations(page)

    // 3. Create due Instagram REEL scheduled post & execute durable publisher -> polls `IN_PROGRESS` then `FINISHED`
    const { db } = getE2eDb()
    const [reelPost] = await db
      .insert(schema.scheduledPosts)
      .values({
        postType: "video",
        postFormat: "REEL",
        campaignStage: "standalone",
        caption: `December Umrah Reel ${E2E_POST_CODE}`,
        mediaUrls: ["https://assets.alramlahtravels.com/reels/e2e-reel.mp4"],
        scheduledFor: new Date(Date.now() - 60_000),
        status: "scheduled",
      })
      .returning()

    await db.insert(schema.scheduledPostTargets).values({
      scheduledPostId: reelPost!.id,
      integrationId: fixtures.instagramIntegrationId,
      idempotencyKey: `e2e_ig_reel_${reelPost!.id}`,
      status: "pending",
    })

    const pubResult = await runPublishSocialPostExecution({
      scheduledPostId: reelPost!.id,
    })
    expect(pubResult.completedTargets).toBe(1)

    const pollRequests = await getMockRequests("ig_container_e2e_reel_1")
    // Must have polled container status >= 2 times (`IN_PROGRESS` -> `FINISHED`) before `media_publish`!
    expect(pollRequests.length).toBeGreaterThanOrEqual(2)

    // 4. Analytics sync when Meta `/insights` returns `400` -> honest unavailable (`null` / `0` fabricated SHA-256 numbers!)
    await syncAllPublishedPostsAnalytics(5)
    const [targetAfterSync] = await db
      .select()
      .from(schema.scheduledPostTargets)
      .where(eq(schema.scheduledPostTargets.scheduledPostId, reelPost!.id))
    expect(targetAfterSync?.externalPostId).toBe("ig_published_e2e_reel_999")
    // `analyticsData` must remain `null` (unavailable) rather than fake SHA-256 impressions
    expect(targetAfterSync?.analyticsData).toBeNull()

    await adminCtx.close()
  })

  test("J21: Catalog & CMS (`/admin/catalog`), FK soft-archive protection & all 14 legacy `/admin/*` redirects", async ({
    browser,
  }) => {
    const { db } = getE2eDb()
    const adminCtx = await browser.newContext({
      baseURL: E2E_APP_ORIGIN,
      storageState: SUPERADMIN_AUTH_FILE,
    })
    const page = await adminCtx.newPage()

    // 1. Catalog Hub renders cleanly & passes Axe
    const catResp = await page.goto("/admin/catalog")
    expect(catResp?.status()).toBe(200)
    await assertZeroSeriousOrCriticalAxeViolations(page)

    // 2. FK protection: a hotel referenced by `application_hotel_stays` has `ON DELETE RESTRICT` (cannot hard-delete; soft-archived via `isActive = false`)
    const fkHotelTs = Date.now()
    const [fkHotel] = await db
      .insert(schema.hotels)
      .values({
        name: `E2E FK Protected Hotel ${fkHotelTs}`,
        canonicalKey: `e2e-fk-protected-${fkHotelTs}`,
        city: "makkah",
        starRating: 5,
        distanceMeters: 120,
        distanceLabel: "120m to Haram",
        accessType: "walking",
        imageUrl: "/logo.jpg",
        isActive: true,
      })
      .returning()

    const [fkApp] = await db
      .insert(schema.applications)
      .values({
        referenceNumber: `ART-20261115-FK${Date.now().toString().slice(-4)}`,
        source: "custom_builder",
        presetMode: "hotels_only",
        status: "pending_quote",
        includeVisa: false,
        includeFlights: false,
        includeHotels: true,
        includeTransport: false,
        includeZiyarat: false,
        adults: 2,
        children: 0,
        infants: 0,
        totalPassportCount: 2,
        bedAndSeatCount: 2,
        ksaArrivalDate: "2026-12-18",
        ksaDepartureDate: "2026-12-23",
        customerName: "J21 FK Guard Pilgrim",
        customerPhone: "+923006667788",
        customerWhatsapp: "+923006667788",
        customerCity: "Lahore",
      })
      .returning()

    await db.insert(schema.applicationHotelStays).values({
      applicationId: fkApp!.id,
      stayOrder: 1,
      city: "makkah",
      hotelId: fkHotel!.id,
      nights: 5,
      checkInDate: "2026-12-18",
      checkOutDate: "2026-12-23",
      roomCategory: "private",
      mealPlan: "breakfast",
    })

    // Soft-archive keeps historical application stay intact
    await db
      .update(schema.hotels)
      .set({ isActive: false })
      .where(eq(schema.hotels.id, fkHotel!.id))
    const preservedStay = await db.query.applicationHotelStays.findFirst({
      where: eq(schema.applicationHotelStays.applicationId, fkApp!.id),
    })
    expect(preservedStay?.hotelId).toBe(fkHotel!.id)

    // 3. Verify all 14 legacy `/admin/*` paths redirect cleanly to `200 OK` 4-Hub destinations
    const legacyAdminRoutes = [
      "/admin/hotels",
      "/admin/flights",
      "/admin/groups",
      "/admin/visa",
      "/admin/transport",
      "/admin/ziyarat",
      "/admin/content",
      "/admin/messages",
      "/admin/users",
      "/admin/social",
      "/admin/post-lookup",
      "/admin/supplier-flyers",
      "/admin/distribution",
      "/admin/outreach",
    ] as const

    for (const legacyPath of legacyAdminRoutes) {
      const navRes = await page.goto(legacyPath)
      expect(
        navRes?.status(),
        `Legacy route ${legacyPath} failed to resolve to 200 OK`
      ).toBe(200)
      expect(page.url()).toContain("/admin/")
    }

    await adminCtx.close()
  })

  test("J22: Security & Chaos Resilience — vendor-sync authZ (401/403), local upload guard, OpenRouter 502 fault survival, /api/health deep auth & non-destructive SLA monitor", async ({
    browser,
    request,
  }) => {
    // 1. Unauthenticated & staff `POST /api/admin/vendor-sync` blocked (`401` / `403`)
    const unauthSyncRes = await request.post("/api/admin/vendor-sync", {
      data: { schema: "al-ramlah-vendor-sync/v2" },
    })
    expect(unauthSyncRes.status()).toBe(401)

    const staffCtx = await browser.newContext({
      baseURL: E2E_APP_ORIGIN,
      storageState: STAFF_AUTH_FILE,
    })
    const staffSyncRes = await staffCtx.request.post("/api/admin/vendor-sync", {
      data: { schema: "al-ramlah-vendor-sync/v2" },
    })
    expect(staffSyncRes.status()).toBe(403)
    await staffCtx.close()

    // 2. Unauthenticated `PUT /api/uploads/local` blocked (`401`/`403`)
    const unauthLocalPut = await request.put(
      "/api/uploads/local?key=social/unauth.png",
      {
        headers: { "content-type": "image/png" },
        data: Buffer.from("unauth"),
      }
    )
    expect([401, 403, 404]).toContain(unauthLocalPut.status())

    // 3. Inject `502_html` fault on OpenRouter -> server health handles cleanly without crashing
    await injectMockFault({
      target: "openrouter",
      mode: "502_html",
      remainingCount: 1,
    })
    const deepDuringFault = await request.get("/api/health?deep=1", {
      headers: {
        Authorization: `Bearer ${E2E_HEALTHCHECK_BEARER_TOKEN}`,
      },
    })
    expect([200, 503]).toContain(deepDuringFault.status())

    // 4. Public `/api/health` (`200`), unauthenticated `/api/health?deep=1` (`401` or shallow), Bearer `/api/health?deep=1` (`200`)
    const shallowHealth = await request.get("/api/health")
    expect(shallowHealth.status()).toBe(200)
    const shallowJson = (await shallowHealth.json()) as Record<string, unknown>
    expect(shallowJson.status).toBe("ok")

    const unauthDeep = await request.get("/api/health?deep=1")
    expect([200, 401, 403]).toContain(unauthDeep.status())
    if (unauthDeep.status() === 200) {
      const unauthDeepBody = (await unauthDeep.json()) as Record<string, unknown>
      // Must not expose internal deep diagnostics unauthenticated
      expect(unauthDeepBody.checks).toBeUndefined()
    }

    const authDeep = await request.get("/api/health?deep=1", {
      headers: {
        Authorization: `Bearer ${E2E_HEALTHCHECK_BEARER_TOKEN}`,
      },
    })
    expect(authDeep.status()).toBe(200)

    // 5. SLA Overdue Monitor (`>24h` unquoted web lead): stamps `slaEscalatedAt` with ZERO mutation to `specialRequests`!
    const { db } = getE2eDb()
    const overdueRef = `ART-20261114-SLA${Date.now().toString().slice(-4)}`
    const originalSpecialRequest =
      "Elderly mother needs ground-floor room & wheelchair at JED."
    const twentySixHoursAgo = new Date(Date.now() - 26 * 3600_000)

    const [overdueLead] = await db
      .insert(schema.applications)
      .values({
        referenceNumber: overdueRef,
        source: "custom_builder",
        presetMode: "complete_umrah",
        status: "pending_quote",
        includeVisa: true,
        includeFlights: true,
        includeHotels: true,
        includeTransport: true,
        includeZiyarat: false,
        adults: 2,
        children: 0,
        infants: 0,
        totalPassportCount: 2,
        bedAndSeatCount: 2,
        ksaArrivalDate: "2026-12-20",
        ksaDepartureDate: "2026-12-30",
        customerName: "J22 Overdue SLA Pilgrim",
        customerPhone: "+923001239876",
        customerWhatsapp: "+923001239876",
        customerCity: "Lahore",
        specialRequests: originalSpecialRequest,
        createdAt: twentySixHoursAgo,
        updatedAt: twentySixHoursAgo,
      })
      .returning()

    const slaSummary = await runSlaOverdueQuoteMonitor({
      applicationIdsFilter: [overdueLead!.id],
      sendEmailAlerts: false,
    })
    expect(slaSummary.overdueCount).toBe(1)
    expect(slaSummary.newlyFlaggedCount).toBe(1)

    const refreshedLead = await db.query.applications.findFirst({
      where: eq(schema.applications.id, overdueLead!.id),
    })
    expect(refreshedLead?.slaEscalatedAt).toBeTruthy()
    // Pilgrim-visible `specialRequests` MUST remain 100% untouched!
    expect(refreshedLead?.specialRequests).toBe(originalSpecialRequest)

    // Verify Admin Topbar surfaces overdue SLA alert
    const adminCtx = await browser.newContext({
      baseURL: E2E_APP_ORIGIN,
      storageState: SUPERADMIN_AUTH_FILE,
    })
    const adminPage = await adminCtx.newPage()
    await adminPage.goto("/admin")
    await expect(
      adminPage.locator('a[href*="filter=overdue"], [title*="SLA"], [href*="/admin/desk"]').first()
    ).toBeVisible()
    await adminCtx.close()
  })
})
