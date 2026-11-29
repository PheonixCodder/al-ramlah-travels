import * as React from "react"
import { desc, eq } from "drizzle-orm"

import { db } from "@/db"
import * as schema from "@/db/schema"
import { requireAdmin } from "@/lib/auth-guard"
import {
  DeskHubClient,
  type DeskApplicationItem,
} from "@/components/admin/hubs/desk-hub-client"
import type { ContactMessageData } from "@/components/admin/catalog/messages-client"

export const metadata = {
  title: "Bookings & Inquiries Desk | Al Ramlah Travels Admin",
}

function getServerNowMs(): number {
  return Date.now()
}

interface AdminDeskPageProps {
  searchParams: Promise<{
    tab?: string
    view?: string
    q?: string
    status?: string
    source?: string
    filter?: string
  }>
}

/**
 * Hub 3: Bookings & Inquiries Desk (/admin/desk) (`OD-12`)
 * Streamlined 2-tab workbench:
 * 1. `pipeline`: Applications Kanban & Table views with direct payment/booking status
 * 2. `inquiries`: Website Contact Messages & Hajj 2027 Inquiries
 */
export default async function AdminDeskPage({
  searchParams,
}: AdminDeskPageProps) {
  await requireAdmin()

  const params = await searchParams
  const rawTab = (params.tab || "").trim().toLowerCase()
  const activeTab =
    rawTab === "inquiries" || rawTab === "web_messages" || rawTab === "messages"
      ? "inquiries"
      : "pipeline"

  // Fetch Applications, Website Contact Messages & Agency Settings in parallel
  const [rawApplications, contactMessagesList, settingsRows] =
    await Promise.all([
      db.query.applications
        .findMany({
          orderBy: [desc(schema.applications.createdAt)],
          with: {
            departureCity: {
              columns: { cityName: true, airportCode: true },
            },
            groupPackage: {
              columns: { title: true },
            },
            groupTicket: {
              columns: { ticketCode: true, sector: true },
            },
          },
          limit: 200,
        })
        .catch((err) => {
          console.warn("[desk-page] Applications query fallback:", err)
          return []
        }),
      db
        .select({
          id: schema.contactMessages.id,
          name: schema.contactMessages.name,
          email: schema.contactMessages.email,
          phone: schema.contactMessages.phone,
          whatsapp: schema.contactMessages.whatsapp,
          subject: schema.contactMessages.subject,
          message: schema.contactMessages.message,
          status: schema.contactMessages.status,
          adminNotes: schema.contactMessages.adminNotes,
          utmSource: schema.contactMessages.utmSource,
          utmMedium: schema.contactMessages.utmMedium,
          utmCampaign: schema.contactMessages.utmCampaign,
          utmContent: schema.contactMessages.utmContent,
          utmTerm: schema.contactMessages.utmTerm,
          landingPage: schema.contactMessages.landingPage,
          httpReferrer: schema.contactMessages.httpReferrer,
          createdAt: schema.contactMessages.createdAt,
        })
        .from(schema.contactMessages)
        .orderBy(desc(schema.contactMessages.createdAt))
        .limit(100)
        .catch((err): ContactMessageData[] => {
          console.warn("[desk-page] Contact messages query fallback:", err)
          return []
        }),
      db
        .select({
          slaOverdueHours: schema.agencySettings.slaOverdueHours,
        })
        .from(schema.agencySettings)
        .where(eq(schema.agencySettings.id, "default"))
        .limit(1)
        .catch((err) => {
          console.warn("[desk-page] Agency settings query fallback:", err)
          return []
        }),
    ])

  const applicationsList: DeskApplicationItem[] = rawApplications.map(
    (app) => ({
      id: app.id,
      referenceNumber: app.referenceNumber,
      source: app.source,
      status: app.status,
      presetMode: app.presetMode,
      customerName: app.customerName,
      customerPhone: app.customerPhone,
      customerWhatsapp: app.customerWhatsapp,
      customerCity: app.customerCity,
      adults: app.adults,
      children: app.children,
      infants: app.infants,
      totalPassportCount: app.totalPassportCount,
      bedAndSeatCount: app.bedAndSeatCount,
      includeVisa: app.includeVisa,
      includeFlights: app.includeFlights,
      includeHotels: app.includeHotels,
      includeTransport: app.includeTransport,
      includeZiyarat: app.includeZiyarat,
      ksaArrivalDate: app.ksaArrivalDate,
      ksaDepartureDate: app.ksaDepartureDate,
      totalKsaDays: app.totalKsaDays,
      calculatedVisaTotalPkr: app.calculatedVisaTotalPkr,
      agreedTotalPkr: app.agreedTotalPkr,
      amountPaidPkr: app.amountPaidPkr,
      paymentStatus: app.paymentStatus,
      createdAt: app.createdAt,
      quotes:
        app.agreedTotalPkr > 0
          ? [
              {
                id: app.id,
                grandTotalPkr: app.agreedTotalPkr,
                paymentStatus: app.paymentStatus,
                quotedAt: app.quoteSentAt,
              },
            ]
          : [],
      departureCity: app.departureCity
        ? {
            cityName: app.departureCity.cityName,
            airportCode: app.departureCity.airportCode,
          }
        : null,
      groupPackage: app.groupPackage
        ? {
            title: app.groupPackage.title,
          }
        : null,
      groupTicket: app.groupTicket
        ? {
            ticketCode: app.groupTicket.ticketCode,
            sector: app.groupTicket.sector,
          }
        : null,
    })
  )

  const slaHours = settingsRows[0]?.slaOverdueHours || 24

  return (
    <DeskHubClient
      initialTab={activeTab}
      initialView={params.view === "table" ? "table" : "kanban"}
      initialQuery={params.q || ""}
      initialStatus={params.status || "all"}
      initialSource={params.source || "all"}
      initialFilter={params.filter === "overdue" ? "overdue" : ""}
      initialNowMs={getServerNowMs()}
      applications={applicationsList}
      slaHours={slaHours}
      contactMessages={contactMessagesList}
    />
  )
}
