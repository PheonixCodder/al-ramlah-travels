import type { Metadata, Viewport } from "next"
import {
  Manrope,
  Marcellus,
  Geist_Mono,
  IBM_Plex_Sans_Arabic,
  Amiri,
} from "next/font/google"
import "./globals.css"
import { QueryProvider } from "@/components/providers/query-provider"
import { VercelTelemetry } from "@/components/providers/vercel-telemetry"
import { Toaster } from "@/components/ui/toast"
import { TooltipProvider } from "@/components/ui/tooltip"
import { CANONICAL_ORIGIN, getCanonicalSiteUrl } from "@/lib/seo/metadata"
import { cn } from "@/lib/utils"

const fontSans = Manrope({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
})

const fontDisplay = Marcellus({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400"],
  display: "swap",
  preload: false,
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"],
  display: "swap",
  preload: false,
})

const fontArabicUi = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  variable: "--font-arabic-ui",
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: false,
})

const fontArabic = Amiri({
  subsets: ["arabic"],
  variable: "--font-arabic",
  weight: ["400", "700"],
  display: "swap",
  preload: false,
})

const ROOT_DEFAULT_TITLE =
  "Umrah Packages Pakistan & Hajj 2027 | Al Ramlah Travels"
const ROOT_DEFAULT_DESCRIPTION =
  "Book verified Umrah packages from Lahore, Karachi & Islamabad, Saudi e-visas, Haramain courtyard hotels & Hajj 2027 pre-registration by Al Ramlah Travels."

const googleSiteVerification =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() || undefined
const bingSiteVerification =
  process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION?.trim() || undefined
const rootVerification: Metadata["verification"] =
  googleSiteVerification || bingSiteVerification
    ? {
        ...(googleSiteVerification ? { google: googleSiteVerification } : {}),
        ...(bingSiteVerification
          ? { other: { "msvalidate.01": bingSiteVerification } }
          : {}),
      }
    : undefined

export const metadata: Metadata = {
  metadataBase: getCanonicalSiteUrl(),
  title: {
    default: ROOT_DEFAULT_TITLE,
    template: "%s | Al Ramlah Travels",
  },
  description: ROOT_DEFAULT_DESCRIPTION,
  alternates: {
    canonical: CANONICAL_ORIGIN,
  },
  ...(rootVerification ? { verification: rootVerification } : {}),
  openGraph: {
    type: "website",
    locale: "en_PK",
    siteName: "Al Ramlah Travels",
    url: CANONICAL_ORIGIN,
    title: ROOT_DEFAULT_TITLE,
    description: ROOT_DEFAULT_DESCRIPTION,
    images: [
      {
        url: `${CANONICAL_ORIGIN}/brand/og-share-1200x630.png`,
        width: 1200,
        height: 630,
        alt: ROOT_DEFAULT_TITLE,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: ROOT_DEFAULT_TITLE,
    description: ROOT_DEFAULT_DESCRIPTION,
    images: [`${CANONICAL_ORIGIN}/brand/og-share-1200x630.png`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
}

export const viewport: Viewport = {
  themeColor: "#0A2433",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      data-theme="light"
      style={{ colorScheme: "light" }}
      suppressHydrationWarning
      className={cn(
        "light overflow-x-clip antialiased selection:bg-primary/18 selection:text-primary",
        fontSans.variable,
        fontDisplay.variable,
        fontMono.variable,
        fontArabicUi.variable,
        fontArabic.variable
      )}
    >
      <body className="min-h-screen overflow-x-clip bg-background font-sans text-foreground">
        <QueryProvider>
          <Toaster>
            <TooltipProvider>{children}</TooltipProvider>
          </Toaster>
        </QueryProvider>
        <VercelTelemetry />
      </body>
    </html>
  )
}
