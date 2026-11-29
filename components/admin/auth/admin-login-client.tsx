"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react"

import { authClient } from "@/lib/auth-client"
import { ArabicText } from "@/components/public/arabic-text"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"

type AuthViewMode = "signin" | "forgot" | "reset" | "change_password"

const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Corporate email is required.")
    .email("Enter a valid corporate email address."),
  password: z.string().min(1, "Password is required."),
})

const forgotSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Corporate email is required.")
    .email("Enter a valid corporate email address."),
})

const resetSchema = z
  .object({
    newPassword: z
      .string()
      .min(10, "New password must be at least 10 characters long."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((vals) => vals.newPassword === vals.confirmPassword, {
    message: "Password confirmation does not match.",
    path: ["confirmPassword"],
  })

const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current or temporary password is required."),
    newPassword: z
      .string()
      .min(10, "New password must be at least 10 characters long."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((vals) => vals.newPassword === vals.confirmPassword, {
    message: "Password confirmation does not match.",
    path: ["confirmPassword"],
  })
  .refine((vals) => vals.newPassword !== vals.currentPassword, {
    message:
      "New password must be different from your temporary bootstrap password.",
    path: ["newPassword"],
  })

type SignInValues = z.infer<typeof signInSchema>
type ForgotValues = z.infer<typeof forgotSchema>
type ResetValues = z.infer<typeof resetSchema>
type ChangePasswordValues = z.infer<typeof changePasswordSchema>

function PasswordVisibilityToggle({
  visible,
  onToggle,
}: {
  visible: boolean
  onToggle: () => void
}) {
  return (
    <InputGroupAddon align="inline-end">
      <InputGroupButton
        type="button"
        size="icon-xs"
        aria-label={visible ? "Hide password" : "Show password"}
        onClick={onToggle}
      >
        {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
      </InputGroupButton>
    </InputGroupAddon>
  )
}

function SignInSubForm({
  defaultEmail,
  callbackUrl,
  hasBannerError,
  onClearNotices,
  onError,
  onRequirePasswordRotation,
  onForgotClick,
}: {
  defaultEmail: string
  callbackUrl: string
  hasBannerError: boolean
  onClearNotices: () => void
  onError: (msg: string) => void
  onRequirePasswordRotation: (email: string, tempPassword: string) => void
  onForgotClick: (email: string) => void
}) {
  const [showPassword, setShowPassword] = React.useState(false)
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: defaultEmail,
      password: "",
    },
  })

  const { isSubmitting } = form.formState

  const onSubmit = async (values: SignInValues) => {
    onClearNotices()
    try {
      const result = await authClient.signIn.email({
        email: values.email.trim(),
        password: values.password,
      })

      if (result.error) {
        onError(
          result.error.message ||
            "Authentication failed. Please verify your credentials."
        )
        return
      }

      // Inspect live session to enforce bootstrap password rotation (OD-02 / T-043)
      const sessionRes = await authClient.getSession()
      const sessionUser = sessionRes.data?.user as
        { mustChangePassword?: boolean } | undefined

      if (sessionUser?.mustChangePassword) {
        onRequirePasswordRotation(values.email.trim(), values.password)
        return
      }

      window.location.assign(callbackUrl)
    } catch (err: unknown) {
      onError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred during sign in."
      )
    }
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-4"
    >
      <FieldGroup>
        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || hasBannerError}>
              <FieldLabel htmlFor="signin-email">Corporate Email</FieldLabel>
              <InputGroup className="h-9 bg-card">
                <InputGroupAddon align="inline-start">
                  <Mail aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  {...field}
                  id="signin-email"
                  type="email"
                  required
                  autoComplete="email"
                  aria-invalid={fieldState.invalid || hasBannerError}
                  placeholder="name@alramlahtravels.com"
                  disabled={isSubmitting}
                />
              </InputGroup>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || hasBannerError}>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="signin-password">Password</FieldLabel>
                <Button
                  type="button"
                  variant="link"
                  size="xs"
                  className="h-auto px-0 text-xs font-medium"
                  onClick={() => onForgotClick(form.getValues("email"))}
                  disabled={isSubmitting}
                >
                  Forgot password?
                </Button>
              </div>
              <InputGroup className="h-9 bg-card">
                <InputGroupAddon align="inline-start">
                  <Lock aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  {...field}
                  id="signin-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  aria-invalid={fieldState.invalid || hasBannerError}
                  placeholder="••••••••••••"
                  disabled={isSubmitting}
                />
                <PasswordVisibilityToggle
                  visible={showPassword}
                  onToggle={() => setShowPassword((prev) => !prev)}
                />
              </InputGroup>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Field>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-9 w-full active:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Spinner data-icon="inline-start" />
                <span>Verifying Session…</span>
              </>
            ) : (
              <>
                <span>Sign In to Dashboard</span>
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </>
            )}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}

