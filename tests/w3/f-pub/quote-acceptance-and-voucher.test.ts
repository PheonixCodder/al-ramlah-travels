import assert from "node:assert/strict"
import crypto from "node:crypto"
import { after, describe, it } from "node:test"
import { eq, inArray } from "drizzle-orm"
import { closeDatabasePool, db } from "../../../db"
import * as schema from "../../../db/schema"
import {
  DEPOSIT_PAID_PAYMENT_STATUS,
  REVISION_REQUESTED_STATUS,
} from "../../../db/schema/applications"
import {
  lookupApplicationStatus,
  respondToApplicationQuoteAction,
} from "../../../app/actions/applications"
import {
  buildQrSvgPath,
  resolvePublicVoucherByToken,
} from "../../../components/public/voucher-loader"

describe("F-PUB T-017 (OD-04): Pilgrim Quote Acceptance, Revision Loop & Signed Capability Voucher", () => {
  const createdAppIds: string[] = []

  after(async () => {
    if (createdAppIds.length > 0) {
      await db
        .delete(schema.applicationPayments)
        .where(inArray(schema.applicationPayments.applicationId, createdAppIds))
      await db
        .delete(schema.applications)
        .where(inArray(schema.applications.id, createdAppIds))
    }
    await closeDatabasePool()
  })

  it("supports Request Revision -> Accept Quote -> OD-04 Deposit-Gated Capability Voucher with QR SVG", async () => {
    const ref = `ART-20261114-${crypto.randomBytes(5).toString("hex").toUpperCase()}`
    const [app] = await db
      .insert(schema.applications)
      .values({
        referenceNumber: ref,
        source: "custom_builder",
        presetMode: "complete_umrah",
        status: "quoted",
        customerName: "Syed Bilal Raza",
        customerPhone: "+923214445566",
        customerWhatsapp: "+923214445566",
        customerCity: "Lahore",
        adults: 2,
        children: 0,
        infants: 0,
        totalPassportCount: 2,
        bedAndSeatCount: 2,
        includeVisa: true,
        includeFlights: true,
        includeHotels: true,
        includeTransport: true,
        includeZiyarat: true,
        ksaArrivalDate: "2027-01-10",
        ksaDepartureDate: "2027-01-20",
        totalKsaDays: 11,
        entryAirport: "JED",
        exitAirport: "MED",
        agreedTotalPkr: 1000000,
        depositRequiredPkr: 350000,
        amountPaidPkr: 0,
        paymentStatus: "unpaid",
        quoteSentAt: new Date(),
      })
      .returning()

    assert.ok(app)
    createdAppIds.push(app.id)

    // 1. Wrong phone is rejected uniformly
    const badPhoneRes = await respondToApplicationQuoteAction({
      referenceNumber: ref,
      customerPhone: "03009998888",
      decision: "accept",
      _testIp: "198.51.100.41",
    })
    assert.equal(badPhoneRes.success, false)

    // 2. Request Revision transitions status to REVISION_REQUESTED_STATUS, stores customer notes & audit log
    const revRes = await respondToApplicationQuoteAction({
      referenceNumber: ref,
      customerPhone: "0321 4445566",
      decision: "request_revision",
      revisionNotes: "Please upgrade Makkah hotel to Swissotel Clock Tower view.",
      _testIp: "198.51.100.42",
    })
    assert.equal(revRes.success, true, revRes.error)
    assert.equal(revRes.status, String(REVISION_REQUESTED_STATUS))
    assert.equal(revRes.voucherUrl, null)
    assert.equal(revRes.voucherGateState, "locked")

    const afterRevApp = await db.query.applications.findFirst({
      where: eq(schema.applications.id, app.id),
    })
    assert.equal(afterRevApp?.status, REVISION_REQUESTED_STATUS)
    assert.equal(
      afterRevApp?.revisionNotesCustomer,
      "Please upgrade Makkah hotel to Swissotel Clock Tower view."
    )

    const revAuditRows = await db
      .select()
      .from(schema.auditLogs)
      .where(eq(schema.auditLogs.entityId, app.id))
    assert.ok(
      revAuditRows.some((r) => r.action === "pilgrim.quote.revision_requested")
    )

    // 3. Accept Quote confirms pilgrim acceptance (Spec 0034 AC-1) while keeping
    //    status='quoted' with zero voucherToken or seat locks until Admin approves dossier & verifies payment
    const badTotalRes = await respondToApplicationQuoteAction({
      referenceNumber: ref,
      customerPhone: "03214445566",
      decision: "accept",
      expectedAgreedTotalPkr: 950000,
      _testIp: "198.51.100.43",
    })
    assert.equal(badTotalRes.success, false)

    const acceptRes = await respondToApplicationQuoteAction({
      referenceNumber: ref,
      customerPhone: "03214445566",
      decision: "accept",
      expectedAgreedTotalPkr: 1000000,
      _testIp: "198.51.100.43",
    })
    assert.equal(acceptRes.success, true, acceptRes.error)
    assert.equal(acceptRes.status, "quoted")
    assert.equal(acceptRes.quoteAcceptedByCustomer, true)
    assert.equal(acceptRes.voucherUrl, null)
    assert.equal(acceptRes.voucherGateState, "unapproved")

    const acceptedApp = await db.query.applications.findFirst({
      where: eq(schema.applications.id, app.id),
    })
    assert.equal(acceptedApp?.status, "quoted")
    assert.equal(acceptedApp?.voucherToken ?? null, null)
    const acceptAuditRows = await db
      .select()
      .from(schema.auditLogs)
      .where(eq(schema.auditLogs.entityId, app.id))
    assert.ok(
      acceptAuditRows.some((r) => r.action === "pilgrim.quote.accepted")
    )

    // 4. Admin approves booking & mints capability token, while unpaid voucher stays locked 403 awaiting_deposit (OD-04)
    const mintedToken = crypto.randomBytes(24).toString("base64url")
    await db
      .update(schema.applications)
      .set({
        status: "approved",
        approvedAt: new Date(),
        voucherToken: mintedToken,
      })
      .where(eq(schema.applications.id, app.id))

    const unpaidVoucher = await resolvePublicVoucherByToken(mintedToken)
    assert.equal(unpaidVoucher.allowed, false)
    assert.equal(unpaidVoucher.httpStatus, 403)
    if (!unpaidVoucher.allowed && unpaidVoucher.httpStatus === 403) {
      assert.equal(unpaidVoucher.reason, "awaiting_deposit")
    }

    // 5. Unknown or tampered tokens return 404 invalid_token
    const tamperedToken = `${mintedToken.slice(0, -2)}ZZ`
    const invalidRes = await resolvePublicVoucherByToken(tamperedToken)
    assert.equal(invalidRes.allowed, false)
    assert.equal(invalidRes.httpStatus, 404)

    // 6. Verified deposit payment row in application_payments + deposit_paid unlocks voucher cleanly (Spec 0034 AC-4)
    await db.insert(schema.applicationPayments).values({
      applicationId: app.id,
      amountPkr: 350000,
      paymentMethod: "bank_transfer",
      verifiedAt: new Date(),
    })
    await db
      .update(schema.applications)
      .set({
        paymentStatus: DEPOSIT_PAID_PAYMENT_STATUS,
        amountPaidPkr: 350000,
      })
      .where(eq(schema.applications.id, app.id))

    const depositVoucher = await resolvePublicVoucherByToken(mintedToken)
    assert.equal(depositVoucher.allowed, true)
    if (depositVoucher.allowed) {
      assert.equal(depositVoucher.httpStatus, 200)
      assert.equal(
        depositVoucher.paymentBanner,
        "DEPOSIT VERIFIED — BALANCE DUE"
      )
      assert.equal(depositVoucher.amountPaidPkr, 350000)
      assert.equal(depositVoucher.balanceDuePkr, 650000)
      assert.ok(depositVoucher.qrSpec.pathData.startsWith("M"))
      assert.ok(depositVoucher.qrSpec.viewBoxSize >= 25)
    }

    // Status tracker now exposes the unlocked capability URL
    const statusUnlocked = await lookupApplicationStatus({
      referenceNumber: ref,
      customerPhone: "03214445566",
      _testIp: "198.51.100.44",
    })
    assert.equal(statusUnlocked.success, true)
    assert.equal(
      statusUnlocked.application?.voucherUrl,
      `/voucher/${encodeURIComponent(mintedToken)}`
    )
    assert.equal(statusUnlocked.application?.voucherGateState, "unlocked")

    // 7. Full settlement in application_payments ('paid_in_full', sum = 1000000) -> 'PAID IN FULL' with 0 balance due
    await db.insert(schema.applicationPayments).values({
      applicationId: app.id,
      amountPkr: 650000,
      paymentMethod: "bank_transfer",
      verifiedAt: new Date(),
    })
    await db
      .update(schema.applications)
      .set({
        paymentStatus: "paid_in_full",
        amountPaidPkr: 1000000,
      })
      .where(eq(schema.applications.id, app.id))

    const paidFullVoucher = await resolvePublicVoucherByToken(mintedToken)
    assert.equal(paidFullVoucher.allowed, true)
    if (paidFullVoucher.allowed) {
      assert.equal(paidFullVoucher.paymentBanner, "PAID IN FULL")
      assert.equal(paidFullVoucher.balanceDuePkr, 0)
    }

    // Pure QR SVG generator sanity check
    const qr = buildQrSvgPath("https://alramlahtravels.com/voucher/test-token-1234567890")
    assert.ok(qr.pathData.includes("h1v1h-1z"))
  })

  it("blocks accepting a booking when agreedTotalPkr <= 0", async () => {
    const ref = `ART-20261114-${crypto.randomBytes(5).toString("hex").toUpperCase()}`
    const [app] = await db
      .insert(schema.applications)
      .values({
        referenceNumber: ref,
        source: "custom_builder",
        presetMode: "visa_only",
        status: "quoted",
        customerName: "Zero Total Pilgrim",
        customerPhone: "+923331234567",
        customerWhatsapp: "+923331234567",
        customerCity: "Lahore",
        adults: 1,
        children: 0,
        infants: 0,
        totalPassportCount: 1,
        bedAndSeatCount: 1,
        agreedTotalPkr: 0,
        paymentStatus: "unpaid",
      })
      .returning()
    assert.ok(app)
    createdAppIds.push(app.id)

    const res = await respondToApplicationQuoteAction({
      referenceNumber: ref,
      customerPhone: "03331234567",
      decision: "accept",
      _testIp: "198.51.100.49",
    })
    assert.equal(res.success, false)
    assert.match(res.error ?? "", /confirmed PKR total/i)
  })
})
