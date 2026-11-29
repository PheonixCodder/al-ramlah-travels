import { pgEnum } from "drizzle-orm/pg-core"

/**
 * Shared markup mode enum extracted out of `suppliers.ts` so `packages.ts` and
 * `suppliers.ts` never hit ESM circular evaluation order issues in bundled runtimes
 * (e.g. Trigger.dev esbuild indexer).
 */
export const markupModeEnum = pgEnum("markup_mode", ["fixed_pkr", "percent"])

export type MarkupMode = (typeof markupModeEnum.enumValues)[number]
