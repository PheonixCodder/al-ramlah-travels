import * as React from "react"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"

export interface AdminShellFrameProps {
  sidebar: React.ReactNode
  topbar: React.ReactNode
  children: React.ReactNode
  skipLinkLabel?: string
}

/**
 * Pure semantic landmark shell for `/admin/*` routes (`T-092` / `A21-007`).
 * Guarantees:
 * 1. First focusable element is an accessible keyboard skip link (`<a href="#main-content">`).
 * 2. `Sidebar` and `SidebarInset` sit as siblings inside `SidebarProvider` for `variant="inset"` framing.
 * 3. Exactly ONE `<main id="main-content" tabIndex={-1}>` landmark wraps the active route content.
 */
export function AdminShellFrame({
  sidebar,
  topbar,
  children,
  skipLinkLabel = "Skip to main content",
}: AdminShellFrameProps) {
  return (
    <SidebarProvider
      className="overflow-x-hidden print:block print:bg-white"
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 68)",
          "--header-height": "calc(var(--spacing) * 13)",
        } as React.CSSProperties
      }
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:border focus:border-gold focus:bg-primary focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-primary-foreground focus:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
      >
        {skipLinkLabel}
      </a>
      {sidebar}
      <SidebarInset className="overflow-x-hidden bg-background print:m-0 print:rounded-none print:bg-white print:shadow-none">
        {topbar}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex min-w-0 flex-1 flex-col outline-none print:bg-white print:p-0"
        >
          <div className="@container/main flex flex-1 flex-col gap-4 p-4 sm:gap-6 sm:p-6 lg:p-8 print:p-0">
            {children}
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
