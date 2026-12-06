import { NextResponse, type NextRequest } from "next/server"
import { parseSentryDsn } from "@/lib/observability/privacy"
import { enforceRateLimit, extractClientIp, hashIp } from "@/lib/rate-limit"

/**
 * First-party DSN-verified Sentry Envelope Tunnel (`POST /api/monitoring` — `Spec 0037`).
 *
 * Keeps browser crash reports strictly on `'self'` under `proxy.ts`'s Content-Security-Policy
 * (`connect-src 'self'`), resists ad-blockers, and rejects envelopes targeting foreign Sentry
 * DSNs or exceeding `256 KB` so the tunnel can never be abused as an open relay.
 */

export const MAX_SENTRY_ENVELOPE_BYTES = 256 * 1024

function resolveAllowedSentryDsn(
  env: NodeJS.ProcessEnv = process.env
): ReturnType<typeof parseSentryDsn> {
  return parseSentryDsn(env.NEXT_PUBLIC_SENTRY_DSN || env.SENTRY_DSN)
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const configuredDsn = resolveAllowedSentryDsn()
  if (!configuredDsn) {
    return new NextResponse(null, { status: 204 })
  }

  const contentLengthHeader = request.headers.get("content-length")
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader)
    if (
      Number.isFinite(contentLength) &&
      contentLength > MAX_SENTRY_ENVELOPE_BYTES
    ) {
      return NextResponse.json(
        { error: "Sentry envelope exceeds maximum allowed size (256 KB)." },
        { status: 413 }
      )
    }
  }

  const clientIp = extractClientIp(request.headers)
  const rl = await enforceRateLimit("public:sentry-tunnel", hashIp(clientIp), {
    max: 60,
    windowSec: 60,
    useMemoryOnly: true,
  })
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSec) },
      }
    )
  }

  let rawBody: ArrayBuffer
  try {
    rawBody = await request.arrayBuffer()
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    )
  }

  if (rawBody.byteLength === 0) {
    return NextResponse.json(
      { error: "Empty Sentry envelope." },
      { status: 400 }
    )
  }
  if (rawBody.byteLength > MAX_SENTRY_ENVELOPE_BYTES) {
    return NextResponse.json(
      { error: "Sentry envelope exceeds maximum allowed size (256 KB)." },
      { status: 413 }
    )
  }

  const decoder = new TextDecoder("utf-8")
  const previewChunk = decoder.decode(
    rawBody.slice(0, Math.min(rawBody.byteLength, 4096))
  )
  const newlineIndex = previewChunk.indexOf("\n")
  const headerLine = (
    newlineIndex >= 0 ? previewChunk.slice(0, newlineIndex) : previewChunk
  ).trim()

  let headerJson: { dsn?: unknown }
  try {
    headerJson = JSON.parse(headerLine) as { dsn?: unknown }
  } catch {
    return NextResponse.json(
      { error: "Malformed Sentry envelope header JSON." },
      { status: 400 }
    )
  }

  const envelopeDsn =
    typeof headerJson.dsn === "string" ? parseSentryDsn(headerJson.dsn) : null

  if (!envelopeDsn) {
    return NextResponse.json(
      { error: "Missing or invalid DSN in Sentry envelope header." },
      { status: 400 }
    )
  }

  if (
    envelopeDsn.host !== configuredDsn.host ||
    envelopeDsn.projectId !== configuredDsn.projectId ||
    envelopeDsn.publicKey !== configuredDsn.publicKey
  ) {
    return NextResponse.json(
      { error: "Envelope DSN does not match configured project." },
      { status: 403 }
    )
  }

  const upstreamUrl = `https://${configuredDsn.host}/api/${configuredDsn.projectId}/envelope/`
  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-sentry-envelope",
      },
      body: rawBody,
    })

    return NextResponse.json(
      { status: upstreamRes.ok ? "ok" : "upstream_rejected" },
      { status: upstreamRes.ok ? 200 : 502 }
    )
  } catch {
    return NextResponse.json(
      { error: "Upstream Sentry ingestion unreachable." },
      { status: 502 }
    )
  }
}