function ForgotPasswordSubForm({
  defaultEmail,
  onClearNotices,
  onError,
  onSuccess,
  onReturnToSignIn,
}: {
  defaultEmail: string
  onClearNotices: () => void
  onError: (msg: string) => void
  onSuccess: (msg: string) => void
  onReturnToSignIn: (email: string) => void
}) {
  const form = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: {
      email: defaultEmail,
    },
  })

  const { isSubmitting } = form.formState

  const onSubmit = async (values: ForgotValues) => {
    onClearNotices()
    try {
      const response = await fetch("/api/auth/request-password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: values.email.trim(),
          redirectTo: `${window.location.origin}/admin/login`,
        }),
      })

      if (response.status === 429) {
        onError(
          "Too many reset attempts. Please wait a minute before trying again."
        )
        return
      }

      onSuccess(
        "If an active corporate account matches this email, a secure password reset link (valid for 30 minutes) has been dispatched."
      )
    } catch {
      onError(
        "Unable to reach the authentication service. Please check your connection."
      )
    }
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-4"
    >
      <FieldGroup>
        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="reset-email">Corporate Email</FieldLabel>
              <InputGroup className="h-9 bg-card">
                <InputGroupAddon align="inline-start">
                  <Mail aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  {...field}
                  id="reset-email"
                  type="email"
                  required
                  autoComplete="email"
                  aria-invalid={fieldState.invalid}
                  placeholder="name@alramlahtravels.com"
                  disabled={isSubmitting}
                />
              </InputGroup>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Field className="gap-2">
          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-9 w-full active:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Spinner data-icon="inline-start" />
                <span>Dispatching Link…</span>
              </>
            ) : (
              <>
                <KeyRound data-icon="inline-start" aria-hidden="true" />
                <span>Send Password Reset Link</span>
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={() => onReturnToSignIn(form.getValues("email"))}
            disabled={isSubmitting}
            className="w-full text-muted-foreground"
          >
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            <span>Return to Sign In</span>
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}

