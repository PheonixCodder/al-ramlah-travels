import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { describe, it } from "node:test"

import { assertAuditSafeEnvironment } from "../../helpers/audit-guard"
import {
  isValidSocialComposerMediaUrl,
  normalizeCampaignsTab,
} from "../../../components/admin/hubs/campaigns-hub-client"

if (process.env.NODE_ENV === "test") {
  for (const key of [
    "R2_ACCOUNT_ID",
    "R2_SECRET_ACCESS_KEY",
    "CLOUDFLARE_API_TOKEN",
    "META_APP_SECRET",
    "TRIGGER_SECRET_KEY",
    "OPENROUTER_API_KEY",
    "GEMINI_API_KEY",
    "GOOGLE_GENERATIVE_AI_API_KEY",
    "OPENAI_API_KEY",
    "FACEBOOK_CLIENT_SECRET",
    "TIKTOK_CLIENT_SECRET",
    "GOOGLE_OAUTH_CLIENT_SECRET",
    "COMPOSIO_API_KEY",
  ]) {
    process.env[key] = ""
  }
}
assertAuditSafeEnvironment()

describe("F-SOCIAL T-071 & OD-12: Pure Core 5 Campaigns Hub Guards, RBAC & Bounded SSR", () => {
  it("T-071a: normalizes Campaigns Hub tab aliases exclusively to the Core 5 Social Scheduler", () => {
    assert.equal(normalizeCampaignsTab("social"), "social")
    assert.equal(normalizeCampaignsTab("calendar"), "social")
    assert.equal(normalizeCampaignsTab("whatsapp"), "social")
    assert.equal(normalizeCampaignsTab("outreach"), "social")
    assert.equal(normalizeCampaignsTab(undefined), "social")
  })

  it("T-071b: validates Core 5 composer HTTPS media URLs and rejects ephemeral blob:/data:/file: URIs", () => {
    assert.equal(
      isValidSocialComposerMediaUrl(
        "https://pub-12345.r2.dev/posters/ramadan.jpg"
      ).valid,
      true
    )
    assert.equal(
      isValidSocialComposerMediaUrl("blob:https://alramlahtravels.com/123")
        .valid,
      false
    )
    assert.equal(
      isValidSocialComposerMediaUrl("data:image/png;base64,AAAA").valid,
      false
    )
    assert.equal(
      isValidSocialComposerMediaUrl("http://insecure.example.com/a.jpg").valid,
      false
    )
  })

  it("T-071c: enforces Core 5 pure Campaigns Hub (zero WA linked-device/broadcast bloat), OD-07 super_admin UI guards, and bounded SSR pagination", () => {
    const hubSource = fs.readFileSync(
      path.resolve(
        process.cwd(),
        "components/admin/hubs/campaigns-hub-client.tsx"
      ),
      "utf8"
    )
    const ssrPageSource = fs.readFileSync(
      path.resolve(process.cwd(), "app/admin/(dashboard)/campaigns/page.tsx"),
      "utf8"
    )

    assert.doesNotMatch(hubSource, /whatsapp-linked-device/)
    assert.doesNotMatch(hubSource, /dispatchAutomatedWhatsappGroupsCampaignAction/)
    assert.match(hubSource, /retryFailedPostTargetAction/)
    assert.match(hubSource, /userRole === "super_admin"/)

    assert.match(ssrPageSource, /postsPageSize/)
    assert.match(ssrPageSource, /count\(\)/)
    assert.match(ssrPageSource, /sanitizeSocialIntegrationMetadataForClient/)
  })
})
