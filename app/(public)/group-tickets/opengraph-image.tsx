import {
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  renderLuxuryOgCard,
} from "@/lib/seo/og-card"

export const revalidate = 86400
export const alt =
  "Al Ramlah Travels | Confirmed Group Air Tickets from Pakistan in PKR"
export const size = OG_IMAGE_SIZE
export const contentType = OG_IMAGE_CONTENT_TYPE

export default function GroupTicketsOpenGraphImage() {
  return renderLuxuryOgCard({
    eyebrow: "Confirmed Airline Seat Blocks",
    title: "Confirmed Group Air Tickets from Pakistan in PKR",
    subtitle:
      "Reserve live group airline seats across Umrah Return, KSA One-Way, UAE, Gulf, and UK sectors from Lahore, Karachi, and Islamabad.",
    badges: [
      "Umrah & KSA Return",
      "UAE, Gulf & UK",
      "Fixed PKR Fares",
      "Instant Seat Hold",
    ],
  })
}
