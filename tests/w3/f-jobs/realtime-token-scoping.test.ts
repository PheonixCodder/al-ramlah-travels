import "next/dist/server/node-environment-baseline"
import assert from "node:assert/strict"
import crypto from "node:crypto"
import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { after, describe, it } from "node:test"
import { inArray } from "drizzle-orm"
import { NextRequest } from "next/server"
import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external"
import type { WorkStore } from "next/dist/server/app-render/work-async-storage.external"
import { workUnitAsyncStorage } from "next/dist/server/app-render/work-unit-async-storage.external"
import type { RequestStore } from "next/dist/server/app-render/work-unit-async-storage.external"
import { HeadersAdapter } from "next/dist/server/web/spec-extension/adapters/headers"
import {
  MutableRequestCookiesAdapter,
  RequestCookiesAdapter,
} from "next/dist/server/web/spec-extension/adapters/request-cookies"
import { RequestCookies } from "next/dist/server/web/spec-extension/cookies"
import { assertAuditSafeEnvironment } from "../../helpers/audit-guard"
import { closeDatabasePool, db } from "../../../db"
import {
  account as accountTable,
  session as sessionTable,
  user as userTable,
} from "../../../db/schema/auth"
import { scheduledPosts } from "../../../db/schema/social-scheduler"
import { suppliers } from "../../../db/schema/suppliers"
import { POST as authPostHandler } from "../../../app/api/auth/[...all]/route"
import {
  getTaskRunProgressAction,
  listActiveRunsByTagsAction,
  mintBatchRealtimePublicTokenAction,
  mintRealtimeRunPublicTokenAction,
  mintRealtimeTagPublicTokenAction,
} from "../../../app/actions/trigger-realtime"
import { provisionStaffAccountInternal } from "../../../lib/auth"
import { isValidRealtimeTagFormat } from "../../../lib/trigger/realtime-scoping"
import {
  clearLocalRunProgressForTests,
  getLocalRunProgressSnapshot,
  recordLocalRunTags,
  setLocalRunProgressSnapshot,
} from "../../../trigger/metadata"

assertAuditSafeEnvironment()

async function signInAndExtractCookie(
  email: string,
  password: string
): Promise<string> {
  const req = new NextRequest("http://localhost:3000/api/auth/sign-in/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "http://localhost:3000",
      "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 200) + 10}`,
    },
    body: JSON.stringify({ email, password }),
  })
  const res = await authPostHandler(req)
  assert.equal(res.status, 200, `Expected 200 sign-in for ${email}`)
  const setCookieHeaders = res.headers.getSetCookie()
  assert.ok(setCookieHeaders.length > 0, "Expected session Set-Cookie header")
  return setCookieHeaders
    .map((raw) => raw.split(";")[0]?.trim() ?? "")
    .filter(Boolean)
    .join("; ")
}

async function runServerActionWithCookie<T>(
  cookieHeader: string,
  fn: () => Promise<T>
): Promise<T> {
  const rawHeaders = new Headers({
    ...(cookieHeader ? { cookie: cookieHeader } : {}),
    host: "localhost:3000",
    "x-forwarded-for": "203.0.113.77",
  })
  const sealedHeaders = HeadersAdapter.seal(rawHeaders)
  const reqCookies = new RequestCookies(rawHeaders)
  const sealedCookies = RequestCookiesAdapter.seal(reqCookies)
  const mutableCookies = MutableRequestCookiesAdapter.wrap(reqCookies, () => {})

  const workStore: WorkStore = {
    page: "/admin/(dashboard)/campaigns/page",
    route: "/admin/campaigns",
    incrementalCache: {} as WorkStore["incrementalCache"],
    cacheLifeProfiles: {
      default: { stale: 300, revalidate: 900, expire: 31536000 },
    },
    useCacheTimeout: 300_000,
    durableUseCacheEntries: false,
    staticPageGenerationTimeout: 60,
    afterContext: undefined as unknown as WorkStore["afterContext"],
    previouslyRevalidatedTags: [],
    pendingRevalidatedTags: [],
    requestStartTime: performance.timeOrigin + performance.now(),
    refreshTagsByCacheKind: new Map(),
    shouldTrackFetchMetrics: false,
    clientComponentLoadTracker: undefined,
    deploymentId: "test-deployment",
    buildId: "test-build",
    cacheComponentsEnabled: false,
    validationLevel: "warning",
    runInCleanSnapshot: (fn, ...args) => fn(...args),
    reactServerErrorsByDigest: new Map(),
  }

  const requestStore: RequestStore = {
    type: "request",
    phase: "action",
    implicitTags: { tags: [], expirationsByCacheKind: new Map() },
    url: { pathname: "/admin/desk", search: "" },
    headers: sealedHeaders,
    cookies: sealedCookies,
    mutableCookies,
    userspaceMutableCookies: mutableCookies,
    draftMode: { isEnabled: false } as RequestStore["draftMode"],
    rootParams: {},
    resumeDataCache: null,
  }

  return workAsyncStorage.run(workStore, () =>
    workUnitAsyncStorage.run(requestStore, fn)
  )
}