function ResetPasswordSubForm({
  resetToken,
  onClearNotices,
  onError,
  onResetComplete,
}: {
  resetToken: string
  onClearNotices: () => void
  onError: (msg: string) => void
  onResetComplete: (msg: string) => void
}) {
  const [showNew, setShowNew] = React.useState(false)
  const [showConfirm, setShowConfirm] = React.useState(false)
  const form = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  })

  const { isSubmitting } = form.formState

  const onSubmit = async (values: ResetValues) => {
    onClearNotices()
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: resetToken,
          newPassword: values.newPassword,
        }),
      })

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          message?: string
        } | null
        onError(
          body?.message ||
            "Reset link expired or invalid. Please request a new reset link."
        )
        return
      }

      form.reset()
      onResetComplete(
        "Password updated and active sessions rotated. Please sign in with your new password."
      )
    } catch {
      onError("Failed to reset password. Please try again.")
    }
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-4"
    >
      <FieldGroup>
        <Controller
          name="newPassword"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="new-password">
                New Password (min. 10 characters)
              </FieldLabel>
              <InputGroup className="h-9 bg-card">
                <InputGroupAddon align="inline-start">
                  <Lock aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  {...field}
                  id="new-password"
                  type={showNew ? "text" : "password"}
                  required
                  minLength={10}
                  autoComplete="new-password"
                  aria-invalid={fieldState.invalid}
                  disabled={isSubmitting}
                />
                <PasswordVisibilityToggle
                  visible={showNew}
                  onToggle={() => setShowNew((prev) => !prev)}
                />
              </InputGroup>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="confirmPassword"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="confirm-password">
                Confirm New Password
              </FieldLabel>
              <InputGroup className="h-9 bg-card">
                <InputGroupAddon align="inline-start">
                  <ShieldCheck aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  {...field}
                  id="confirm-password"
                  type={showConfirm ? "text" : "password"}
                  required
                  minLength={10}
                  autoComplete="new-password"
                  aria-invalid={fieldState.invalid}
                  disabled={isSubmitting}
                />
                <PasswordVisibilityToggle
                  visible={showConfirm}
                  onToggle={() => setShowConfirm((prev) => !prev)}
                />
              </InputGroup>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Field>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-9 w-full active:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Spinner data-icon="inline-start" />
                <span>Updating Credentials…</span>
              </>
            ) : (
              <>
                <span>Save New Password</span>
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </>
            )}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}

function ChangePasswordSubForm({
  initialCurrentPassword,
  callbackUrl,
  onClearNotices,
  onError,
}: {
  initialCurrentPassword: string
  callbackUrl: string
  onClearNotices: () => void
  onError: (msg: string) => void
}) {
  const [showCurrent, setShowCurrent] = React.useState(false)
  const [showNew, setShowNew] = React.useState(false)
  const [showConfirm, setShowConfirm] = React.useState(false)
  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: initialCurrentPassword,
      newPassword: "",
      confirmPassword: "",
    },
  })

  const { isSubmitting } = form.formState

  const onSubmit = async (values: ChangePasswordValues) => {
    onClearNotices()
    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
          revokeOtherSessions: true,
        }),
      })

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          message?: string
        } | null
        onError(
          body?.message || "Unable to update password. Check current password."
        )
        return
      }

      window.location.assign(callbackUrl)
    } catch {
      onError("Failed to change password. Please try again.")
    }
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-4"
    >
      <FieldGroup>
        <Controller
          name="currentPassword"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="current-password">
                Current / Bootstrap Password
              </FieldLabel>
              <InputGroup className="h-9 bg-card">
                <InputGroupAddon align="inline-start">
                  <Lock aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  {...field}
                  id="current-password"
                  type={showCurrent ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  aria-invalid={fieldState.invalid}
                  disabled={isSubmitting}
                />
                <PasswordVisibilityToggle
                  visible={showCurrent}
                  onToggle={() => setShowCurrent((prev) => !prev)}
                />
              </InputGroup>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="newPassword"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="rotate-new-password">
                New Personal Password (min. 10 characters)
              </FieldLabel>
              <InputGroup className="h-9 bg-card">
                <InputGroupAddon align="inline-start">
                  <Lock aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  {...field}
                  id="rotate-new-password"
                  type={showNew ? "text" : "password"}
                  required
                  minLength={10}
                  autoComplete="new-password"
                  aria-invalid={fieldState.invalid}
                  disabled={isSubmitting}
                />
                <PasswordVisibilityToggle
                  visible={showNew}
                  onToggle={() => setShowNew((prev) => !prev)}
                />
              </InputGroup>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="confirmPassword"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="rotate-confirm-password">
                Confirm New Password
              </FieldLabel>
              <InputGroup className="h-9 bg-card">
                <InputGroupAddon align="inline-start">
                  <ShieldCheck aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  {...field}
                  id="rotate-confirm-password"
                  type={showConfirm ? "text" : "password"}
                  required
                  minLength={10}
                  autoComplete="new-password"
                  aria-invalid={fieldState.invalid}
                  disabled={isSubmitting}
                />
                <PasswordVisibilityToggle
                  visible={showConfirm}
                  onToggle={() => setShowConfirm((prev) => !prev)}
                />
              </InputGroup>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Field>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-9 w-full active:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Spinner data-icon="inline-start" />
                <span>Rotating Password…</span>
              </>
            ) : (
              <>
                <span>Update Password &amp; Continue</span>
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </>
            )}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}

