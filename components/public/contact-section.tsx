"use client"

import * as React from "react"
import { useState } from "react"
import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { Controller, useForm, useWatch } from "react-hook-form"
import { z } from "zod"
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
} from "lucide-react"
import { submitPublicContactInquiryAction } from "@/app/actions/applications"
import { useSafeQueryClient } from "@/components/providers/query-provider"
import {
  normalizePublicPhone,
  toWaMeUrl,
} from "@/components/public/public-utils"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import {
  DEFAULT_COMPANY_INFO,
  formatPkPhoneDisplay,
  toTelHref,
} from "@/lib/company-info"
import { readStoredAttribution } from "@/lib/seo/utm"
import { cn } from "@/lib/utils"

export interface AgencyContactInfo {
  agencyName: string
  tagline: string
  primaryWhatsapp: string
  secondaryPhone?: string | null
  supportEmail: string
  officeAddress: string
  workingHours: string
  mapsEmbedUrl?: string | null
  dtsLicense?: string | null
  moraLicense?: string | null
  iataCode?: string | null
  ntnNumber?: string | null
}

export interface ContactSectionProps {
  settings?: AgencyContactInfo | null
  variant?: "full" | "form-only"
}

const CONTACT_SUBJECT_ITEMS = [
  { value: "General Umrah Inquiry", label: "General Umrah Inquiry" },
  {
    value: "Custom Family Package Quote",
    label: "Custom Family Package Quote",
  },
  { value: "Group Departure Booking", label: "Group Departure Booking" },
  {
    value: "Hajj 2027 Pre-Registration (Maktab A+ / A / B / C)",
    label: "Hajj 2027 Pre-Registration (Maktab A+ / A / B / C)",
  },
  {
    value: "Corporate / Institution Pilgrimage",
    label: "Corporate / Institution Pilgrimage",
  },
] as const

const contactFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(120, "Full name is too long."),
    phone: z
      .string()
      .trim()
      .refine((v) => normalizePublicPhone(v) !== null, {
        message:
          "Enter a valid Pakistani (03XX XXXXXXX) or international phone number.",
      }),
    whatsappSameAsPhone: z.boolean(),
    whatsapp: z.string().trim(),
    email: z
      .string()
      .trim()
      .refine(
        (v) => v.length === 0 || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
        "Enter a valid email address or leave blank."
      ),
    subject: z.string().trim().min(3, "Subject is required.").max(160),
    message: z
      .string()
      .trim()
      .min(
        10,
        "Please share at least 10 characters so our concierge can assist."
      )
      .max(2000, "Message must be 2,000 characters or fewer."),
    honeypot: z.string(),
  })
  .superRefine((values, ctx) => {
    if (
      !values.whatsappSameAsPhone &&
      values.whatsapp.length > 0 &&
      normalizePublicPhone(values.whatsapp) === null
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["whatsapp"],
        message: "Enter a valid WhatsApp phone number.",
      })
    }
  })

type ContactFormValues = z.infer<typeof contactFormSchema>

