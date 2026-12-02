import "../setup/hermetic-env"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  INDEXNOW_ENDPOINT,
  isIndexNowEnabled,
  normalizeIndexNowUrls,
  notifyIndexNow,
} from "@/lib/seo/indexnow"
import { CANONICAL_ORIGIN } from "@/lib/seo/metadata"
import {
  PUBLIC_SEO_PATHS,
  revalidatePublicSeoPaths,
} from "@/lib/seo/revalidate-public"

const UNIT_DIR = path.dirname(fileURLToPath(import.meta.url))
const WEB_DIR = path.resolve(UNIT_DIR, "../..")

const INDEXNOW_KEY = "4e9a7c21d6b84f13a0e5c8d2f7b41963"

afterEach(() => {
  vi.restoreAllMocks()
})

describe("Spec 0033 Task 1: IndexNow Automation & Ramadan Path Registration", () => {
  // covers: AC-5
  it("AC-5: serves exact 32-char hex IndexNow verification key file in public/", () => {
    const keyFilePath = path.join(WEB_DIR, "public", `${INDEXNOW_KEY}.txt`)
    expect(fs.existsSync(keyFilePath)).toBe(true)
    const content = fs.readFileSync(keyFilePath, "utf8")
    expect(content).toBe(INDEXNOW_KEY)
  })

  // covers: AC-3, AC-4
  it("AC-3 & AC-4: registers /ramadan-umrah-2027 in PUBLIC_SEO_PATHS and safely runs revalidatePublicSeoPaths outside request scope", () => {
    expect(PUBLIC_SEO_PATHS).toContain("/ramadan-umrah-2027")
    expect(PUBLIC_SEO_PATHS).toHaveLength(23)

    const fetchSpy = vi.spyOn(globalThis, "fetch")
    expect(() =>
      revalidatePublicSeoPaths(["ramadan-2027-special", "/group-tickets"])
    ).not.toThrow()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  // covers: AC-4
  it("AC-4: gates isIndexNowEnabled strictly to production + production Vercel deployment + non-empty key", () => {
    expect(
      isIndexNowEnabled({
        NODE_ENV: "test",
        INDEXNOW_KEY,
      })
    ).toBe(false)

    expect(
      isIndexNowEnabled({
        NODE_ENV: "development",
        INDEXNOW_KEY,
      })
    ).toBe(false)

    expect(
      isIndexNowEnabled({
        NODE_ENV: "production",
        VERCEL: "1",
        VERCEL_ENV: "preview",
        INDEXNOW_KEY,
      })
    ).toBe(false)

    expect(
      isIndexNowEnabled({
        NODE_ENV: "production",
        VERCEL: "1",
        VERCEL_ENV: "development",
        INDEXNOW_KEY,
      })
    ).toBe(false)

    expect(
      isIndexNowEnabled({
        NODE_ENV: "production",
        VERCEL: "1",
        VERCEL_ENV: "production",
      })
    ).toBe(false)

    expect(
      isIndexNowEnabled({
        NODE_ENV: "production",
        VERCEL: "1",
        VERCEL_ENV: "production",
        INDEXNOW_KEY: "   ",
      })
    ).toBe(false)

    expect(
      isIndexNowEnabled({
        NODE_ENV: "production",
        VERCEL: "1",
        VERCEL_ENV: "production",
        INDEXNOW_KEY,
      })
    ).toBe(true)

    expect(
      isIndexNowEnabled({
        NODE_ENV: "production",
        INDEXNOW_KEY,
      })
    ).toBe(true)
  })

  // covers: AC-4
  it("AC-4: normalizeIndexNowUrls resolves apex paths, rejects non-apex hosts, filters /sitemap.xml & dynamic routes, strips query/hash, deduplicates, and caps at 100", () => {
    const normalized = normalizeIndexNowUrls([
      "/",
      "https://alramlahtravels.com/",
      "/umrah-packages?utm_source=bing#hero",
      "https://alramlahtravels.com/umrah-packages/",
      "/ramadan-umrah-2027",
      "/sitemap.xml",
      "https://alramlahtravels.com/sitemap.xml?refresh=1",
      "/hotels/[city]",
      "/umrah-packages/[slug]",
      "/hotels/%5Bcity%5D",
      "https://www.alramlahtravels.com/umrah-packages",
      "http://alramlahtravels.com/about",
      "https://evil.example/umrah-packages",
      "//evil.example/hijack",
      "javascript:alert(1)",
      "   ",
      "/about#team",
    ])

    expect(normalized).toEqual([
      CANONICAL_ORIGIN,
      `${CANONICAL_ORIGIN}/umrah-packages`,
      `${CANONICAL_ORIGIN}/ramadan-umrah-2027`,
      `${CANONICAL_ORIGIN}/about`,
    ])

    const overCapInput = Array.from(
      { length: 125 },
      (_, idx) => `/umrah-packages/pkg-${idx + 1}`
    )
    const capped = normalizeIndexNowUrls(overCapInput)
    expect(capped).toHaveLength(100)
    expect(capped[0]).toBe(`${CANONICAL_ORIGIN}/umrah-packages/pkg-1`)
    expect(capped[99]).toBe(`${CANONICAL_ORIGIN}/umrah-packages/pkg-100`)
  })

  // covers: AC-4
  it("AC-4: notifyIndexNow sends exact JSON payload when enabled and makes zero network calls when disabled or empty", async () => {
    const disabledFetch = vi.fn<typeof fetch>()
    const disabledResult = await notifyIndexNow(["/ramadan-umrah-2027"], {
      fetchImpl: disabledFetch,
      env: {
        NODE_ENV: "production",
        VERCEL: "1",
        VERCEL_ENV: "preview",
        INDEXNOW_KEY,
      },
    })
    expect(disabledResult).toEqual({ submitted: false, count: 0 })
    expect(disabledFetch).not.toHaveBeenCalled()

    const emptyResult = await notifyIndexNow(
      ["/sitemap.xml", "/hotels/[city]", "https://external.example/page"],
      {
        fetchImpl: disabledFetch,
        env: {
          NODE_ENV: "production",
          VERCEL: "1",
          VERCEL_ENV: "production",
          INDEXNOW_KEY,
        },
      }
    )
    expect(emptyResult).toEqual({ submitted: false, count: 0 })
    expect(disabledFetch).not.toHaveBeenCalled()

    let capturedUrl: string | undefined
    let capturedInit: RequestInit | undefined
    const mockFetch: typeof fetch = vi.fn(async (input, init) => {
      capturedUrl = typeof input === "string" ? input : input.toString()
      capturedInit = init
      return new Response(null, { status: 202 })
    })

    const okResult = await notifyIndexNow(
      [
        "/",
        "/ramadan-umrah-2027?utm_campaign=launch",
        "/sitemap.xml",
        "/umrah-packages/[slug]",
        "/ramadan-umrah-2027",
      ],
      {
        fetchImpl: mockFetch,
        env: {
          NODE_ENV: "production",
          VERCEL: "1",
          VERCEL_ENV: "production",
          INDEXNOW_KEY,
        },
      }
    )

    expect(okResult).toEqual({ submitted: true, count: 2, status: 202 })
    expect(mockFetch).toHaveBeenCalledTimes(1)
    expect(capturedUrl).toBe(INDEXNOW_ENDPOINT)
    expect(capturedInit?.method).toBe("POST")
    expect(capturedInit?.headers).toEqual({
      "Content-Type": "application/json; charset=utf-8",
    })
    expect(capturedInit?.signal).toBeInstanceOf(AbortSignal)

    const parsedBody = JSON.parse(String(capturedInit?.body ?? "{}")) as Record<
      string,
      unknown
    >
    expect(parsedBody).toEqual({
      host: "alramlahtravels.com",
      key: INDEXNOW_KEY,
      keyLocation: `${CANONICAL_ORIGIN}/${INDEXNOW_KEY}.txt`,
      urlList: [CANONICAL_ORIGIN, `${CANONICAL_ORIGIN}/ramadan-umrah-2027`],
    })
  })

  // covers: AC-4
  it("AC-4: notifyIndexNow never throws on HTTP error, network rejection, or timeout", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {})
    const prodEnv = {
      NODE_ENV: "production",
      VERCEL: "1",
      VERCEL_ENV: "production",
      INDEXNOW_KEY,
    }

    const nonOkFetch: typeof fetch = vi.fn(
      async () => new Response("Unprocessable Entity", { status: 422 })
    )
    await expect(
      notifyIndexNow(["/ramadan-umrah-2027"], {
        fetchImpl: nonOkFetch,
        env: prodEnv,
      })
    ).resolves.toEqual({ submitted: false, count: 0, status: 422 })

    const rejectingFetch: typeof fetch = vi.fn(async () => {
      throw new Error("ECONNRESET")
    })
    await expect(
      notifyIndexNow(["/ramadan-umrah-2027"], {
        fetchImpl: rejectingFetch,
        env: prodEnv,
      })
    ).resolves.toEqual({ submitted: false, count: 0 })

    let observedAbort = false
    const hangingFetch: typeof fetch = vi.fn(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener(
            "abort",
            () => {
              observedAbort = true
              reject(new DOMException("Aborted", "AbortError"))
            },
            { once: true }
          )
        })
    )

    await expect(
      notifyIndexNow(["/ramadan-umrah-2027"], {
        fetchImpl: hangingFetch,
        env: prodEnv,
        timeoutMs: 25,
      })
    ).resolves.toEqual({ submitted: false, count: 0 })

    expect(observedAbort).toBe(true)
    expect(warnSpy).toHaveBeenCalled()
    for (const call of warnSpy.mock.calls) {
      expect(call.join(" ")).not.toContain(INDEXNOW_KEY)
    }
  })
})
