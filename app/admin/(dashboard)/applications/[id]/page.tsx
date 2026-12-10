import * as React from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { and, asc, desc, eq, inArray } from "drizzle-orm"
import { ArrowLeft } from "lucide-react"
import { z } from "zod"

import { getAdminApplicationDocumentPortalData } from "@/app/actions/pilgrim-documents"
import { ApplicationDossier } from "@/components/admin/applications/application-dossier"
import { BookingPricingAndPaymentCard } from "@/components/admin/applications/booking-pricing-and-payment-card"
import { PostTripReviewCard } from "@/components/admin/applications/post-trip-review-card"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { db } from "@/db"
import * as schema from "@/db/schema"
import { requireAdminPageSession } from "@/lib/auth-guard"
import { BRAND_GOOGLE_REVIEW_URL } from "@/lib/constants/brand"
import { resolveAnchorReturnDateIso } from "@/lib/domain/pilgrim-documents"
import { calculateApplicationRateHints } from "@/lib/domain/quote-hints"
import {
  buildPostTripGoogleReviewWaMeHref,
  evaluatePostTripReviewEligibility,
  GOOGLE_REVIEW_AUDIT_ACTION,
} from "@/lib/seo/google-review-qr"
import { buildMediaProxyPath } from "@/lib/storage/r2"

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
  const session = await requireAdminPageSession()
  if (session.user.mustChangePassword) {
    return null
  }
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
    latestReviewOutreachRow,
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
    isSuperAdmin
      ? db.query.hotels.findMany({
          where: eq(schema.hotels.isActive, true),
        })
      : Promise.resolve([]),
    isSuperAdmin
      ? db.query.vehicles.findMany({
          where: eq(schema.vehicles.isActive, true),
        })
      : Promise.resolve([]),
    isSuperAdmin
      ? db.query.transportSectors.findMany({
          where: eq(schema.transportSectors.isActive, true),
        })
      : Promise.resolve([]),
    isSuperAdmin ? db.query.transportRates.findMany() : Promise.resolve([]),
    isSuperAdmin ? db.query.visaRates.findMany() : Promise.resolve([]),
    isSuperAdmin ? db.query.agencySettings.findFirst() : Promise.resolve(null),
    isSuperAdmin
      ? db.query.suppliers
          .findMany({
            where: eq(schema.suppliers.isActive, true),
            orderBy: [asc(schema.suppliers.name)],
          })
          .catch(() => [])
      : Promise.resolve([]),
    db
      .select({
        id: schema.applicationPayments.id,
        entryType: schema.applicationPayments.entryType,
        amountPkr: schema.applicationPayments.amountPkr,
        paymentMethod: schema.applicationPayments.paymentMethod,
        bankReference: schema.applicationPayments.bankReference,
        receiptR2Key: schema.applicationPayments.receiptR2Key,
        notes: schema.applicationPayments.notes,
        verifiedAt: schema.applicationPayments.verifiedAt,
        voidedAt: schema.applicationPayments.voidedAt,
        voidReason: schema.applicationPayments.voidReason,
        createdAt: schema.applicationPayments.createdAt,
      })
      .from(schema.applicationPayments)
      .where(eq(schema.applicationPayments.applicationId, parsedId.data))
      .orderBy(desc(schema.applicationPayments.createdAt)),
    getAdminApplicationDocumentPortalData(application.id),
    application.status === "approved"
      ? db
          .select({
            createdAt: schema.auditLogs.createdAt,
            afterJson: schema.auditLogs.afterJson,
          })
          .from(schema.auditLogs)
          .where(
            and(
              eq(schema.auditLogs.entityType, "application"),
              eq(schema.auditLogs.entityId, application.id),
              eq(schema.auditLogs.action, GOOGLE_REVIEW_AUDIT_ACTION)
            )
          )
          .orderBy(desc(schema.auditLogs.createdAt))
          .limit(1)
          .then((rows) => rows[0] ?? null)
      : Promise.resolve(null),
  ])

  const anchorReturnDateIso = resolveAnchorReturnDateIso({
    ksaDepartureDate: application.ksaDepartureDate,
    groupReturnDate:
      application.groupDeparture?.returnDate ??
      application.groupTicket?.returnDate ??
      null,
    ksaArrivalDate:
      application.ksaArrivalDate ??
      application.groupTicket?.outboundDate ??
      null,
    totalKsaDays: application.totalKsaDays,
  })
  const reviewEligibility =
    application.status === "approved"
      ? evaluatePostTripReviewEligibility(anchorReturnDateIso)
      : null
  const reviewWaMeHref =
    application.status === "approved"
      ? buildPostTripGoogleReviewWaMeHref({
          customerWhatsappOrPhone:
            application.customerWhatsapp || application.customerPhone,
          customerName: application.customerName,
          referenceNumber: application.referenceNumber,
        })
      : null
  const lastRequestedAtIso = latestReviewOutreachRow?.createdAt
    ? latestReviewOutreachRow.createdAt.toISOString()
    : null
  const lastRequestedChannel =
    latestReviewOutreachRow?.afterJson &&
    typeof latestReviewOutreachRow.afterJson === "object" &&
    "channel" in latestReviewOutreachRow.afterJson &&
    typeof latestReviewOutreachRow.afterJson.channel === "string"
      ? latestReviewOutreachRow.afterJson.channel
      : null

  const sarToPkrRate = isSuperAdmin ? Number(settings?.sarToPkrRate) || 75 : 0

  type RateHintStayInput = NonNullable<
    Parameters<typeof calculateApplicationRateHints>[0]["hotelStays"]
  >[number]

  const rateHints = isSuperAdmin
    ? (() => {
        const rateHintInput = {
          includeVisa: application.includeVisa,
          includeHotels: application.includeHotels,
          includeTransport: application.includeTransport,
          includeZiyarat: application.includeZiyarat,
          totalKsaDays: application.totalKsaDays,
          ksaArrivalDate: application.ksaArrivalDate,
          ksaDepartureDate: application.ksaDepartureDate,
          totalPassportCount: application.totalPassportCount,
          bedAndSeatCount: application.bedAndSeatCount,
          lockedVisaRatePerPersonPkr: application.lockedVisaRatePerPersonPkr,
          ziyaratScope: application.ziyaratScope,
          ziyaratVehicleId: application.ziyaratVehicleId,
          hotelStays: application.hotelStays.map((s) => ({
            city: s.city,
            hotelId: s.hotelId,
            nights: s.nights,
            roomCategory: s.roomCategory,
            sharedRoomType:
              s.sharedRoomType as RateHintStayInput["sharedRoomType"],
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
        }

        return calculateApplicationRateHints(
          rateHintInput,
          {
            hotels,
            vehicles,
            transportSectors,
            transportRates,
            visaRates,
          },
          sarToPkrRate
        )
      })()
    : null

  const normalizeDossierStayHotel = (
    hotel: (typeof application.hotelStays)[number]["hotel"],
    redactRates: boolean
  ) => ({
    ...hotel,
    starRating: hotel.starRating ?? 0,
    distanceMeters: hotel.distanceMeters ?? 0,
    ...(redactRates
      ? {
          sharingPriceSar: 0,
          roomPriceSar: 0,
          quadPriceSar: 0,
          triplePriceSar: 0,
          doublePriceSar: 0,
          breakfastPriceSarPerPax: 0,
          lunchPriceSarPerPax: 0,
          dinnerPriceSarPerPax: 0,
          fullBoardPriceSarPerPax: 0,
        }
      : {}),
  })

  const normalizeDossierPackageHotel = (
    hotel: NonNullable<typeof application.groupPackage>["makkahHotel"],
    redactRates: boolean
  ) =>
    hotel
      ? {
          ...hotel,
          starRating: hotel.starRating ?? undefined,
          distanceMeters: hotel.distanceMeters ?? 0,
          ...(redactRates
            ? {
                sharingPriceSar: 0,
                roomPriceSar: 0,
                quadPriceSar: 0,
                triplePriceSar: 0,
                doublePriceSar: 0,
                breakfastPriceSarPerPax: 0,
                lunchPriceSarPerPax: 0,
                dinnerPriceSarPerPax: 0,
                fullBoardPriceSarPerPax: 0,
              }
            : {}),
        }
      : null

  // T-061: Deep-redact wholesale net cost, commission, supplier attribution, SAR tariffs & internal notes for non-super_admin
  const safeDossierApplication = isSuperAdmin
    ? {
        ...application,
        groupPackage: application.groupPackage
          ? {
              ...application.groupPackage,
              makkahHotel: normalizeDossierPackageHotel(
                application.groupPackage.makkahHotel,
                false
              ),
              madinahHotel: normalizeDossierPackageHotel(
                application.groupPackage.madinahHotel,
                false
              ),
            }
          : null,
        hotelStays: application.hotelStays.map((stay) => ({
          ...stay,
          hotel: normalizeDossierStayHotel(stay.hotel, false),
        })),
      }
    : {
        ...application,
        supplierId: null,
        supplier: null,
        supplierNetCostPkr: 0,
        commissionPkr: 0,
        internalAdminNotes: null,
        ziyaratVehicle: application.ziyaratVehicle
          ? {
              ...application.ziyaratVehicle,
              defaultRateSar: 0,
              ziyaratRateSar: 0,
            }
          : null,
        groupPackage: application.groupPackage
          ? {
              ...application.groupPackage,
              supplierId: null,
              vendorExternalRef: null,
              netSharingPkr: null,
              netQuintPkr: null,
              netQuadPkr: null,
              netTriplePkr: null,
              netDoublePkr: null,
              netChildWithoutBedPkr: null,
              netInfantPkr: null,
              markupMode: null,
              markupValue: null,
              lastSyncedAt: null,
              multiHotelOptions: (
                application.groupPackage.multiHotelOptions ?? []
              ).map((opt) => ({
                ...opt,
                vendorExternalRef: undefined,
                netSharingPkr: null,
                netQuintPkr: null,
                netQuadPkr: null,
                netTriplePkr: null,
                netDoublePkr: null,
              })),
              makkahHotel: normalizeDossierPackageHotel(
                application.groupPackage.makkahHotel,
                true
              ),
              madinahHotel: normalizeDossierPackageHotel(
                application.groupPackage.madinahHotel,
                true
              ),
            }
          : null,
        groupDeparture: application.groupDeparture
          ? {
              ...application.groupDeparture,
              vendorExternalRef: null,
              lastSyncedAt: null,
            }
          : null,
        groupTicket: application.groupTicket
          ? {
              ...application.groupTicket,
              supplierId: null,
              vendorExternalRef: null,
              upstreamSource: null,
              netAdultPkr: null,
              netChildPkr: null,
              netInfantPkr: null,
              markupMode: null,
              markupValue: null,
              lastSyncedAt: null,
            }
          : null,
        hotelStays: application.hotelStays.map((stay) => ({
          ...stay,
          hotel: normalizeDossierStayHotel(stay.hotel, true),
        })),
        transportSegments: application.transportSegments.map((seg) => ({
          ...seg,
          sector: {
            ...seg.sector,
            sharedBusRateSarPerPax: 0,
            terminalParkingFeeSar: 0,
          },
          vehicle: {
            ...seg.vehicle,
            defaultRateSar: 0,
            ziyaratRateSar: 0,
          },
        })),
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

  const mappedPaymentsHistory = paymentsHistory.map((p) => {
    let receiptProxyUrl: string | null = null
    if (p.receiptR2Key) {
      try {
        receiptProxyUrl = buildMediaProxyPath(p.receiptR2Key)
      } catch {
        receiptProxyUrl = null
      }
    }
    return {
      id: p.id,
      entryType: p.entryType,
      amountPkr: p.amountPkr,
      paymentMethod: p.paymentMethod,
      bankReference: p.bankReference,
      receiptR2Key: p.receiptR2Key,
      receiptProxyUrl,
      notes: p.notes,
      verifiedAt: p.verifiedAt,
      voidedAt: p.voidedAt,
      voidReason: p.voidReason,
      createdAt: p.createdAt,
    }
  })

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumb & Navigation */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Breadcrumb>
          <BreadcrumbList className="text-xs">
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/admin" />}>
                Overview
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink
                render={<Link href="/admin/applications" />}
                className="inline-flex items-center gap-1"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                <span>Applications</span>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {application.referenceNumber}
              </span>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-medium text-primary">
                Booking &amp; Payments
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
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

        <div className="flex flex-col gap-6 lg:col-span-5">
          <BookingPricingAndPaymentCard
            application={ledgerApplication}
            paymentsHistory={mappedPaymentsHistory}
            currentUserRole={session.user.role}
            rateHints={rateHints}
            sarToPkrRate={sarToPkrRate}
            suppliers={safeSuppliers}
            portalPath={
              documentPortalData?.unlocked ? documentPortalData.portalPath : null
            }
          />

          {application.status === "approved" && reviewEligibility && (
            <PostTripReviewCard
              applicationId={application.id}
              referenceNumber={application.referenceNumber}
              customerName={application.customerName}
              customerEmail={application.customerEmail}
              waMeHref={reviewWaMeHref}
              reviewUrl={BRAND_GOOGLE_REVIEW_URL}
              eligibility={reviewEligibility}
              lastRequestedAtIso={lastRequestedAtIso}
              lastRequestedChannel={lastRequestedChannel}
            />
          )}
        </div>
      </div>
    </div>
  )
}
