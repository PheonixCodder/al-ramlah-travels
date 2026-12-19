import * as React from "react"
import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  Building2,
  Car,
  FileCheck2,
  MapPin,
  MessageCircle,
  Phone,
  PlaneTakeoff,
} from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import { PublicPageHeader } from "@/components/public/public-page-header"
import { toWaMeUrl } from "@/components/public/public-utils"
import { TrustEeatCredentials } from "@/components/seo/trust-eeat-credentials"
import { formatPkPhoneDisplay, toTelHref } from "@/lib/company-info"
import { BRAND_ARABIC_NAME } from "@/lib/constants/brand"
import {
  buildTravelAgencyJsonLd,
  JsonLd,
  ORGANIZATION_JSONLD_ID,
} from "@/lib/seo/json-ld"
import { buildPublicMetadata, CANONICAL_ORIGIN } from "@/lib/seo/metadata"
import { getCachedCompanyInfo } from "@/lib/seo/public-queries"

export const revalidate = 86400

// Spec 0025 §3 #14 (`57`c title, `154`c description, self-canonical `/about`)
export const metadata: Metadata = buildPublicMetadata({
  path: "/about",
  title: "About Our Askari 10 Lahore Cantt Desk | Al Ramlah Travels",
  description:
    "Meet Al Ramlah Travels at Sector C, Askari 10, Lahore Cantt: dedicated Haramain pilgrimage specialists serving Pakistani families and global diaspora now.",
})

const TRUST_HIGHLIGHTS = [
  {
    title: "Askari 10 Physical Desk",
    detail:
      "Walk-in family consultations at Office 38, Sector C, Lahore Cantt.",
    icon: Building2,
  },
  {
    title: "5 Min from LHE Airport",
    detail: "Fast passport intake and dossier pickup off Airport Road.",
    icon: PlaneTakeoff,
  },
  {
    title: "Itemized PKR Quotes (ART-)",
    detail: "Visa, flight PNR, hotel nights, and transport separated upfront.",
    icon: FileCheck2,
  },
  {
    title: "Private KSA Ground Fleet",
    detail:
      "Dedicated Sedan, GMC Yukon, and HiAce airport & intercity transfers.",
    icon: Car,
  },
] as const

