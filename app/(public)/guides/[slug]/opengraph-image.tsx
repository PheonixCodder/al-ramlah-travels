import {
  getGuideBySlug,
  GUIDE_CATEGORY_META,
  UMRAH_AUTHORITY_GUIDES,
} from "@/lib/seo/guides-catalog"
import {
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  renderLuxuryOgCard,
} from "@/lib/seo/og-card"

export const revalidate = 86400
export const alt = "Al Ramlah Travels | Pilgrim Umrah Authority Guide"
export const size = OG_IMAGE_SIZE
export const contentType = OG_IMAGE_CONTENT_TYPE

export function generateStaticParams(): Array<{ slug: string }> {
  return UMRAH_AUTHORITY_GUIDES.map((guide) => ({ slug: guide.slug }))
}

export interface GuideOgImageProps {
  params: Promise<{ slug: string }>
}

export default async function GuideOpenGraphImage({
  params,
}: GuideOgImageProps) {
  const { slug } = await params
  const guide = getGuideBySlug(slug)

  if (!guide) {
    return renderLuxuryOgCard({
      eyebrow: "Haramain Pilgrim Library",
      title: "Pakistan & Lahore Umrah Pilgrim Guides",
      subtitle:
        "15 Askari 10 desk-verified planning manuals covering 15-day and 21-day budgets, Saudi Visa Bio, Nusuk Rawdah permits, and elderly accessibility.",
      badges: [
        "15 Authority Guides",
        "Lahore Cantt HQ",
        "Saudi Visa & Nusuk",
        "PKR Verified Guidance",
      ],
    })
  }

  const catMeta = GUIDE_CATEGORY_META[guide.category]

  return renderLuxuryOgCard({
    eyebrow: `${catMeta.shortLabel} · ${guide.readingMinutes} Min Read`,
    title: guide.title,
    subtitle: guide.summary,
    badges: [
      catMeta.shortLabel,
      `${guide.readingMinutes} Min Read`,
      "Askari 10 Lahore Desk",
      "PKR & Nusuk Verified",
    ],
  })
}
