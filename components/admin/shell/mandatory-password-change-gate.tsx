"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
} from "lucide-react"

import { authClient } from "@/lib/auth-client"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
import { toast } from "@/components/ui/toast"

export interface MandatoryPasswordChangeGateProps {
  userEmail?: string | null
  loginHref?: string
}

const passwordRotationSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current or temporary password is required."),
    newPassword: z
      .string()
      .min(10, "New password must be at least 10 characters long."),
    confirmPassword: z
      .string()
      .min(1, "Please confirm your new password."),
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

type PasswordRotationValues = z.infer<typeof passwordRotationSchema>

/**
 * Non-dismissible password rotation gate rendered by `AdminDashboardLayout`
 * whenever `session.user.mustChangePassword === true` (`T-043` / `T-092`).
 * Blocks dashboard `{children}` server-side and posts directly to `/api/auth/change-password`
 * (aligned with `app/admin/(auth)/login/page.tsx?change_password=1` without `proxy.ts` redirect loops).
 */
export function MandatoryPasswordChangeGate({
  userEmail,
  loginHref = "/admin/login?change_password=1",
}: MandatoryPasswordChangeGateProps) {
  const router = useRouter()
  const [serverError, setServerError] = React.useState<string | null>(null)
  const [showCurrent, setShowCurrent] = React.useState(false)
  const [showNew, setShowNew] = React.useState(false)
  const [showConfirm, setShowConfirm] = React.useState(false)

  const form = useForm<PasswordRotationValues>({
    resolver: zodResolver(passwordRotationSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  })

  const { isSubmitting } = form.formState

  const onSubmit = async (values: PasswordRotationValues) => {
    setServerError(null)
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
        const body = (await response.json().catch(() => null)) as
          | { message?: string }
          | null
        setServerError(
          body?.message || "Unable to update password. Check current password."
        )
        return
      }

      form.reset()
      toast.add({
        title: "Password updated",
        description: "Your permanent personal password is now active.",
        type: "success",
      })
      router.refresh()
    } catch {
      setServerError("Failed to rotate password. Please try again.")
    }
  }

  const handleSignOutToLogin = async () => {
    try {
      await authClient.signOut()
    } catch {
      // Ignore sign-out transport errors and navigate to login screen
    }
    router.push(loginHref)
  }

  return (
    <div
      role="region"
      aria-labelledby="mandatory-password-rotation-heading"
      className="mx-auto flex min-h-[70vh] w-full max-w-md items-center justify-center py-8"
    >
      <Card className="w-full border-gold/40 bg-card shadow-lg">
        <CardHeader className="flex flex-col items-center gap-2 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl border border-gold-border/60 bg-primary/5 text-primary">
            <KeyRound className="size-6" aria-hidden="true" />
          </div>
          <CardTitle
            id="mandatory-password-rotation-heading"
            className="font-display text-xl font-bold text-foreground"
          >
            Mandatory Password Update
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground">
            {userEmail ? (
              <>
                Account{" "}
                <span className="font-mono font-medium text-foreground">
                  {userEmail}
                </span>{" "}
                is using a temporary credential. Set a permanent personal
                password (minimum 10 characters) to unlock operational hubs.
              </>
            ) : (
              "Replace your temporary bootstrap password (minimum 10 characters) before accessing operational hubs."
            )}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {serverError && (
            <Alert
              role="alert"
              variant="destructive"
              className="border-status-danger-border bg-status-danger-bg text-status-danger"
            >
              <AlertCircle aria-hidden="true" />
              <AlertTitle className="text-xs font-semibold">
                Password Update Required
              </AlertTitle>
              <AlertDescription id="password-gate-error" className="text-xs">
                {serverError}
              </AlertDescription>
            </Alert>
          )}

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
                    <FieldLabel htmlFor="gate-current-password">
                      Current / Temporary Password
                    </FieldLabel>
                    <InputGroup className="h-9 bg-card">
                      <InputGroupAddon align="inline-start">
                        <Lock aria-hidden="true" />
                      </InputGroupAddon>
                      <InputGroupInput
                        {...field}
                        id="gate-current-password"
                        type={showCurrent ? "text" : "password"}
                        required
                        autoComplete="current-password"
                        aria-invalid={fieldState.invalid}
                        aria-describedby={
                          serverError ? "password-gate-error" : undefined
                        }
                        disabled={isSubmitting}
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          type="button"
                          size="icon-xs"
                          aria-label={
                            showCurrent
                              ? "Hide current password"
                              : "Show current password"
                          }
                          onClick={() => setShowCurrent((prev) => !prev)}
                        >
                          {showCurrent ? (
                            <EyeOff aria-hidden="true" />
                          ) : (
                            <Eye aria-hidden="true" />
                          )}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="newPassword"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="gate-new-password">
                      New Personal Password (min. 10 characters)
                    </FieldLabel>
                    <InputGroup className="h-9 bg-card">
                      <InputGroupAddon align="inline-start">
                        <Lock aria-hidden="true" />
                      </InputGroupAddon>
                      <InputGroupInput
                        {...field}
                        id="gate-new-password"
                        type={showNew ? "text" : "password"}
                        required
                        minLength={10}
                        autoComplete="new-password"
                        aria-invalid={fieldState.invalid}
                        aria-describedby={
                          serverError ? "password-gate-error" : undefined
                        }
                        disabled={isSubmitting}
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          type="button"
                          size="icon-xs"
                          aria-label={
                            showNew
                              ? "Hide new password"
                              : "Show new password"
                          }
                          onClick={() => setShowNew((prev) => !prev)}
                        >
                          {showNew ? (
                            <EyeOff aria-hidden="true" />
                          ) : (
                            <Eye aria-hidden="true" />
                          )}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="confirmPassword"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="gate-confirm-password">
                      Confirm New Password
                    </FieldLabel>
                    <InputGroup className="h-9 bg-card">
                      <InputGroupAddon align="inline-start">
                        <ShieldCheck aria-hidden="true" />
                      </InputGroupAddon>
                      <InputGroupInput
                        {...field}
                        id="gate-confirm-password"
                        type={showConfirm ? "text" : "password"}
                        required
                        minLength={10}
                        autoComplete="new-password"
                        aria-invalid={fieldState.invalid}
                        aria-describedby={
                          serverError ? "password-gate-error" : undefined
                        }
                        disabled={isSubmitting}
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          type="button"
                          size="icon-xs"
                          aria-label={
                            showConfirm
                              ? "Hide confirm password"
                              : "Show confirm password"
                          }
                          onClick={() => setShowConfirm((prev) => !prev)}
                        >
                          {showConfirm ? (
                            <EyeOff aria-hidden="true" />
                          ) : (
                            <Eye aria-hidden="true" />
                          )}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Field>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-9 w-full"
                >
                  {isSubmitting ? (
                    <>
                      <Spinner data-icon="inline-start" />
                      <span>Updating Password…</span>
                    </>
                  ) : (
                    <>
                      <span>Update Password &amp; Unlock Portal</span>
                      <ArrowRight data-icon="inline-end" aria-hidden="true" />
                    </>
                  )}
                </Button>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border">
          <Button
            variant="link"
            size="sm"
            className="px-0 text-xs text-muted-foreground"
            render={<Link href={loginHref} />}
            nativeButton={false}
          >
            Open Login Rotation Form
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleSignOutToLogin}
            className="text-xs text-status-danger hover:bg-status-danger-bg hover:text-status-danger"
          >
            <LogOut data-icon="inline-start" aria-hidden="true" />
            <span>Sign Out</span>
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