export default async function AboutPage() {
  const company = await getCachedCompanyInfo()
  const primaryDisplay = formatPkPhoneDisplay(company.primaryWhatsapp)
  const primaryTelHref = toTelHref(company.primaryWhatsapp)
  const waHref = toWaMeUrl(
    company.primaryWhatsapp,
    "Assalam-o-Alaikum Al Ramlah Travels! I would like to learn more about your Lahore Cantt pilgrimage concierge services."
  )

  const aboutPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${CANONICAL_ORIGIN}/about#webpage`,
    url: `${CANONICAL_ORIGIN}/about`,
    name: "About Al Ramlah Travels: Haramain Pilgrimage Specialists in Lahore",
    description:
      "Dedicated Haramain Umrah, Saudi e-visa, hotel, transport, and Hajj 2027 pilgrimage specialists headquartered in Sector C, Askari 10, Lahore Cantt, Pakistan.",
    inLanguage: "en-PK",
    about: {
      "@id": ORGANIZATION_JSONLD_ID,
    },
    mainEntity: {
      "@id": ORGANIZATION_JSONLD_ID,
    },
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <JsonLd data={[aboutPageJsonLd, buildTravelAgencyJsonLd(company)]} />

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <PublicPageHeader
          container="inline"
          breadcrumbs={[{ label: "About Al Ramlah Travels", href: "/about" }]}
          title="About Al Ramlah Travels"
          description="Haramain pilgrimage specialists serving Pakistani and global diaspora families from Lahore Cantt."
          arabicText={BRAND_ARABIC_NAME}
        />

        {/* Editorial Visual Split Showcase */}
        <section
          aria-label="Al Ramlah Travels Lahore Cantt desk and Haramain hospitality showcase"
          className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center"
        >
          {/* Left 6 cols: Warm Human Prose + 2x2 Trust Highlights */}
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-6">
            <div className="flex flex-col gap-3">
              <h2 className="font-heading text-2xl font-bold tracking-tight text-primary sm:text-3xl">
                Accountable Haramain Hospitality from Askari 10, Lahore Cantt
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                <strong className="text-foreground">
                  {company.legalEntityName}
                </strong>{" "}
                (
                <ArabicText className="font-semibold text-gold-text">
                  {BRAND_ARABIC_NAME}
                </ArabicText>
                ) is a staffed pilgrimage desk at{" "}
                <strong className="text-foreground">
                  {company.officeAddress}
                </strong>
                , serving Pakistani households and overseas sponsors across the
                UK, United States, Canada, Europe, and the Gulf.
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Whether your family meets at our Lahore Cantt desk or departs
                from{" "}
                <Link
                  href="/umrah-packages/from-lahore"
                  className="font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Lahore (LHE)
                </Link>
                ,{" "}
                <Link
                  href="/umrah-packages/from-karachi"
                  className="font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Karachi (KHI)
                </Link>
                , or{" "}
                <Link
                  href="/umrah-packages/from-islamabad"
                  className="font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Islamabad (ISB)
                </Link>
                , we match transparent PKR invoicing with contracted Makkah and
                Madinah hotels and private KSA chauffeurs.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {TRUST_HIGHLIGHTS.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-2xs"
                  >
                    <Icon
                      className="mt-0.5 size-4 shrink-0 text-gold-text"
                      aria-hidden="true"
                    />
                    <div className="flex min-w-0 flex-col gap-1">
                      <h3 className="text-sm font-bold text-primary">
                        {item.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Right 6 cols: 3-Photo Haramain & Ground Fleet Bento Mosaic */}
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-6">
            {/* Lead 16:10 Card */}
            <figure className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border bg-sidebar shadow-xs">
              <Image
                src="/brand/makkah-haram.webp"
                alt="Masjid al-Haram Courtyard and Clock Tower Precinct in Makkah"
                width={960}
                height={600}
                preload
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="h-full w-full object-cover"
              />
              <figcaption className="absolute inset-x-3 bottom-3 rounded-xl border border-border/80 bg-background/95 px-3.5 py-2 text-xs font-semibold text-primary shadow-xs">
                Masjid al-Haram Courtyard &amp; Clock Tower Precinct, Makkah
              </figcaption>
            </figure>

            {/* Bottom 2-Card Split */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <figure className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border bg-sidebar shadow-xs">
                <Image
                  src="/brand/madinah-nabawi.webp"
                  alt="Masjid an-Nabawi Northern Markaziyah Precinct in Madinah"
                  width={640}
                  height={400}
                  sizes="(max-width: 640px) 100vw, 25vw"
                  className="h-full w-full object-cover"
                />
                <figcaption className="absolute inset-x-2.5 bottom-2.5 rounded-lg border border-border/80 bg-background/95 px-3 py-1.5 text-xs font-semibold text-primary shadow-xs">
                  Masjid an-Nabawi Northern Markaziyah Precinct, Madinah
                </figcaption>
              </figure>

              <figure className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border bg-sidebar shadow-xs">
                <Image
                  src="/fleet/luxury-suv-yukon.webp"
                  alt="Private Family GMC Yukon and Executive Chauffeur Fleet in Saudi Arabia"
                  width={640}
                  height={400}
                  sizes="(max-width: 640px) 100vw, 25vw"
                  className="h-full w-full object-cover"
                />
                <figcaption className="absolute inset-x-2.5 bottom-2.5 rounded-lg border border-border/80 bg-background/95 px-3 py-1.5 text-xs font-semibold text-primary shadow-xs">
                  Private Family GMC &amp; Executive Chauffeur Fleet
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* Below the Fold: How We Serve Families & Overseas Sponsors + Agency Fact Sheet */}
        <section
          aria-label="How we serve families and agency fact sheet"
          className="grid grid-cols-1 gap-8 border-t border-border pt-10 lg:grid-cols-12 lg:items-start"
        >
          {/* Left 7 cols: How We Serve Families & Overseas Sponsors */}
          <div className="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8 lg:col-span-7">
            <div className="flex flex-col gap-1.5 border-b border-border pb-4">
              <h2 className="font-heading text-xl font-bold tracking-tight text-primary sm:text-2xl">
                How We Serve Families &amp; Overseas Sponsors
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Every family booking follows clear operational safeguards so
                parents travelling from Pakistan and children flying in from
                abroad stay together without last-minute surprises.
              </p>
            </div>

            <div className="divide-y divide-border text-sm leading-relaxed">
              <div className="flex flex-col gap-1.5 pb-4">
                <h3 className="font-bold text-foreground">
                  Synchronized Pakistan &amp; Diaspora Arrivals
                </h3>
                <p className="text-muted-foreground">
                  Sons and daughters in the UK, US, Canada, Europe, and the Gulf
                  often meet elderly parents flying from Lahore, Karachi,
                  Islamabad, Multan, Sialkot, or Faisalabad. We align arrivals
                  at Jeddah (JED) or Madinah (MED), reserve connected suites
                  near{" "}
                  <Link
                    href="/hotels/madinah"
                    className="font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Madinah Ladies Gate 25
                  </Link>
                  , and coordinate one private GMC Yukon or HiAce transfer.
                </p>
              </div>

              <div className="flex flex-col gap-1.5 py-4">
                <h3 className="font-bold text-foreground">
                  Automatic Saudi Visa Compliance &amp; Transparent PKR Quotes
                </h3>
                <p className="text-muted-foreground">
                  Stay lengths automatically map to{" "}
                  <Link
                    href="/umrah-visa"
                    className="font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Saudi Umrah Visa &amp; Nusuk rules
                  </Link>{" "}
                  with mandatory medical insurance included. Custom itineraries
                  receive a numbered{" "}
                  <code className="font-mono text-xs text-primary">ART-</code>{" "}
                  PKR worksheet within 24 hours, and infants count as zero beds
                  and zero coach seats.
                </p>
              </div>

              <div className="flex flex-col gap-1.5 py-4">
                <h3 className="font-bold text-foreground">
                  Verified Haram Distances &amp; Clear Refund Terms
                </h3>
                <p className="text-muted-foreground">
                  We publish true walking meters and incline advisories before
                  you confirm rooms, keep{" "}
                  <Link
                    href="/hajj-2027"
                    className="font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Hajj 2027 advisory pre-registration
                  </Link>{" "}
                  zero-fee ahead of MoRA &amp; Nusuk allocations, and answer
                  common questions in our{" "}
                  <Link
                    href="/faq"
                    className="font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Pilgrimage FAQs
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/terms"
                    className="font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Booking Terms
                  </Link>
                  .
                </p>
              </div>

              <div className="flex flex-col gap-1.5 pt-4">
                <h3 className="font-bold text-foreground">
                  Direct WhatsApp &amp; Walk-In Support Through Return
                </h3>
                <p className="text-muted-foreground">
                  Reach our Lahore desk directly on{" "}
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-wa-surface="about_page"
                    className="font-mono font-semibold text-primary tabular-nums underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    {primaryDisplay}
                  </a>{" "}
                  from initial itinerary review until your family lands back
                  home.
                </p>
              </div>
            </div>
          </div>

          {/* Right 5 cols: Agency Fact Sheet */}
          <aside
            aria-label="Agency fact sheet and direct actions"
            className="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-7 lg:sticky lg:top-24 lg:col-span-5"
          >
            <div className="border-b border-border pb-3">
              <h2 className="font-heading text-lg font-bold tracking-tight text-primary sm:text-xl">
                Agency Fact Sheet
              </h2>
            </div>

            <dl className="divide-y divide-border text-sm">
              <div className="flex flex-col gap-1 pb-3.5">
                <dt className="text-xs font-semibold text-gold-text">
                  Legal Entity
                </dt>
                <dd className="font-semibold text-foreground">
                  {company.legalEntityName}
                </dd>
              </div>

              <div className="flex flex-col gap-1 py-3.5">
                <dt className="text-xs font-semibold text-gold-text">
                  Lahore Headquarters
                </dt>
                <dd>
                  <address className="leading-relaxed font-medium text-foreground not-italic">
                    {company.officeAddress}
                  </address>
                </dd>
              </div>

              <div className="flex flex-col gap-1 py-3.5">
                <dt className="text-xs font-semibold text-gold-text">
                  Departure Gateways
                </dt>
                <dd className="leading-relaxed text-muted-foreground">
                  Lahore (LHE), Karachi (KHI), Islamabad (ISB), Multan, Sialkot,
                  and global diaspora arrivals
                </dd>
              </div>

              <div className="flex flex-col gap-1 py-3.5">
                <dt className="text-xs font-semibold text-gold-text">
                  Office Hours (PKT)
                </dt>
                <dd className="leading-relaxed text-muted-foreground">
                  {company.workingHours}
                </dd>
              </div>

              <div className="flex flex-col gap-1 pt-3.5">
                <dt className="text-xs font-semibold text-gold-text">
                  Direct Concierge Line
                </dt>
                <dd>
                  <a
                    href={primaryTelHref}
                    className="inline-flex min-h-7 items-center gap-2 font-mono text-sm font-bold text-primary tabular-nums transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                  >
                    <Phone
                      className="size-3.5 shrink-0 text-gold-text"
                      aria-hidden="true"
                    />
                    <span>{primaryDisplay}</span>
                  </a>
                </dd>
              </div>
            </dl>

            <div className="flex flex-col gap-2.5 border-t border-border pt-5">
              <Link
                href="/custom-umrah"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
              >
                <span>Design Custom Umrah Plan</span>
                <ArrowRight
                  className="size-4 shrink-0 text-gold"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-secondary px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:border-gold-border hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
              >
                <MapPin
                  className="size-4 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>Visit Lahore Cantt Desk</span>
              </Link>
            </div>
          </aside>
        </section>

        {/* Truthful E-E-A-T Credentials & Pilgrim Verification Checklist (`OD-10`) */}
        <TrustEeatCredentials company={company} />

        {/* Compact Askari 10 Desk Contact Bar + 4 Clean Navigation Links */}
        <section
          aria-label="Askari 10 desk contact bar and key pilgrimage pages"
          className="flex flex-col justify-between gap-5 rounded-2xl border border-border bg-card p-6 shadow-xs lg:flex-row lg:items-center"
        >
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-sm font-bold text-primary">
              <MapPin
                className="size-4 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <span>Askari 10, Lahore Cantt Desk</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {company.officeAddress}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-sm">
              <a
                href={primaryTelHref}
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-primary tabular-nums hover:text-gold-text hover:underline"
              >
                <Phone
                  className="size-3.5 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>{primaryDisplay}</span>
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                data-wa-surface="about_page_footer_bar"
                className="inline-flex items-center gap-1.5 font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 hover:text-gold-text"
              >
                <MessageCircle
                  className="size-3.5 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>WhatsApp Desk</span>
              </a>
            </div>
          </div>

          <nav
            aria-label="Explore packages, hotels, Ziyarat, and contact"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold"
          >
            <Link
              href="/umrah-packages"
              className="inline-flex min-h-7 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Umrah Packages
            </Link>
            <Link
              href="/hotels/makkah"
              className="inline-flex min-h-7 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Makkah Hotels
            </Link>
            <Link
              href="/ziyarat"
              className="inline-flex min-h-7 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Ziyarat &amp; Fleet
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-7 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Contact &amp; Map
            </Link>
          </nav>
        </section>
      </div>
    </div>
  )
}
