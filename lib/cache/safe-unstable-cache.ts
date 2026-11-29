import { unstable_cache } from "next/cache"

export interface SafePublicCacheOptions {
  revalidate: number
  tags?: string[]
}

/**
 * Wraps Next.js 16 `unstable_cache` for cross-request public catalog caching while
 * gracefully bypassing the incremental cache in Vitest/unit tests or CLI scripts where
 * Next.js's incrementalCache store is absent.
 */
export function createPublicCachedLoader<TArgs extends unknown[], TResult>(
  loader: (...args: TArgs) => Promise<TResult>,
  keyParts: string[],
  options: SafePublicCacheOptions
): (...args: TArgs) => Promise<TResult> {
  const cachedFn = unstable_cache(loader, keyParts, {
    revalidate: options.revalidate,
    ...(options.tags && options.tags.length > 0 ? { tags: options.tags } : {}),
  })

  return async (...args: TArgs): Promise<TResult> => {
    if (
      process.env.NODE_ENV === "test" ||
      process.env.VITEST === "true" ||
      typeof process.env.JEST_WORKER_ID === "string"
    ) {
      return loader(...args)
    }

    try {
      return await cachedFn(...args)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      if (
        msg.includes("incrementalCache missing") ||
        msg.includes("Invariant:") ||
        msg.includes("static generation store")
      ) {
        return loader(...args)
      }
      throw err
    }
  }
}
