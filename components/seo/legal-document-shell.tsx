import * as React from "react"
import Link from "next/link"
import { Mail, Phone } from "lucide-react"
import { PublicBreadcrumbs } from "@/components/layout/breadcrumbs"
import { TrustLegalCrosslinks } from "@/components/seo/trust-legal-crosslinks"
import { cn } from "@/lib/utils"

export interface LegalSectionAnchor {
  id: string
  label: string
}

export interface LegalKeyFact {
  term: string
  detail: string
}

export type LegalPolicyPath =
  | "/terms"
  | "/privacy"
  | "/refund-policy"
  | "/cancellation-charges"
  | "/chargeback-policy"

export interface LegalDocumentShellProps {
  currentPath: LegalPolicyPath
  breadcrumbLabel: string
  title: string
  subtitle: string
  sections: ReadonlyArray<LegalSectionAnchor>
  keyFactsTitle: string
  keyFacts: ReadonlyArray<LegalKeyFact>
  legalEntityName: string
  officeAddress?: string
  supportEmail: string
  primaryTelHref: string
  hotlineDisplay: string
  children: React.ReactNode
}

const POLICY_SWITCHER_ITEMS: ReadonlyArray<{
  href: LegalPolicyPath
  label: string
}> = [
  { href: "/terms", label: "Terms and Conditions" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/refund-policy", label: "Refund Policy" },
  { href: "/cancellation-charges", label: "Cancellation Charges" },
  { href: "/chargeback-policy", label: "Chargeback Policy" },
]

/**
 * Shared Swiss-editorial `Read`-mode layout shell for `/privacy`, `/terms`, and `/refund-policy`.
 * Renders accessible breadcrumbs (`BreadcrumbList` JSON-LD), sibling policy switcher,
 * sticky left key-rules & section index rail, and flat single-layer editorial `<article>` prose.
 */
export function LegalDocumentShell({
  currentPath,
  breadcrumbLabel,
  title,
  subtitle,
  sections,
  keyFactsTitle,
  keyFacts,
  legalEntityName,
  officeAddress,
  supportEmail,
  primaryTelHref,
  hotlineDisplay,
  children,
}: LegalDocumentShellProps): React.ReactElement {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="flex flex-col gap-5 border-b border-border pb-6">
          <PublicBreadcrumbs
            items={[{ label: breadcrumbLabel, href: currentPath }]}
          />

          <nav
            aria-label="Legal policy documents"
            className="flex flex-wrap items-center gap-2"
          >
            {POLICY_SWITCHER_ITEMS.map((item) => {
              const isActive = item.href === currentPath
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-9 items-center rounded-full border px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none sm:text-sm",
                    isActive
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-primary hover:border-gold-border hover:text-gold-text"
                  )}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <header className="flex flex-col gap-2">
            <h1 className="min-w-0 font-display text-3xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-4xl">
              {title}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {subtitle}
            </p>
          </header>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <aside
            aria-label="Policy summary and section index"
            className="flex min-w-0 flex-col gap-6 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6 lg:sticky lg:top-24 lg:col-span-4"
          >
            <section
              aria-labelledby="legal-key-facts-heading"
              className="flex flex-col gap-3"
            >
              <h2
                id="legal-key-facts-heading"
                className="text-base font-bold tracking-tight text-balance text-primary"
              >
                {keyFactsTitle}
              </h2>
              <dl className="divide-y divide-border border-y border-border">
                {keyFacts.map((fact) => (
                  <div key={fact.term} className="flex flex-col gap-0.5 py-2.5">
                    <dt className="text-xs font-semibold text-gold-text">
                      {fact.term}
                    </dt>
                    <dd className="text-xs leading-relaxed font-medium text-foreground tabular-nums sm:text-sm">
                      {fact.detail}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            <nav
              aria-label="Document sections"
              className="flex flex-col gap-2.5"
            >
              <h2 className="text-sm font-bold tracking-tight text-primary">
                On This Page
              </h2>
              <ol className="flex flex-col gap-1 border-l border-border pl-3.5">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="inline-flex min-h-7 items-baseline gap-2 py-0.5 text-xs leading-snug font-medium text-muted-foreground transition-colors hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none sm:text-sm"
                    >
                      <span className="font-semibold text-gold-text tabular-nums">
                        {index + 1}.
                      </span>
                      <span>{section.label}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <h2 className="text-sm font-bold tracking-tight text-primary">
                Compliance &amp; Settlements Desk
              </h2>
              <p className="text-xs leading-relaxed font-semibold text-foreground">
                {legalEntityName}
              </p>
              {officeAddress ? (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {officeAddress}
                </p>
              ) : null}
              <div className="flex flex-col gap-1.5 pt-0.5">
                <a
                  href={primaryTelHref}
                  className="inline-flex min-h-7 items-center gap-2 self-start text-xs font-semibold text-primary tabular-nums underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                >
                  <Phone
                    className="size-3.5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{hotlineDisplay}</span>
                </a>
                <a
                  href={`mailto:${supportEmail}`}
                  className="inline-flex min-h-7 items-center gap-2 self-start text-xs font-semibold break-all text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                >
                  <Mail
                    className="size-3.5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{supportEmail}</span>
                </a>
              </div>
            </div>
          </aside>

          <article className="flex min-w-0 flex-col gap-8 rounded-2xl border border-border bg-card p-6 text-sm leading-relaxed text-foreground shadow-xs sm:p-10 lg:col-span-8">
            {children}
          </article>
        </div>

        <TrustLegalCrosslinks currentPath={currentPath} />
      </div>
    </div>
  )
}