function AdminLoginForm() {
  const searchParams = useSearchParams()
  const rawTarget =
    searchParams.get("callbackUrl") || searchParams.get("from") || "/admin"
  const callbackUrl =
    rawTarget.startsWith("/admin") && !rawTarget.startsWith("//")
      ? rawTarget
      : "/admin"
  const isSessionExpired = searchParams.get("session_expired") === "1"
  const resetTokenParam = searchParams.get("token")?.trim() || ""
  const tokenErrorParam = searchParams.get("error")?.trim() || ""
  const forceChangeParam = searchParams.get("change_password") === "1"

  const initialMode: AuthViewMode = resetTokenParam
    ? "reset"
    : forceChangeParam
      ? "change_password"
      : "signin"

  const [mode, setMode] = React.useState<AuthViewMode>(initialMode)
  const [sharedEmail, setSharedEmail] = React.useState("")
  const [bootstrapPassword, setBootstrapPassword] = React.useState("")
  const [errorMessage, setErrorMessage] = React.useState<string | null>(
    tokenErrorParam === "INVALID_TOKEN"
      ? "This password reset link is invalid or has expired. Please request a fresh link."
      : null
  )
  const [successMessage, setSuccessMessage] = React.useState<string | null>(
    null
  )

  const clearNotices = React.useCallback(() => {
    setErrorMessage(null)
    setSuccessMessage(null)
  }, [])

  return (
    <div className="relative flex min-h-svh w-full flex-col items-center justify-center gap-6 bg-background p-6 md:p-10">
      <div
        aria-hidden="true"
        className="bg-haramain-pattern pointer-events-none absolute inset-0 opacity-60"
      />

      <main
        id="main-content"
        className="relative z-10 flex w-full max-w-md flex-col gap-6"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <Link
            href="/"
            className="flex size-14 items-center justify-center rounded-2xl border border-gold/45 bg-sidebar p-2 shadow-sm transition-colors hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
          >
            <Image
              src="/logo-mark.png"
              alt="Al Ramlah Travels Emblem"
              width={44}
              height={44}
              className="size-full object-contain"
              preload
            />
          </Link>
          <ArabicText className="text-sm text-gold-text">
            بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيمِ
          </ArabicText>
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-3xl">
            Al Ramlah Travels
          </h1>
          <Badge
            variant="outline"
            className="border-primary/20 bg-primary/5 text-primary"
          >
            Executive Admin Portal
          </Badge>
        </div>

        <Card className="border-border bg-card shadow-lg">
          <CardHeader className="text-center">
            <CardTitle className="text-xl font-bold tracking-[-0.02em] text-foreground">
              {mode === "signin" && "Sign In to Your Account"}
              {mode === "forgot" && "Reset Corporate Password"}
              {mode === "reset" && "Choose a New Password"}
              {mode === "change_password" && "Mandatory Password Update"}
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              {mode === "signin" &&
                "Enter your corporate credentials to manage quotes, bookings, and inventory"}
              {mode === "forgot" &&
                "We will send a 30-minute recovery link to your registered corporate email"}
              {mode === "reset" &&
                "Set a strong passphrase (minimum 10 characters) for your staff account"}
              {mode === "change_password" &&
                "Replace your one-time bootstrap password before accessing the dashboard"}
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-4">
            {isSessionExpired && !errorMessage && !successMessage && (
              <Alert
                role="alert"
                className="border-status-warning-border bg-status-warning-bg text-status-warning"
              >
                <Clock aria-hidden="true" />
                <AlertTitle className="text-xs font-semibold">
                  Session Expired
                </AlertTitle>
                <AlertDescription className="text-xs">
                  Your session has ended or is invalid. Please sign in again.
                </AlertDescription>
              </Alert>
            )}

            {successMessage && (
              <Alert
                role="status"
                className="border-status-success-border bg-status-success-bg text-status-success"
              >
                <CheckCircle2 aria-hidden="true" />
                <AlertTitle className="text-xs font-semibold">
                  Security Notice
                </AlertTitle>
                <AlertDescription className="text-xs">
                  {successMessage}
                </AlertDescription>
              </Alert>
            )}

            {errorMessage && (
              <Alert
                role="alert"
                variant="destructive"
                className="border-status-danger-border bg-status-danger-bg text-status-danger"
              >
                <AlertCircle aria-hidden="true" />
                <AlertTitle className="text-xs font-semibold">
                  Authentication Error
                </AlertTitle>
                <AlertDescription className="text-xs">
                  {errorMessage}
                </AlertDescription>
              </Alert>
            )}

            {mode === "signin" && (
              <SignInSubForm
                key="signin"
                defaultEmail={sharedEmail}
                callbackUrl={callbackUrl}
                hasBannerError={Boolean(errorMessage)}
                onClearNotices={clearNotices}
                onError={setErrorMessage}
                onRequirePasswordRotation={(em, tempPw) => {
                  setSharedEmail(em)
                  setBootstrapPassword(tempPw)
                  setErrorMessage(null)
                  setSuccessMessage(
                    "Bootstrap credentials verified. Please set a permanent personal password to continue."
                  )
                  setMode("change_password")
                }}
                onForgotClick={(em) => {
                  setSharedEmail(em)
                  clearNotices()
                  setMode("forgot")
                }}
              />
            )}

            {mode === "forgot" && (
              <ForgotPasswordSubForm
                key="forgot"
                defaultEmail={sharedEmail}
                onClearNotices={clearNotices}
                onError={setErrorMessage}
                onSuccess={setSuccessMessage}
                onReturnToSignIn={(em) => {
                  setSharedEmail(em)
                  clearNotices()
                  setMode("signin")
                }}
              />
            )}

            {mode === "reset" && (
              <ResetPasswordSubForm
                key="reset"
                resetToken={resetTokenParam}
                onClearNotices={clearNotices}
                onError={setErrorMessage}
                onResetComplete={(msg) => {
                  setErrorMessage(null)
                  setSuccessMessage(msg)
                  setMode("signin")
                }}
              />
            )}

            {mode === "change_password" && (
              <ChangePasswordSubForm
                key="change_password"
                initialCurrentPassword={bootstrapPassword}
                callbackUrl={callbackUrl}
                onClearNotices={clearNotices}
                onError={setErrorMessage}
              />
            )}
          </CardContent>

          <CardFooter className="justify-center border-t border-border">
            <Button
              variant="link"
              size="sm"
              className="text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              render={<Link href="/" />}
              nativeButton={false}
            >
              <ArrowLeft data-icon="inline-start" aria-hidden="true" />
              <span>Back to Public Website</span>
            </Button>
          </CardFooter>
        </Card>

        <FieldDescription className="px-6 text-center text-xs">
          Protected by Better Auth · Authorized Al Ramlah Travels personnel
          only.
        </FieldDescription>
      </main>
    </div>
  )
}

export function AdminLoginClient() {
  return (
    <React.Suspense fallback={<div className="min-h-svh bg-background" />}>
      <AdminLoginForm />
    </React.Suspense>
  )
}
