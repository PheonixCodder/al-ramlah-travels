// covers: AC-2, AC-10
import "../setup/hermetic-env"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

const UNIT_DIR = path.dirname(fileURLToPath(import.meta.url))
const WEB_ROOT = path.resolve(UNIT_DIR, "../..")

const DELETED_DIRECTORIES = [
  "lib/posters",
  "lib/whatsapp",
  "lib/bridges",
  "scripts/oracle-gotenberg",
  "app/api/webhooks/whatsapp",
  ".agents/skills/umrah-package-posters",
  ".agents/skills/umrah-single-package-poster",
  ".agents/skills/umrah-quotation-pdf",
] as const

const SOURCE_SCAN_ROOTS = [
  "app",
  "components",
  "lib",
  "db",
  "trigger",
  "scripts",
] as const

const FORBIDDEN_PURGED_TOKENS = [
  "gotenberg",
  "lib/posters",
  "lib/whatsapp",
  "lib/bridges",
  "quoting-copilot",
  "extract-packages",
  "applicationQuotes",
  "whatsappAccounts",
  "postAssets",
  "supplierFlyers",
  "bannerUrl",
  "coverImageUrl",
  "internalPosterUrl",
] as const

function collectTsFiles(dirPath: string): string[] {
  if (!fs.existsSync(dirPath)) return []
  const collected: string[] = []
  const entries = fs.readdirSync(dirPath, { withFileTypes: true })
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name)
    if (entry.isDirectory()) {
      collected.push(...collectTsFiles(fullPath))
    } else if (
      entry.isFile() &&
      (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx"))
    ) {
      collected.push(fullPath)
    }
  }
  return collected
}

describe("Spec 0032: Dead Code, Gotenberg, Poster & WhatsApp Bridge Purge", () => {
  // covers: AC-2, AC-10
  it("confirms all deprecated directories and agent skills are completely deleted", () => {
    for (const relDir of DELETED_DIRECTORIES) {
      const fullDir = path.join(WEB_ROOT, relDir)
      expect(
        fs.existsSync(fullDir),
        `Deprecated directory ${relDir} must be removed`
      ).toBe(false)
    }
  })

  // covers: AC-2, AC-10
  it("confirms zero .ts/.tsx source files under app, components, lib, db, trigger, or scripts reference purged bloat", () => {
    const allFiles = SOURCE_SCAN_ROOTS.flatMap((root) =>
      collectTsFiles(path.join(WEB_ROOT, root))
    )
    expect(allFiles.length).toBeGreaterThan(50)

    const violations: string[] = []
    for (const filePath of allFiles) {
      const content = fs.readFileSync(filePath, "utf8")
      const relPath = path.relative(WEB_ROOT, filePath).split(path.sep).join("/")
      for (const token of FORBIDDEN_PURGED_TOKENS) {
        if (content.includes(token)) {
          violations.push(`${relPath} references purged token "${token}"`)
        }
      }
    }

    expect(
      violations,
      `Found residual Spec 0032 purged references:\n${violations.join("\n")}`
    ).toEqual([])
  })
})
