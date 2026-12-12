"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { MessageCircle } from "lucide-react"
import { DEFAULT_COMPANY_INFO } from "@/lib/company-info"
import { toWaMeUrl } from "@/components/public/public-utils"
import { subscribeToStoredAttribution } from "@/components/seo/utm-tracker"
import { trackPublicEvent } from "@/lib/observability/analytics-events"
import {
  formatWhatsAppAttributionSuffix,
  readStoredAttribution,
} from "@/lib/seo/utm"
import { cn } from "@/lib/utils"

interface WhatsAppFabProps {
  whatsappNumber?: string
}

const BASE_GREETING =
  "Assalam o Alaikum, I would like to inquire about Al Ramlah Travels pilgrimage packages."

export function WhatsAppFab({
  whatsappNumber = DEFAULT_COMPANY_INFO.primaryWhatsapp,
}: WhatsAppFabProps = {}) {
  const pathname = usePathname()
  const [isMobileTucked, setIsMobileTucked] = React.useState(false)
  const attributionSuffix = React.useSyncExternalStore(
    subscribeToStoredAttribution,
    () => formatWhatsAppAttributionSuffix(readStoredAttribution(), pathname),
    () => ""
  )

  React.useEffect(() => {
    if (typeof window === "undefined") return

    let lastScrollY = window.scrollY ?? 0
    let idleTimer: ReturnType<typeof setTimeout> | null = null

    const clearIdleTimer = () => {
      if (idleTimer !== null) {
        clearTimeout(idleTimer)
        idleTimer = null
      }
    }

    const handleScroll = () => {
      if (window.innerWidth >= 640) {
        clearIdleTimer()
        setIsMobileTucked(false)
        lastScrollY = window.scrollY ?? 0
        return
      }

      const currentY = window.scrollY ?? 0
      const deltaY = currentY - lastScrollY
      lastScrollY = currentY

      if (currentY <= 80 || deltaY < -6) {
        clearIdleTimer()
        setIsMobileTucked(false)
        return
      }

      if (deltaY > 8 && currentY > 120) {
        setIsMobileTucked(true)
      }

      clearIdleTimer()
      idleTimer = setTimeout(() => {
        setIsMobileTucked(false)
      }, 900)
    }

    const handleResize = () => {
      if (window.innerWidth >= 640) {
        clearIdleTimer()
        setIsMobileTucked(false)
      }
    }

    window.addEventListener("scroll", handleScroll, { passive: true })
    window.addEventListener("resize", handleResize, { passive: true })
    return () => {
      clearIdleTimer()
      window.removeEventListener("scroll", handleScroll)
      window.removeEventListener("resize", handleResize)
    }
  }, [])

  const whatsappUrl = toWaMeUrl(
    whatsappNumber,
    `${BASE_GREETING}${attributionSuffix}`
  )

  return (
    <div
      className={cn(
        "group fixed right-3.5 bottom-[max(0.875rem,env(safe-area-inset-bottom))] z-30 flex items-center transition-[opacity,transform] duration-200 motion-reduce:transform-none motion-reduce:transition-none sm:right-6 sm:bottom-6 print:hidden",
        isMobileTucked &&
          "max-sm:pointer-events-none max-sm:translate-y-3 max-sm:opacity-0 max-sm:focus-within:pointer-events-auto max-sm:focus-within:translate-y-0 max-sm:focus-within:opacity-100"
      )}
    >
      {/* Tooltip Label on Hover (Desktop) */}
      <span className="pointer-events-none mr-3 hidden translate-x-2 rounded-full border border-gold-border bg-primary px-3.5 py-1.5 text-xs font-medium whitespace-nowrap text-primary-foreground opacity-0 shadow-lg transition-[opacity,transform] duration-200 group-hover:translate-x-0 group-hover:opacity-100 motion-reduce:transform-none motion-reduce:transition-none sm:inline-block">
        24/7 Pilgrim Concierge · Direct WhatsApp
      </span>

      {/* WhatsApp Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contact Al Ramlah Travels on WhatsApp"
        onClick={() => {
          trackPublicEvent("whatsapp_cta_clicked", {
            surface: pathname || "/",
          })
        }}
        className="relative flex size-11 items-center justify-center rounded-full border-2 border-gold bg-primary text-primary-foreground shadow-lg transition-[background-color,transform] duration-200 hover:scale-105 hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-95 motion-reduce:transform-none motion-reduce:transition-none sm:size-14"
      >
        {/* Pulsing Online Ping Indicator */}
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 flex size-3.5 items-center justify-center sm:size-4.5"
        >
          <span className="absolute inline-flex size-full rounded-full bg-gold opacity-75 motion-safe:animate-ping" />
          <span className="relative inline-flex size-2.5 rounded-full border-2 border-primary bg-gold sm:size-3.5" />
        </span>

        {/* WhatsApp Icon */}
        <MessageCircle
          className="size-5 fill-primary-foreground/10 stroke-[2.2] sm:size-7"
          aria-hidden="true"
        />
      </a>
    </div>
  )
}
