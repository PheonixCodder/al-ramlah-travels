"use client"

import * as React from "react"
import {
  isServer,
  QueryClient,
  QueryClientContext,
  QueryClientProvider,
} from "@tanstack/react-query"

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        retry: 1,
      },
      mutations: {
        retry: 0,
      },
    },
  })
}

let browserQueryClient: QueryClient | undefined

export function getAppQueryClient(): QueryClient {
  if (isServer) {
    return createAppQueryClient()
  }
  if (!browserQueryClient) {
    browserQueryClient = createAppQueryClient()
  }
  return browserQueryClient
}

/**
 * Returns the active context QueryClient in normal app trees, or a pure
 * component-scoped fallback QueryClient when RSC pages are rendered in isolation
 * via `renderToStaticMarkup(...)` inside unit/SEO tests without `<RootLayout>`.
 */
export function useSafeQueryClient(): QueryClient {
  const contextClient = React.useContext(QueryClientContext)
  const [fallbackClient] = React.useState(createAppQueryClient)
  return contextClient ?? fallbackClient
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(getAppQueryClient)
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}