function cleanLicenseValue(val?: string | null): string | null {
  if (!val) return null
  const trimmed = val.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function ContactSection({
  settings,
  variant = "full",
}: ContactSectionProps) {
  const info = settings || DEFAULT_COMPANY_INFO
  const isFormOnly = variant === "form-only"
  const FormHeadingTag = isFormOnly ? "h2" : "h3"
  const queryClient = useSafeQueryClient()
  const [success, setSuccess] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: "",
      phone: "",
      whatsappSameAsPhone: true,
      whatsapp: "",
      email: "",
      subject: "General Umrah Inquiry",
      message: "",
      honeypot: "",
    },
  })

  const whatsappSameAsPhone =
    useWatch({
      control: form.control,
      name: "whatsappSameAsPhone",
    }) ?? true

  const inquiryMutation = useMutation(
    {
      mutationFn: async (values: ContactFormValues) =>
        submitPublicContactInquiryAction({
          name: values.name.trim(),
          phone: values.phone.trim(),
          whatsapp: values.whatsappSameAsPhone
            ? values.phone.trim()
            : values.whatsapp.trim() || undefined,
          email: values.email.trim() || undefined,
          subject: values.subject,
          message: values.message.trim(),
          honeypot: values.honeypot,
          attribution: readStoredAttribution(),
        }),
      onSuccess: (res) => {
        if (!res.success) {
          setSuccess(false)
          const msg =
            res.error || "Please review the highlighted fields and try again."
          setServerError(msg)
          if (res.fieldErrors) {
            for (const [key, fieldMsg] of Object.entries(res.fieldErrors)) {
              if (
                key === "name" ||
                key === "phone" ||
                key === "whatsapp" ||
                key === "email" ||
                key === "subject" ||
                key === "message"
              ) {
                form.setError(key, { message: fieldMsg })
              }
            }
          }
          toast.add({
            title: "Unable to send inquiry",
            description: msg,
            type: "error",
          })
          return
        }

        setSuccess(true)
        setServerError(null)
        form.reset({
          name: "",
          phone: "",
          whatsappSameAsPhone: true,
          whatsapp: "",
          email: "",
          subject: form.getValues("subject"),
          message: "",
          honeypot: "",
        })
        toast.add({
          title: "Inquiry Routed to Lahore Desk",
          description:
            "Our travel directors will call or WhatsApp you within 24 hours.",
          type: "success",
        })
      },
      onError: (err) => {
        setSuccess(false)
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to send message. Please try again or WhatsApp us directly."
        setServerError(msg)
        toast.add({
          title: "Network Error",
          description: msg,
          type: "error",
        })
      },
    },
    queryClient
  )

  const onSubmit = form.handleSubmit((values) => {
    if (inquiryMutation.isPending) return
    setSuccess(false)
    setServerError(null)
    inquiryMutation.mutate(values)
  })

  const primaryWaHref = toWaMeUrl(
    info.primaryWhatsapp,
    "Assalam-o-Alaikum Al Ramlah Travels! I would like to connect with your Lahore concierge desk regarding pilgrimage services."
  )
  const primaryTelHref = toTelHref(info.primaryWhatsapp)
  const primaryDisplay = formatPkPhoneDisplay(info.primaryWhatsapp)
  const secondaryTelHref = info.secondaryPhone
    ? toTelHref(info.secondaryPhone)
    : null
  const secondaryDisplay = info.secondaryPhone
    ? formatPkPhoneDisplay(info.secondaryPhone)
    : null

  const safeMapsUrl =
    info.mapsEmbedUrl && info.mapsEmbedUrl.startsWith("https://")
      ? info.mapsEmbedUrl
      : DEFAULT_COMPANY_INFO.mapsEmbedUrl

  // OD-10: Only render verified regulatory licenses when explicitly set in agencySettings
  const verifiedLicenses: Array<{ label: string; value: string }> = []
  const dts = cleanLicenseValue(info.dtsLicense)
  const mora = cleanLicenseValue(info.moraLicense)
  const iata = cleanLicenseValue(info.iataCode)
  const ntn = cleanLicenseValue(info.ntnNumber)
  if (dts) verifiedLicenses.push({ label: "DTS License", value: dts })
  if (mora) verifiedLicenses.push({ label: "MoRA / HGO", value: mora })
  if (iata) verifiedLicenses.push({ label: "IATA", value: iata })
  if (ntn) verifiedLicenses.push({ label: "NTN", value: ntn })

  const formSurface = (
    <div
      className={cn(
        "flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8",
        !isFormOnly && "h-full"
      )}
    >
      <div className="flex flex-col gap-1">
        <FormHeadingTag
          id={isFormOnly ? "contact-form-heading" : undefined}
          className={cn(
            "font-heading text-xl font-bold tracking-tight sm:text-2xl",
            isFormOnly ? "text-primary" : "text-foreground"
          )}
        >
          Send a Direct Message
        </FormHeadingTag>
        <p className="text-xs text-muted-foreground sm:text-sm">
          Have a specific itinerary request or flight inquiry? Our team responds
          within 24 hours.
        </p>
      </div>

      {success && !serverError && (
        <Alert
          role="status"
          aria-live="polite"
          className="border-primary/30 bg-primary/10 text-primary"
        >
          <CheckCircle2 aria-hidden="true" />
          <AlertTitle>Inquiry Received</AlertTitle>
          <AlertDescription className="text-primary/90">
            Thank you! Your message has been routed to our Lahore concierge
            team. We will call or WhatsApp you promptly.
          </AlertDescription>
        </Alert>
      )}

      {serverError && (
        <Alert
          role="alert"
          variant="destructive"
          className="border-destructive/30 bg-destructive/10 text-destructive"
        >
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Please Check Your Inquiry</AlertTitle>
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        {/* Hidden Honeypot Anti-Spam Trap (`T-055`) */}
        <Controller
          name="honeypot"
          control={form.control}
          render={({ field }) => (
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="c-website">Company Website</label>
              <input
                id="c-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
              />
            </div>
          )}
        />

        <FieldGroup className="gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel
                    htmlFor="c-name"
                    className="text-xs font-semibold"
                  >
                    Your Full Name *
                  </FieldLabel>
                  <Input
                    {...field}
                    id="c-name"
                    placeholder="e.g. Asad Qureshi"
                    aria-invalid={fieldState.invalid}
                    className="min-h-11 bg-background focus-visible:outline-2 focus-visible:outline-primary"
                    required
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel
                    htmlFor="c-email"
                    className="text-xs font-semibold"
                  >
                    Email Address (Optional)
                  </FieldLabel>
                  <Input
                    {...field}
                    id="c-email"
                    type="email"
                    placeholder="asad@example.com"
                    aria-invalid={fieldState.invalid}
                    className="min-h-11 bg-background focus-visible:outline-2 focus-visible:outline-primary"
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Controller
              name="phone"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel
                    htmlFor="c-phone"
                    className="text-xs font-semibold"
                  >
                    Phone Number *
                  </FieldLabel>
                  <Input
                    {...field}
                    id="c-phone"
                    type="tel"
                    placeholder="0327 4029701 or +44 7911 123456"
                    aria-invalid={fieldState.invalid}
                    onChange={(e) => {
                      const val = e.target.value
                      field.onChange(val)
                      if (form.getValues("whatsappSameAsPhone")) {
                        form.setValue("whatsapp", val)
                        form.clearErrors("whatsapp")
                      }
                    }}
                    className="min-h-11 bg-background font-mono tabular-nums focus-visible:outline-2 focus-visible:outline-primary"
                    required
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <div className="flex flex-col gap-2">
              <Controller
                name="whatsapp"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel
                      htmlFor="c-wa"
                      className="text-xs font-semibold"
                    >
                      WhatsApp Number
                    </FieldLabel>
                    <Input
                      {...field}
                      id="c-wa"
                      type="tel"
                      disabled={whatsappSameAsPhone}
                      placeholder={
                        whatsappSameAsPhone
                          ? "Same as phone number"
                          : "0327 4029701"
                      }
                      aria-invalid={fieldState.invalid}
                      className="min-h-11 bg-background font-mono tabular-nums focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-secondary/60 disabled:opacity-75"
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              <Controller
                name="whatsappSameAsPhone"
                control={form.control}
                render={({ field }) => (
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="c-wa-same"
                      checked={field.value}
                      onCheckedChange={(checked) => {
                        const isChecked = checked === true
                        field.onChange(isChecked)
                        if (isChecked) {
                          form.setValue("whatsapp", form.getValues("phone"))
                          form.clearErrors("whatsapp")
                        }
                      }}
                    />
                    <FieldLabel
                      htmlFor="c-wa-same"
                      className="cursor-pointer text-xs font-medium text-foreground"
                    >
                      WhatsApp is the same as phone
                    </FieldLabel>
                  </div>
                )}
              />
            </div>
          </div>

          <Controller
            name="subject"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="c-sub" className="text-xs font-semibold">
                  Inquiry Subject
                </FieldLabel>
                <Select
                  items={CONTACT_SUBJECT_ITEMS}
                  value={field.value}
                  disabled={inquiryMutation.isPending}
                  onValueChange={(nextVal) => {
                    if (nextVal !== null) field.onChange(nextVal)
                  }}
                >
                  <SelectTrigger
                    id="c-sub"
                    className="min-h-11 w-full bg-background px-3 text-sm text-foreground data-[size=default]:h-11"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    <SelectGroup>
                      {CONTACT_SUBJECT_ITEMS.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />

          <Controller
            name="message"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="c-msg" className="text-xs font-semibold">
                  How can we assist your journey? *
                </FieldLabel>
                <Textarea
                  {...field}
                  id="c-msg"
                  rows={4}
                  placeholder="Tell us about your estimated travel month, party size, preferred hotel distance from Haram, or specific airline..."
                  aria-invalid={fieldState.invalid}
                  className="bg-background focus-visible:outline-2 focus-visible:outline-primary"
                  required
                />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />

          <Button
            type="submit"
            disabled={inquiryMutation.isPending}
            className="min-h-11 w-full bg-primary py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {inquiryMutation.isPending ? (
              <Spinner data-icon="inline-start" aria-hidden="true" />
            ) : (
              <Send data-icon="inline-start" aria-hidden="true" />
            )}
            <span>Send Inquiry to Concierge</span>
          </Button>
        </FieldGroup>
      </form>
    </div>
  )

  if (isFormOnly) {
    return formSurface
  }

  return (
    <section
      id="contact"
      aria-labelledby="home-contact-heading"
      className="scroll-mt-20 border-t border-border bg-secondary/45 py-14 sm:py-16"
    >
      <div className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-8 px-4 sm:px-6 lg:px-8">
        {/* Editorial Left-Aligned Header */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex max-w-2xl flex-col gap-2">
            <h2
              id="home-contact-heading"
              className="font-heading text-2xl font-bold tracking-tight text-balance text-primary sm:text-3xl lg:text-4xl"
            >
              Connect with Our Lahore Cantt Travel Directors
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Whether you are coordinating a family Umrah, organizing an
              extended group, or visiting our Askari 10 headquarters in person,
              our ticketing desk responds within 24 hours.
            </p>
          </div>
          <div className="shrink-0">
            <Link
              href="/contact"
              className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none sm:text-sm"
            >
              <span>Visit Full Lahore Cantt Office &amp; Directions Guide</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left Panel: Deep Haramain Emerald Askari 10 HQ Card (5 cols) */}
          <div className="flex min-w-0 flex-col justify-between gap-6 rounded-2xl bg-primary p-6 text-primary-foreground shadow-xs sm:p-8 lg:col-span-5">
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <h3 className="font-heading text-xl font-bold text-primary-foreground sm:text-2xl">
                  Executive Agency Headquarters
                </h3>
                <p className="text-xs text-primary-foreground/80 sm:text-sm">
                  Askari 10, Airport Road, Lahore Cantt
                </p>
              </div>

              <div className="flex flex-col gap-4 text-sm">
                {/* Address */}
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-primary-foreground/10 text-gold">
                    <MapPin className="size-4" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="block font-semibold text-primary-foreground">
                      Physical Office (Lahore HQ)
                    </span>
                    <p className="text-xs leading-relaxed text-primary-foreground/85">
                      {info.officeAddress}
                    </p>
                    {safeMapsUrl && (
                      <a
                        href={safeMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-6 items-center gap-1 pt-0.5 text-xs font-semibold text-gold underline decoration-gold/50 underline-offset-4 transition-colors hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-80 motion-reduce:transition-none"
                      >
                        <span>Open Askari 10 Lahore HQ on Google Maps</span>
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>

                {/* WhatsApp + E.164 Call */}
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-primary-foreground/10 text-gold">
                    <MessageCircle className="size-4" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="block font-semibold text-primary-foreground">
                      Primary WhatsApp &amp; Hotline
                    </span>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <a
                        href={primaryWaHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-wa-surface="home_contact_hq"
                        className="inline-flex min-h-6 items-center gap-1.5 font-medium text-gold underline decoration-gold/50 underline-offset-4 transition-colors hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-80 motion-reduce:transition-none"
                      >
                        <span>WhatsApp</span>
                        <span className="font-mono tabular-nums">
                          {primaryDisplay}
                        </span>
                      </a>
                      <a
                        href={primaryTelHref}
                        className="inline-flex min-h-6 items-center gap-1.5 text-primary-foreground/85 transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-80 motion-reduce:transition-none"
                      >
                        <span>Call</span>
                        <span className="font-mono tabular-nums">
                          {primaryDisplay}
                        </span>
                      </a>
                    </div>
                  </div>
                </div>

                {/* Secondary Telephone */}
                {secondaryTelHref && secondaryDisplay && (
                  <div className="flex items-start gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-primary-foreground/10 text-gold">
                      <Phone className="size-4" aria-hidden="true" />
                    </div>
                    <div>
                      <span className="block font-semibold text-primary-foreground">
                        Office Telephone
                      </span>
                      <a
                        href={secondaryTelHref}
                        className="inline-flex min-h-6 items-center font-mono text-xs text-primary-foreground/85 tabular-nums transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-80 motion-reduce:transition-none"
                      >
                        {secondaryDisplay}
                      </a>
                    </div>
                  </div>
                )}

                {/* Email */}
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-primary-foreground/10 text-gold">
                    <Mail className="size-4" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="block font-semibold text-primary-foreground">
                      Official Inquiries Email
                    </span>
                    <a
                      href={`mailto:${info.supportEmail}`}
                      className="inline-flex min-h-6 items-center text-xs text-primary-foreground/85 transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-80 motion-reduce:transition-none"
                    >
                      {info.supportEmail}
                    </a>
                  </div>
                </div>

                {/* Working Hours */}
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-primary-foreground/10 text-gold">
                    <Clock className="size-4" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="block font-semibold text-primary-foreground">
                      Operating Schedule
                    </span>
                    <p className="mt-0.5 text-xs text-primary-foreground/85">
                      {info.workingHours}
                    </p>
                  </div>
                </div>
              </div>

              {verifiedLicenses.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 border-t border-primary-foreground/15 pt-4">
                  {verifiedLicenses.map((lic) => (
                    <span
                      key={lic.label}
                      className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-primary-foreground/10 px-2.5 py-1 text-xs text-primary-foreground"
                    >
                      <Award className="size-3 text-gold" aria-hidden="true" />
                      <strong className="font-semibold text-gold">
                        {lic.label}:
                      </strong>
                      <span className="font-mono tabular-nums">
                        {lic.value}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Integrated Concierge Promise */}
            <div className="flex items-start gap-3 border-t border-primary-foreground/15 pt-4 text-xs leading-relaxed text-primary-foreground/90">
              <ShieldCheck
                className="mt-0.5 size-5 shrink-0 text-gold"
                aria-hidden="true"
              />
              <div>
                <span className="block font-bold text-gold">
                  Where Purpose Meets Excellence
                </span>
                Dedicated pilgrim concierge for Hajj, Umrah, flights, hotels,
                and Ziyarat tours with 24/7 on-ground assistance.
              </div>
            </div>
          </div>

          {/* Right Panel: Alabaster Direct Concierge Inquiry Form (7 cols) */}
          <div className="flex min-w-0 flex-col lg:col-span-7">
            {formSurface}
          </div>
        </div>
      </div>
    </section>
  )
}
