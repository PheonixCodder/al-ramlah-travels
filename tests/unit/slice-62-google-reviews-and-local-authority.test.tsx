import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { LocalAuthorityKitCard } from "@/components/admin/settings/local-authority-kit-card"
import { GoogleReviewQrCard } from "@/components/public/google-review-qr-card"
import {
  BRAND_GOOGLE_REVIEW_URL,
  BRAND_MAPS_EMBED_URL,
  BRAND_PRIMARY_WHATSAPP_E164,
} from "@/lib/constants/brand"
import {
  AL_RAMLAH_LOCAL_SEO_GROWTH_CHECKLIST,
  buildPostTripGoogleReviewWaMeHref,
  buildPostTripGoogleReviewWhatsappMessage,
  evaluatePostTripReviewEligibility,
  formatPlainTextNapCitationBlock,
  generateGoogleReviewQrSvg,
  GOOGLE_REVIEW_AUDIT_ACTION,
  PAKISTAN_NAP_CITATION_DIRECTORIES,
  STANDARDIZED_ASKARI_10_NAP_PROFILE,
} from "@/lib/seo/google-review-qr"

describe("Slice 62 (Spec 0042): Post-Trip Google Review Engine & Local Authority Kit", () => {
  it("Spec 0042 AC-1: generates deterministic Haramain SVG QR codes for BRAND_GOOGLE_REVIEW_URL without external network trackers", async () => {
    // covers: Spec 0042 AC-1
    const svg = await generateGoogleReviewQrSvg()
    expect(svg).toContain("<svg")
    expect(svg).toContain("#0A3622")
    expect(svg).toContain("#FAF7F0")
    expect(svg).not.toMatch(/<img|<script|https:\/\/(?!www\.w3\.org)/i)
    expect(GOOGLE_REVIEW_AUDIT_ACTION).toBe("application.google_review_requested")
  })

  it("Spec 0042 AC-1 & OD-10: builds neutral, policy-compliant post-trip WhatsApp invitations and E.164 wa.me links with zero star-gating or incentives", () => {
    // covers: Spec 0042 AC-1, AC-2
    const msg = buildPostTripGoogleReviewWhatsappMessage({
      customerName: "Tariq Mahmood",
      referenceNumber: "ART-2026-0091",
    })

    expect(msg).toContain("Assalamu Alaikum Tariq Mahmood")
    expect(msg).toContain("Umrah Mubarak")
    expect(msg).toContain("ART-2026-0091")
    expect(msg).toContain(BRAND_GOOGLE_REVIEW_URL)
    expect(msg).toContain("honest review")
    expect(msg.toLowerCase()).not.toMatch(/5-star|five star|discount|cashback|gift/)

    const waHref = buildPostTripGoogleReviewWaMeHref({
      customerWhatsappOrPhone: "0300 1234567",
      customerName: "Tariq Mahmood",
      referenceNumber: "ART-2026-0091",
    })
    expect(waHref).not.toBeNull()
    expect(waHref).toContain("https://wa.me/923001234567?text=")
    expect(decodeURIComponent(waHref!)).toContain(BRAND_GOOGLE_REVIEW_URL)
  })

  it("Spec 0042 AC-3: evaluates PKT post-return 48h-14d auto-cron eligibility deterministically", () => {
    // covers: Spec 0042 AC-3
    const refNow = new Date("2026-12-10T06:00:00Z") // 11:00 PKT on 2026-12-10

    const upcoming = evaluatePostTripReviewEligibility("2026-12-13", refNow)
    expect(upcoming.isReturned).toBe(false)
    expect(upcoming.isEligibleForAutoCron).toBe(false)
    expect(upcoming.daysSinceReturn).toBe(-3)

    const returnedYesterday = evaluatePostTripReviewEligibility("2026-12-09", refNow)
    expect(returnedYesterday.isReturned).toBe(true)
    expect(returnedYesterday.isEligibleForAutoCron).toBe(false)
    expect(returnedYesterday.daysSinceReturn).toBe(1)

    const returned48hAgo = evaluatePostTripReviewEligibility("2026-12-08", refNow)
    expect(returned48hAgo.isReturned).toBe(true)
    expect(returned48hAgo.isEligibleForAutoCron).toBe(true)
    expect(returned48hAgo.daysSinceReturn).toBe(2)

    const returned14dAgo = evaluatePostTripReviewEligibility("2026-11-26", refNow)
    expect(returned14dAgo.isEligibleForAutoCron).toBe(true)
    expect(returned14dAgo.daysSinceReturn).toBe(14)

    const returned20dAgo = evaluatePostTripReviewEligibility("2026-11-20", refNow)
    expect(returned20dAgo.isReturned).toBe(true)
    expect(returned20dAgo.isEligibleForAutoCron).toBe(false)

    const flexible = evaluatePostTripReviewEligibility(null, refNow)
    expect(flexible.hasReturnDate).toBe(false)
    expect(flexible.isEligibleForAutoCron).toBe(false)
  })

  it("Spec 0042 AC-1 & AC-4 + Spec 0050 AC-5: exposes character-accurate Askari 10 NAP profile, 20 authoritative Pakistan & global citation directories, and 4-phase local SEO growth checklist", () => {
    // covers: Spec 0042 AC-1, AC-4, Spec 0050 AC-5
    expect(PAKISTAN_NAP_CITATION_DIRECTORIES).toHaveLength(20)
    expect(AL_RAMLAH_LOCAL_SEO_GROWTH_CHECKLIST).toHaveLength(6)
    expect(STANDARDIZED_ASKARI_10_NAP_PROFILE.postalCode).toBe("54810")
    expect(STANDARDIZED_ASKARI_10_NAP_PROFILE.primaryPhoneE164).toBe(
      BRAND_PRIMARY_WHATSAPP_E164
    )
    expect(STANDARDIZED_ASKARI_10_NAP_PROFILE.googleMapsCidUrl).toBe(
      BRAND_MAPS_EMBED_URL
    )
    expect(
      STANDARDIZED_ASKARI_10_NAP_PROFILE.shortDescription160.length
    ).toBeLessThanOrEqual(160)

    const plainBlock = formatPlainTextNapCitationBlock()
    expect(plainBlock).toContain("Office No. 38, Street 1, Sector C, Askari 10")
    expect(plainBlock).toContain("https://alramlahtravels.com")
    expect(plainBlock).toContain(BRAND_GOOGLE_REVIEW_URL)
  })

  it("Spec 0042 AC-4: renders GoogleReviewQrCard and LocalAuthorityKitCard with ArabicText RTL, scannable QR, live NTN/DTS badges, and zero fake ratings", async () => {
    // covers: Spec 0042 AC-4
    const qrSvg = await generateGoogleReviewQrSvg()
    const publicCardHtml = renderToStaticMarkup(
      React.createElement(GoogleReviewQrCard, {
        qrSvg,
        variant: "contact",
      })
    )

    expect(publicCardHtml).toContain("<svg")
    expect(publicCardHtml).toContain(BRAND_GOOGLE_REVIEW_URL)
    expect(publicCardHtml).toContain('lang="ar"')
    expect(publicCardHtml).toContain('dir="rtl"')
    expect(publicCardHtml.toLowerCase()).not.toMatch(
      /aggregaterating|4\.9\s*\/?\s*5|5\.0\s*★/
    )

    const adminKitHtml = renderToStaticMarkup(
      React.createElement(LocalAuthorityKitCard, {
        dtsLicense: "DTS-LHR-9988",
        moraLicense: "",
        iataCode: "",
        ntnNumber: "1234567-8",
      })
    )
    expect(adminKitHtml).toContain("DTS-LHR-9988")
    expect(adminKitHtml).toContain("1234567-8")
    expect(adminKitHtml).toContain("Bing Places")
    expect(adminKitHtml).toContain("Lahore Chamber of Commerce")
    expect(adminKitHtml).toContain("Runbook RB-13")
    expect(adminKitHtml).toContain("20-Directory")
    expect(adminKitHtml.toLowerCase()).not.toMatch(
      /aggregaterating|4\.9\s*\/?\s*5|5\.0\s*★/
    )
  })
})