describe("F-JOBS T-090 & OD-12: Realtime Tag/Entity Authorization, Scoped localProgressStore & Zero Worker next/cache Imports", () => {
  const createdUserIds: string[] = []
  const createdPostIds: string[] = []
  const createdSupplierIds: string[] = []

  after(async () => {
    clearLocalRunProgressForTests()
    if (createdPostIds.length > 0) {
      await db
        .delete(scheduledPosts)
        .where(inArray(scheduledPosts.id, createdPostIds))
    }
    if (createdSupplierIds.length > 0) {
      await db
        .delete(suppliers)
        .where(inArray(suppliers.id, createdSupplierIds))
    }
    if (createdUserIds.length > 0) {
      await db
        .delete(sessionTable)
        .where(inArray(sessionTable.userId, createdUserIds))
      await db
        .delete(accountTable)
        .where(inArray(accountTable.userId, createdUserIds))
      await db.delete(userTable).where(inArray(userTable.id, createdUserIds))
    }
    await closeDatabasePool()
  })

  it("validates tag format (^[a-z0-9:_-]{3,120}$ + allowlisted prefixes) and enforces requireAdmin + DB entity existence + super_admin vendor-sync RBAC", async () => {
    assert.equal(
      isValidRealtimeTagFormat(`social-post:${crypto.randomUUID()}`),
      true
    )
    assert.equal(
      isValidRealtimeTagFormat("vendor-sync:all"),
      true
    )
    assert.equal(isValidRealtimeTagFormat("*"), false)
    assert.equal(isValidRealtimeTagFormat("ADMIN:ALL"), false)
    assert.equal(
      isValidRealtimeTagFormat(`SOCIAL-POST:${crypto.randomUUID()}`),
      false
    )
    assert.equal(isValidRealtimeTagFormat("unallowlisted:12345"), false)
    assert.equal(isValidRealtimeTagFormat("social-post:bad space"), false)
    assert.equal(isValidRealtimeTagFormat("a".repeat(125)), false)

    // Unauthenticated call must fail closed
    const unauthRes = await runServerActionWithCookie("", () =>
      listActiveRunsByTagsAction([`social-post:${crypto.randomUUID()}`])
    )
    assert.equal(unauthRes.success, false)
    assert.match(unauthRes.error ?? "", /Unauthorized/i)

    // Provision disposable staff & super_admin accounts
    const suffix = crypto.randomUUID().slice(0, 8)
    const password = `StrongPass!${suffix}99`
    const staffEmail = `fjobs-staff-${suffix}@alramlahtravels.test`
    const adminEmail = `fjobs-admin-${suffix}@alramlahtravels.test`

    const staffUser = await provisionStaffAccountInternal({
      name: "F-JOBS Staff Consultant",
      email: staffEmail,
      password,
      role: "staff",
      mustChangePassword: false,
    })
    createdUserIds.push(staffUser.id)

    const superAdminUser = await provisionStaffAccountInternal({
      name: "F-JOBS Super Admin",
      email: adminEmail,
      password,
      role: "super_admin",
      mustChangePassword: false,
    })
    createdUserIds.push(superAdminUser.id)

    const staffCookie = await signInAndExtractCookie(staffEmail, password)
    const adminCookie = await signInAndExtractCookie(adminEmail, password)

    // Arbitrary / unallowlisted / non-existent entity tags must be rejected
    const badPrefixRes = await runServerActionWithCookie(staffCookie, () =>
      listActiveRunsByTagsAction(["secret-internal:token-dump"])
    )
    assert.equal(badPrefixRes.success, false)
    assert.match(badPrefixRes.error ?? "", /Forbidden/i)

    const nonExistentPostRes = await runServerActionWithCookie(staffCookie, () =>
      listActiveRunsByTagsAction([`social-post:${crypto.randomUUID()}`])
    )
    assert.equal(nonExistentPostRes.success, false)
    assert.match(nonExistentPostRes.error ?? "", /does not exist/i)

    // Insert real scheduled post & verify authorized rehydration succeeds
    const [realPost] = await db
      .insert(scheduledPosts)
      .values({
        caption: `Realtime Scoped Post ${suffix}`,
        postType: "single_image",
        postFormat: "FEED",
        mediaUrls: ["https://cdn.example.com/posters/rt-test.jpg"],
        socialJpegUrls: ["https://cdn.example.com/posters/rt-test.jpg"],
        status: "scheduled",
        scheduledFor: new Date(Date.now() + 3600_000),
      })
      .returning({ id: scheduledPosts.id })
    createdPostIds.push(realPost.id)

    const scopedRunId = `inline_publish-social-post_${suffix}`
    setLocalRunProgressSnapshot(
      scopedRunId,
      {
        stage: "publishing_targets",
        progress: 50,
        label: "Publishing post...",
        detail: "Publishing post...",
        updatedAt: new Date().toISOString(),
      },
      { taskType: "publish-social-post", entityId: realPost.id }
    )
    recordLocalRunTags(scopedRunId, [`social-post:${realPost.id}`])

    const validPostTagRes = await runServerActionWithCookie(staffCookie, () =>
      listActiveRunsByTagsAction([`social-post:${realPost.id}`])
    )
    assert.equal(
      validPostTagRes.success,
      true,
      validPostTagRes.error ?? "Expected authorized social-post tag rehydration to pass"
    )
    assert.equal(validPostTagRes.activeRuns.length, 1)
    assert.equal(validPostTagRes.activeRuns[0]?.runId, scopedRunId)

    // Vendor-sync tags must reject 'staff' and allow 'super_admin'
    const [supplier] = await db
      .insert(suppliers)
      .values({
        name: `RT Supplier ${suffix}`,
        slug: `rt-sup-${suffix}`,
        codePrefix: `RT${suffix.slice(0, 4).toUpperCase()}`,
        vendorAdapter: "manual",
      })
      .returning({ id: suppliers.id })
    createdSupplierIds.push(supplier.id)

    const staffVendorTagRes = await runServerActionWithCookie(
      staffCookie,
      () => mintRealtimeTagPublicTokenAction([`vendor-sync:${supplier.id}`])
    )
    assert.equal(staffVendorTagRes.success, false)
    assert.match(staffVendorTagRes.error ?? "", /Super Administrator/i)

    const adminVendorTagRes = await runServerActionWithCookie(
      adminCookie,
      () => mintRealtimeTagPublicTokenAction([`vendor-sync:${supplier.id}`])
    )
    assert.equal(adminVendorTagRes.success, true)

    const syncProgress = await runServerActionWithCookie(
      staffCookie,
      () => getTaskRunProgressAction(scopedRunId)
    )
    assert.equal(syncProgress.success, true)

    // Reject "latest" and >25 batch runIds
    const latestRes = await runServerActionWithCookie(staffCookie, () =>
      mintRealtimeRunPublicTokenAction("latest")
    )
    assert.equal(latestRes.success, false)

    const oversizedBatch = Array.from(
      { length: 26 },
      (_, i) => `inline_run_batch_${i}`
    )
    const batchRes = await runServerActionWithCookie(staffCookie, () =>
      mintBatchRealtimePublicTokenAction(oversizedBatch)
    )
    assert.equal(batchRes.success, false)
    assert.match(batchRes.error ?? "", /25/)
  })

  it("keys localProgressStore strictly by (taskType, entityId, runId) and never leaks global 'latest' snapshots across entities", () => {
    clearLocalRunProgressForTests()

    const entityA = crypto.randomUUID()
    const entityB = crypto.randomUUID()
    const runA = "inline_pub_run_a"
    const runB = "inline_pub_run_b"

    setLocalRunProgressSnapshot(
      runA,
      {
        stage: "publishing_targets",
        progress: 30,
        label: "Publishing A",
        detail: "Entity A confidential post",
        updatedAt: new Date().toISOString(),
      },
      { taskType: "publish-social-post", entityId: entityA }
    )

    setLocalRunProgressSnapshot(
      runB,
      {
        stage: "publishing_targets",
        progress: 80,
        label: "Publishing B",
        detail: "Entity B confidential post",
        updatedAt: new Date().toISOString(),
      },
      { taskType: "publish-social-post", entityId: entityB }
    )

    // Unscoped / 'latest' lookups must return null
    assert.equal(getLocalRunProgressSnapshot(""), null)
    assert.equal(getLocalRunProgressSnapshot("latest"), null)

    // Scoped lookups isolate Entity A vs Entity B strictly
    const snapA = getLocalRunProgressSnapshot(runA, {
      taskType: "publish-social-post",
      entityId: entityA,
    })
    const snapB = getLocalRunProgressSnapshot(runB, {
      taskType: "publish-social-post",
      entityId: entityB,
    })
    assert.equal(snapA?.detail, "Entity A confidential post")
    assert.equal(snapB?.detail, "Entity B confidential post")

    // Cross-entity mismatch (requesting runA under entityB) MUST return null
    const crossLeakAttempt = getLocalRunProgressSnapshot(runA, {
      taskType: "publish-social-post",
      entityId: entityB,
    })
    assert.equal(
      crossLeakAttempt,
      null,
      "Cross-entity lookup must fail closed and return null"
    )
  })

  it("contains zero next/cache (revalidatePath / revalidateTag) or 'use server' action imports across all trigger/*.task.ts files", async () => {
    const triggerDir = path.join(process.cwd(), "trigger")
    const entries = await readdir(triggerDir)
    const taskFiles = entries.filter((f) => f.endsWith(".task.ts"))
    assert.ok(
      taskFiles.length >= 2,
      "Expected surviving OD-12 Trigger task files to be scanned"
    )

    for (const file of taskFiles) {
      const content = await readFile(path.join(triggerDir, file), "utf8")
      assert.equal(
        /next\/cache|revalidatePath|revalidateTag/.test(content),
        false,
        `trigger/${file} must NOT import next/cache (revalidatePath/revalidateTag)`
      )
      assert.equal(
        /@\/app\/actions\//.test(content),
        false,
        `trigger/${file} must NOT import 'use server' modules from @/app/actions/*`
      )
    }
  })
})
