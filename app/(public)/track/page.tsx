import * as React from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { ExternalLink, MessageCircle, Phone } from "lucide-react"
import { PublicBreadcrumbs } from "@/components/layout/breadcrumbs"
import { toWaMeUrl } from "@/components/public/public-utils"
import { StatusTracker } from "@/components/public/status-tracker"
import { formatPkPhoneDisplay, toTelHref } from "@/lib/company-info"
import { getCachedCompanyInfo } from "@/lib/seo/public-queries"

export const revalidate = 86400

export const metadata: Metadata = {
  title: {
    absolute: "Track Booking & Quotation Status | Al Ramlah Travels",
  },
  description:
    "Enter your ART reference code and registered phone number to track your Umrah, group flight, visa, or Hajj dossier, approve quotations, or open vouchers.",
  alternates: {
    canonical: null,
  },
  robots: {
    index: false,
    follow: true,
    googleBot: {
      index: false,
      follow: true,
    },
  },
}

const DOSSIER_VERIFICATION_STEPS = [
  {
    step: "1. Reference & Phone Match",
    description:
      "Enter your ART reference code alongside your registered Pakistani or international E.164 phone number to unlock only your family dossier.",
  },
  {
    step: "2. Review Itemized PKR Quote",
    description:
      "Inspect visa fees, return airfare, Makkah and Madinah hotel stays, and private transport breakdowns, then approve online or request revisions.",
  },
  {
    step: "3. Upload Passports & Unlock Voucher",
    description:
      "Submit passport scans and CNIC or B-Form records via your checklist link and open your QR-signed confirmation voucher once payment verifies.",
  },
] as const

export default async function TrackPage() {
  const company = await getCachedCompanyInfo()
  const primaryDisplay = formatPkPhoneDisplay(company.primaryWhatsapp)
  const primaryTelHref = toTelHref(company.primaryWhatsapp)
  const waHref = toWaMeUrl(
    company.primaryWhatsapp,
    "Assalam-o-Alaikum Al Ramlah Travels! I need help locating my ART booking reference code."
  )

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-border pb-6">
          <PublicBreadcrumbs
            items={[{ label: "Track Booking", href: "/track" }]}
          />

          <header className="flex flex-col gap-2">
            <h1 className="font-heading text-3xl font-bold tracking-tight text-primary sm:text-4xl">
              Track Your Booking Dossier
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Verify live application status, approve numbered PKR quotations,
              or access signed vouchers.
            </p>
          </header>
        </div>

        {/* Above-the-Fold Dossier Lookup Workbench */}
        <StatusTracker
          agencyWhatsapp={company.primaryWhatsapp}
          variant="standalone"
        />

        {/* How Dossier Verification Works: Clean 3-Column Hairline-Divided Strip */}
        <section
          aria-labelledby="how-dossier-works-heading"
          className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8"
        >
          <h2
            id="how-dossier-works-heading"
            className="font-heading text-xl font-bold tracking-tight text-primary sm:text-2xl"
          >
            How Dossier Verification Works
          </h2>

          <ol className="grid grid-cols-1 gap-6 border-t border-border pt-5 md:grid-cols-3 md:gap-0 md:divide-x md:divide-border">
            {DOSSIER_VERIFICATION_STEPS.map((item, idx) => (
              <li
                key={item.step}
                className={
                  idx === 0
                    ? "flex flex-col gap-1.5 md:pr-6"
                    : idx === 1
                      ? "flex flex-col gap-1.5 md:px-6"
                      : "flex flex-col gap-1.5 md:pl-6"
                }
              >
                <h3 className="text-sm font-bold text-primary sm:text-base">
                  {item.step}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {item.description}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* Lost Reference Code & Quick Booking Directory */}
        <section
          aria-labelledby="lost-reference-heading"
          className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex max-w-2xl flex-col gap-1.5">
              <h2
                id="lost-reference-heading"
                className="text-lg font-bold tracking-tight text-primary"
              >
                Lost Your Reference Code?
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Message or call our Askari 10, Lahore Cantt desk (
                <span className="font-medium text-foreground">
                  {company.officeAddress}
                </span>
                ) from your registered phone number and we will resend your{" "}
                <code className="font-mono text-xs text-primary">ART-...</code>{" "}
                dossier code.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                data-wa-surface="track_page_recovery"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
              >
                <MessageCircle
                  className="size-4 shrink-0 text-gold"
                  aria-hidden="true"
                />
                <span>Recover via WhatsApp</span>
                <ExternalLink
                  className="size-3.5 shrink-0 text-gold"
                  aria-hidden="true"
                />
              </a>

              <a
                href={primaryTelHref}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-secondary px-4 py-2.5 font-mono text-sm font-bold text-primary tabular-nums transition-colors hover:border-gold-border hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
              >
                <Phone
                  className="size-4 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>{primaryDisplay}</span>
              </a>
            </div>
          </div>

          <nav
            aria-label="Pilgrimage booking and inquiry services"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-4 text-xs font-semibold sm:text-sm"
          >
            <Link
              href="/custom-umrah"
              className="inline-flex min-h-6 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Custom Umrah Builder
            </Link>
            <Link
              href="/umrah-packages"
              className="inline-flex min-h-6 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Group Umrah Packages
            </Link>
            <Link
              href="/group-tickets"
              className="inline-flex min-h-6 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Group Air Tickets
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-6 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Contact Lahore Desk
            </Link>
          </nav>
        </section>
      </div>
    </div>
  )
}
