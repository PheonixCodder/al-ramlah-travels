import * as React from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { asc, desc, eq, inArray } from "drizzle-orm"
import { ArrowLeft, ChevronRight } from "lucide-react"
import { z } from "zod"

import { getAdminApplicationDocumentPortalData } from "@/app/actions/pilgrim-documents"
import { ApplicationDossier } from "@/components/admin/applications/application-dossier"
import { BookingPricingAndPaymentCard } from "@/components/admin/applications/booking-pricing-and-payment-card"
import { db } from "@/db"
import * as schema from "@/db/schema"
import { requireAdmin } from "@/lib/auth-guard"
import { calculateApplicationRateHints } from "@/lib/domain/quote-hints"

export const metadata: Metadata = {
  title: "Pilgrim Booking Dossier & Payments | Al Ramlah Travels Admin",
  robots: { index: false, follow: false },
}

const uuidParamSchema = z.string().uuid()

interface ApplicationDetailPageProps {
  params: Promise<{
    id: string
  }>
}

export default async function ApplicationDetailPage({
  params,
}: ApplicationDetailPageProps) {
  const session = await requireAdmin()
  const { id } = await params

  const parsedId = uuidParamSchema.safeParse(id)
  if (!parsedId.success) {
    notFound()
  }

  const application = await db.query.applications.findFirst({
    where: eq(schema.applications.id, parsedId.data),
    columns: {
      documentPortalTokenHash: false,
      documentPortalTokenEncrypted: false,
    },
    with: {
      hotelStays: {
        with: {
          hotel: true,
        },
        orderBy: [asc(schema.applicationHotelStays.stayOrder)],
      },
      transportSegments: {
        with: {
          sector: true,
          vehicle: true,
        },
        orderBy: [asc(schema.applicationTransportSegments.segmentOrder)],
      },
      departureCity: true,
      preferredAirline: true,
      ziyaratVehicle: true,
      groupPackage: {
        with: {
          makkahHotel: true,
          madinahHotel: true,
          airline: true,
        },
      },
      groupDeparture: {
        with: {
          departureCity: true,
        },
      },
      groupTicket: true,
      supplier: true,
      assignedStaff: true,
    },
  })

  if (!application) {
    notFound()
  }

  const isSuperAdmin = session.user.role === "super_admin"

  const [
    ziyaratPlacesResult,
    hotels,
    vehicles,
    transportSectors,
    transportRates,
    visaRates,
    settings,
    suppliers,
    paymentsHistory,
    documentPortalData,
  ] = await Promise.all([
    application.selectedZiyaratPlaceIds &&
    application.selectedZiyaratPlaceIds.length > 0
      ? db.query.ziyaratPlaces
          .findMany({
            where: inArray(
              schema.ziyaratPlaces.id,
              application.selectedZiyaratPlaceIds
            ),
          })
          .catch(() => [])
      : Promise.resolve([]),
    db.query.hotels.findMany({
      where: eq(schema.hotels.isActive, true),
    }),
    db.query.vehicles.findMany({
      where: eq(schema.vehicles.isActive, true),
    }),
    db.query.transportSectors.findMany({
      where: eq(schema.transportSectors.isActive, true),
    }),
    db.query.transportRates.findMany(),
    db.query.visaRates.findMany(),
    db.query.agencySettings.findFirst(),
    isSuperAdmin
      ? db.query.suppliers
          .findMany({
            where: eq(schema.suppliers.isActive, true),
            orderBy: [asc(schema.suppliers.name)],
          })
          .catch(() => [])
      : Promise.resolve([]),
    db
      .select()
      .from(schema.applicationPayments)
      .where(eq(schema.applicationPayments.applicationId, parsedId.data))
      .orderBy(desc(schema.applicationPayments.createdAt)),
    getAdminApplicationDocumentPortalData(application.id),
  ])

  const sarToPkrRate = Number(settings?.sarToPkrRate) || 75

  const rateHints = calculateApplicationRateHints(
    {
      includeVisa: application.includeVisa,
      includeHotels: application.includeHotels,
      includeTransport: application.includeTransport,
      includeZiyarat: application.includeZiyarat,
      totalKsaDays: application.totalKsaDays,
      ksaArrivalDate: application.ksaArrivalDate,
      ksaDepartureDate: application.ksaDepartureDate,
      totalPassportCount: application.totalPassportCount,
      bedAndSeatCount: application.bedAndSeatCount,
      ziyaratScope: application.ziyaratScope,
      ziyaratVehicleId: application.ziyaratVehicleId,
      hotelStays: application.hotelStays.map((s) => ({
        city: s.city,
        hotelId: s.hotelId,
        nights: s.nights,
        roomCategory: s.roomCategory,
        sharedRoomType:
          s.sharedRoomType === "quint" ? "quad" : s.sharedRoomType,
        privateRoomAllocation: s.privateRoomAllocation,
        mealPlan: s.mealPlan,
        includeBreakfast: s.includeBreakfast,
        includeLunch: s.includeLunch,
        includeDinner: s.includeDinner,
      })),
      transportSegments: application.transportSegments.map((s) => ({
        sectorId: s.sectorId,
        vehicleId: s.vehicleId,
        serviceType: s.serviceType,
        vehicleQuantity: s.vehicleQuantity,
      })),
    },
    {
      hotels,
      vehicles,
      transportSectors,
      transportRates,
      visaRates,
    },
    sarToPkrRate
  )

  // T-061: Redact wholesale net cost, commission, supplier attribution & internal notes for non-super_admin
  const safeDossierApplication = {
    ...application,
    supplierId: isSuperAdmin ? application.supplierId : null,
    supplier: isSuperAdmin ? application.supplier : null,
    supplierNetCostPkr: isSuperAdmin ? application.supplierNetCostPkr : 0,
    commissionPkr: isSuperAdmin ? application.commissionPkr : 0,
    internalAdminNotes: isSuperAdmin ? application.internalAdminNotes : null,
  }

  const safeSuppliers = isSuperAdmin
    ? suppliers.map((s) => ({
        id: s.id,
        name: s.name,
        codePrefix: s.codePrefix,
      }))
    : []

  const ledgerApplication = {
    id: application.id,
    referenceNumber: application.referenceNumber,
    source: application.source,
    status: application.status,
    customerName: application.customerName,
    customerPhone: application.customerPhone,
    customerWhatsapp: application.customerWhatsapp,
    customerEmail: application.customerEmail,
    ksaArrivalDate: application.ksaArrivalDate,
    ksaDepartureDate: application.ksaDepartureDate,
    totalPassportCount: application.totalPassportCount,
    totalKsaDays: application.totalKsaDays,
    agreedTotalPkr: application.agreedTotalPkr,
    depositRequiredPkr: application.depositRequiredPkr,
    amountPaidPkr: application.amountPaidPkr,
    paymentStatus: application.paymentStatus,
    supplierId: isSuperAdmin ? application.supplierId : null,
    supplierNetCostPkr: isSuperAdmin ? application.supplierNetCostPkr : 0,
    commissionPkr: isSuperAdmin ? application.commissionPkr : 0,
    customerPriceNotes: application.customerPriceNotes,
    internalAdminNotes: isSuperAdmin ? application.internalAdminNotes : null,
    voucherToken: application.voucherToken,
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumb & Navigation */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 rounded transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Overview
          </Link>
          <ChevronRight
            className="size-3 text-muted-foreground/60"
            aria-hidden="true"
          />
          <Link
            href="/admin/applications"
            className="inline-flex items-center gap-1 rounded transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Applications</span>
          </Link>
          <ChevronRight
            className="size-3 text-muted-foreground/60"
            aria-hidden="true"
          />
          <span className="font-mono font-semibold text-foreground tabular-nums">
            {application.referenceNumber}
          </span>
          <ChevronRight
            className="size-3 text-muted-foreground/60"
            aria-hidden="true"
          />
          <span className="font-medium text-primary">
            Booking &amp; Payments
          </span>
        </div>
      </div>

      {/* Main 2-Column Responsive Workspace */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ApplicationDossier
            application={safeDossierApplication}
            ziyaratPlaces={ziyaratPlacesResult}
            documentPortal={documentPortalData}
          />
        </div>

        <div className="lg:col-span-5">
          <BookingPricingAndPaymentCard
            application={ledgerApplication}
            paymentsHistory={paymentsHistory}
            currentUserRole={session.user.role}
            rateHints={rateHints}
            sarToPkrRate={sarToPkrRate}
            suppliers={safeSuppliers}
            portalPath={
              documentPortalData?.unlocked ? documentPortalData.portalPath : null
            }
          />
        </div>
      </div>
    </div>
  )
}
