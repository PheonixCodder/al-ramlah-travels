import fs from "node:fs"
import path from "node:path"
import dotenv from "dotenv"
import { defineConfig } from "drizzle-kit"

if (!process.env.DATABASE_URL_UNPOOLED && !process.env.DATABASE_URL) {
  const explicitEnvFile = process.env.DOTENV_CONFIG_PATH?.trim()
  const resolvedExplicitPath = explicitEnvFile
    ? path.resolve(process.cwd(), explicitEnvFile)
    : null
  if (resolvedExplicitPath && fs.existsSync(resolvedExplicitPath)) {
    dotenv.config({ path: resolvedExplicitPath })
  } else {
    const auditEnvPath = path.resolve(process.cwd(), ".env.audit")
    const defaultEnvPath = path.resolve(process.cwd(), ".env")
    if (fs.existsSync(auditEnvPath)) {
      dotenv.config({ path: auditEnvPath })
    } else if (fs.existsSync(defaultEnvPath)) {
      dotenv.config({ path: defaultEnvPath })
    }
  }
}

const migrationDatabaseUrl =
  process.env.DATABASE_URL_UNPOOLED?.trim() ||
  process.env.DATABASE_URL?.trim() ||
  ""

if (migrationDatabaseUrl) {
  let host = ""
  try {
    host = new URL(migrationDatabaseUrl).hostname.toLowerCase()
  } catch {
    host = ""
  }
  if (
    (host === "neon.tech" ||
      host.endsWith(".neon.tech") ||
      host === "aivencloud.com" ||
      host.endsWith(".aivencloud.com")) &&
    process.env.ALLOW_PRODUCTION_MIGRATION !== "true"
  ) {
    throw new Error(
      `REFUSED: drizzle.config.ts blocked target production host "${host}". ` +
        `Use .env.audit (127.0.0.1:54329) or explicitly set ALLOW_PRODUCTION_MIGRATION=true.`
    )
  }
}

export default defineConfig({
  schema: "./db/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: migrationDatabaseUrl,
  },
})
