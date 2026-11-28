import "next/dist/server/node-environment-baseline"
import assert from "node:assert/strict"
import crypto from "node:crypto"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { after, describe, it } from "node:test"
import { AbortTaskRunError } from "@trigger.dev/sdk"
import { assertAuditSafeEnvironment } from "../../helpers/audit-guard"
import triggerConfig from "../../../trigger.config"
import {
  assertTriggerWorkerEnv,
  validateTriggerWorkerEnv,
} from "../../../lib/trigger/env"
import {
  composeDispatchIdempotencySeed,
  computePayloadContentHash,
  setTriggerDispatchTransportForTests,
  triggerByIdBackgroundOrInline,
} from "../../../trigger/dispatch"
import { publishSocialPostTask } from "../../../trigger/publish-social-post.task"
import {
  scheduledMaintenanceQueue,
  socialPublishQueue,
} from "../../../trigger/queues"

assertAuditSafeEnvironment()

describe("F-JOBS T-072 & OD-12: Trigger Config Logo Bundling + Env Checks, 2 Bounded Queues & 30d Idempotency Anti-Poisoning", () => {
  after(() => {
    setTriggerDispatchTransportForTests(null)
  })

  it("configures additionalFiles(['public/logo*']), sharp external, retries.enabledInDev=false, and startup env checks in trigger.config.ts", async () => {
    const rawConfigSource = await readFile(
      path.join(process.cwd(), "trigger.config.ts"),
      "utf8"
    )

    assert.match(rawConfigSource, /additionalFiles\(\{\s*files:\s*\["public\/logo\*"\]\s*\}\)/)
    assert.equal(triggerConfig.retries?.enabledInDev, false)
    assert.ok(triggerConfig.build?.external?.includes("sharp"))
    assert.ok(
      Array.isArray(triggerConfig.build?.extensions) &&
        triggerConfig.build.extensions.length >= 1,
      "Expected additionalFiles build extension in trigger.config.ts"
    )

    const missingCheck = validateTriggerWorkerEnv({
      NODE_ENV: "production",
    } as NodeJS.ProcessEnv)
    assert.equal(missingCheck.ok, false)
    assert.ok(missingCheck.missing.includes("DATABASE_URL"))
    assert.ok(missingCheck.missing.includes("ENCRYPTION_KEY"))
    assert.ok(missingCheck.missing.includes("R2_BUCKET_NAME"))

    assert.throws(
      () =>
        assertTriggerWorkerEnv({
          NODE_ENV: "production",
        } as NodeJS.ProcessEnv),
      (err) => err instanceof AbortTaskRunError
    )

    const validCheck = validateTriggerWorkerEnv({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://postgres:postgres@127.0.0.1:54329/audit",
      ENCRYPTION_KEY: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
      R2_ACCOUNT_ID: "acc_123",
      R2_ACCESS_KEY_ID: "key_123",
      R2_SECRET_ACCESS_KEY: "sec_123",
      R2_BUCKET_NAME: "alramlah",
      R2_PUBLIC_URL: "https://cdn.alramlahtravels.com",
    } as NodeJS.ProcessEnv)
    assert.equal(validCheck.ok, true)
  })

  it("attaches explicit bounded concurrency queues across the simplified OD-12 Trigger architecture", async () => {
    const allQueues = [socialPublishQueue, scheduledMaintenanceQueue]
    for (const q of allQueues) {
      assert.ok(q && typeof q.name === "string" && q.name.length > 0)
    }

    assert.equal(publishSocialPostTask.id, "publish-social-post")

    for (const file of ["publish-social-post.task.ts", "schedules.task.ts"]) {
      const content = await readFile(
        path.join(process.cwd(), "trigger", file),
        "utf8"
      )
      assert.match(
        content,
        /\bqueue:\s*[a-zA-Z0-9_]+Queue\b/,
        `Expected ${file} task to declare an explicit bounded queue`
      )
    }
  })

  it("prevents 30-day idempotency key poisoning when rescheduling posts, editing content, or retrying, and attaches tags/keys cleanly", async () => {
    const postId = crypto.randomUUID()
    const slotA = new Date("2027-03-10T06:00:00.000Z")
    const slotB = new Date("2027-03-11T11:00:00.000Z")

    const keyScheduleA = composeDispatchIdempotencySeed({
      idempotencyKey: `soc-post-run-${postId}`,
      scheduledFor: slotA,
    })
    const keyScheduleAAgain = composeDispatchIdempotencySeed({
      idempotencyKey: `soc-post-run-${postId}`,
      scheduledFor: slotA.toISOString(),
    })
    const keyScheduleB = composeDispatchIdempotencySeed({
      idempotencyKey: `soc-post-run-${postId}`,
      scheduledFor: slotB,
    })

    assert.equal(
      keyScheduleA,
      keyScheduleAAgain,
      "Same post + same schedule slot must produce identical idempotency seed"
    )
    assert.notEqual(
      keyScheduleA,
      keyScheduleB,
      "Rescheduling a post to a new slot must produce a distinct idempotency seed"
    )

    const hashV1 = computePayloadContentHash({
      postCode: "ART-MKH-001",
      retailQuadPkr: 315000,
    })
    const hashV2 = computePayloadContentHash({
      postCode: "ART-MKH-001",
      retailQuadPkr: 329000,
    })
    assert.notEqual(hashV1, hashV2)

    const renderKeyV1 = composeDispatchIdempotencySeed({
      idempotencyKey: "spotlight-render-ART-MKH-001",
      contentHash: hashV1,
    })
    const renderKeyV2 = composeDispatchIdempotencySeed({
      idempotencyKey: "spotlight-render-ART-MKH-001",
      contentHash: hashV2,
    })
    assert.notEqual(
      renderKeyV1,
      renderKeyV2,
      "Edited content must produce a distinct idempotency seed"
    )

    const prevSecret = process.env.TRIGGER_SECRET_KEY
    const prevNodeEnv = process.env.NODE_ENV
    let capturedOptions: Record<string, unknown> | undefined
    const entityTag = `social-post:${postId}`

    try {
      Reflect.set(process.env, "NODE_ENV", "development")
      process.env.TRIGGER_SECRET_KEY = "tr_dev_capture_concurrency"
      setTriggerDispatchTransportForTests({
        trigger: async (_taskId, _payload, options) => {
          capturedOptions = options
          return { id: "run_social_pub_1" }
        },
        triggerAndWait: async () => ({
          ok: true,
          id: "run_social_pub_1",
          output: {},
        }),
        batchTrigger: async () => ({ runs: [] }),
        createPublicToken: async () => "tok_social_1",
      })

      const res = await triggerByIdBackgroundOrInline({
        taskId: "publish-social-post",
        payload: { scheduledPostId: postId },
        isFutureScheduled: true,
        options: {
          idempotencyKey: `soc-post-run-${postId}`,
          scheduledFor: slotA,
          concurrencyKey: postId,
          tags: [entityTag],
        },
        inlineRunner: async () => ({ ok: true }),
      })

      assert.equal(res.mode, "cloud")
      assert.equal(capturedOptions?.concurrencyKey, postId)
      assert.ok(capturedOptions?.idempotencyKey)
      assert.deepEqual(capturedOptions?.tags, [entityTag])
    } finally {
      if (prevSecret === undefined) delete process.env.TRIGGER_SECRET_KEY
      else process.env.TRIGGER_SECRET_KEY = prevSecret
      if (prevNodeEnv === undefined) {
        Reflect.deleteProperty(process.env, "NODE_ENV")
      } else {
        Reflect.set(process.env, "NODE_ENV", prevNodeEnv)
      }
      setTriggerDispatchTransportForTests(null)
    }
  })
})
