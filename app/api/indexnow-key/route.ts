import crypto from "node:crypto"

export const dynamic = "force-dynamic"

const VALID_INDEXNOW_KEY_RE = /^[A-Za-z0-9-]{8,128}$/

function constantTimeKeyMatch(provided: string, expected: string): boolean {
  const bufA = Buffer.from(provided, "utf8")
  const bufB = Buffer.from(expected, "utf8")
  if (bufA.length === 0 || bufA.length !== bufB.length) {
    return false
  }
  return crypto.timingSafeEqual(bufA, bufB)
}

/**
 * Serves dynamic IndexNow domain ownership verification (`GET /:key.txt -> /api/indexnow-key?key=:key`).
 * Strictly matches `process.env.INDEXNOW_KEY` in constant time and returns `404` otherwise.
 */
export async function GET(request: Request): Promise<Response> {
  const configuredKey = process.env.INDEXNOW_KEY?.trim() ?? ""
  if (!VALID_INDEXNOW_KEY_RE.test(configuredKey)) {
    return new Response("Not Found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    })
  }

  let providedKey = ""
  try {
    const parsed = new URL(request.url)
    providedKey = parsed.searchParams.get("key")?.trim() ?? ""
  } catch {
    providedKey = ""
  }

  if (
    !VALID_INDEXNOW_KEY_RE.test(providedKey) ||
    !constantTimeKeyMatch(providedKey, configuredKey)
  ) {
    return new Response("Not Found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    })
  }

  return new Response(configuredKey, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  })
}
