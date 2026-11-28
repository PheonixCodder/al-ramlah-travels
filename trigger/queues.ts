import { queue } from "@trigger.dev/sdk"

/**
 * Bounds concurrent outbound media uploads across Core 5 social channels
 * (Instagram, Facebook Pages, TikTok, YouTube, and Google Business Profile).
 */
export const socialPublishQueue = queue({
  name: "social-publish-queue",
  concurrencyLimit: 5,
})

/**
 * Overlap guard (`concurrencyLimit: 1`) for scheduled maintenance, token refresh, SLA, and
 * retention cron jobs (`T-074`).
 */
export const scheduledMaintenanceQueue = queue({
  name: "scheduled-maintenance-queue",
  concurrencyLimit: 1,
})
