import * as React from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"

export type TrustLegalPolicyPath =
  | "/terms"
  | "/privacy"
  | "/refund-policy"
  | "/cancellation-charges"
  | "/chargeback-policy"

export interface TrustLegalCrosslinksProps {
  currentPath: TrustLegalPolicyPath
}

const LEGAL_LINKS: ReadonlyArray<{
  label: string
  href: TrustLegalPolicyPath
}> = [
  { label: "Terms and Conditions", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Refund Policy", href: "/refund-policy" },
  { label: "Cancellation Charges", href: "/cancellation-charges" },
  { label: "Chargeback Policy", href: "/chargeback-policy" },
]

const HUB_LINKS = [
  { label: "Umrah Packages", href: "/umrah-packages" },
  { label: "Saudi Umrah Visa", href: "/umrah-visa" },
  { label: "Hajj 2027 Guide", href: "/hajj-2027" },
  { label: "Pilgrimage FAQs", href: "/faq" },
  { label: "About Lahore Office", href: "/about" },
  { label: "Contact Concierge", href: "/contact" },
]

/**
 * Shared sibling legal policy navigation & commercial hub cross-links (`SEO-028`).
 */
export function TrustLegalCrosslinks({
  currentPath,
}: TrustLegalCrosslinksProps): React.ReactElement {
  return (
    <aside
      aria-label="Legal policies and pilgrimage planning links"
      className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8"
    >
      <div className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-bold tracking-tight text-balance text-primary">
          Official Legal &amp; Compliance Documents
        </h2>
        <nav
          aria-label="Official legal documents"
          className="flex flex-wrap items-center gap-2.5"
        >
          {LEGAL_LINKS.map((item) => {
            const isActive = item.href === currentPath
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-9 items-center rounded-full border px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none",
                  isActive
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-secondary/55 text-primary hover:border-gold-border hover:text-gold-text"
                )}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-border pt-4">
        <h3 className="text-xs font-semibold text-gold-text">
          Explore Haramain Services &amp; Support
        </h3>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold sm:text-sm">
          {HUB_LINKS.map((hub) => (
            <Link
              key={hub.href}
              href={hub.href}
              className="inline-flex min-h-7 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              {hub.label}
            </Link>
          ))}
        </div>
      </div>
    </aside>
  )
}
