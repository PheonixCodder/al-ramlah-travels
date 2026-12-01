import * as React from "react"
import type { Metadata } from "next"
import { FaqKnowledgeHubClient } from "@/components/public/faq-knowledge-hub-client"
import { buildMergedPilgrimageFaqs } from "@/components/seo/trust-faq-fanout-data"
import {
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  JsonLd,
} from "@/lib/seo/json-ld"
import { buildPublicMetadata } from "@/lib/seo/metadata"
import {
  getCachedCompanyInfo,
  getPublicFaqs,
  getPublicVisaRates,
} from "@/lib/seo/public-queries"

export const revalidate = 3600

// Spec 0025 §3 #16 (`54`c title, `151`c description, self-canonical `/faq`)
export const metadata: Metadata = buildPublicMetadata({
  path: "/faq",
  title: "Umrah, Saudi Visa & Hajj 2027 FAQs | Al Ramlah Travels",
  description:
    "Get verified answers on Saudi Umrah visa rules, Jeddah-to-Makkah transfers, infant fares, overseas NICOP passports, wheelchair support & Nusuk permits.",
})

export default async function FaqPage() {
  const [dbFaqs, visaRates, company] = await Promise.all([
    getPublicFaqs(),
    getPublicVisaRates(),
    getCachedCompanyInfo(),
  ])

  const { flatFaqs, sections } = buildMergedPilgrimageFaqs(dbFaqs, visaRates)
  const faqPageJsonLd = buildFaqPageJsonLd(flatFaqs)
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { label: "Home", href: "/" },
    { label: "Frequently Asked Questions", href: "/faq" },
  ])

  const shortTermRate = visaRates.find(
    (r) => r.tier === "short_term" && r.pricePkr > 0
  )
  const longTermRate = visaRates.find(
    (r) => r.tier === "long_term" && r.pricePkr > 0
  )

  return (
    <main className="min-h-screen bg-background">
      <JsonLd data={faqPageJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <FaqKnowledgeHubClient
        sections={sections}
        shortTermPricePkr={shortTermRate?.pricePkr ?? null}
        longTermPricePkr={longTermRate?.pricePkr ?? null}
        whatsappNumber={company.primaryWhatsapp}
        secondaryPhone={company.secondaryPhone}
      />
    </main>
  )
}
