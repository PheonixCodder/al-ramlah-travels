"use client"

import * as React from "react"
import { useState, useTransition } from "react"
import {
  createStaffUser,
  resetStaffPassword,
  toggleUserActive,
  updateUserRole,
} from "@/app/actions/catalog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
  type DataTableColumnDef,
} from "@/components/ui/data-table"
import { toast } from "@/components/ui/toast"
import {
  Shield,
  UserPlus,
  Loader2,
  CheckCircle2,
  XCircle,
  Mail,
  UserCheck,
  Sparkles,
  Eye,
  EyeOff,
  KeyRound,
} from "lucide-react"

export interface UserAccountData {
  id: string
  name: string
  email: string
  role: "super_admin" | "staff"
  isActive: boolean
  createdAt: Date | string
}

interface UsersClientProps {
  initialUsers: UserAccountData[]
  currentUserId: string
  currentUserRole: string
}

const TEMP_PASSWORD_ALPHABET =
  "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*"
const TEMP_PASSWORD_LENGTH = 14

export function createRandomPassword(): string {
  const alphabetLen = TEMP_PASSWORD_ALPHABET.length
  const maxUnbiased = 0x1_0000_0000 - (0x1_0000_0000 % alphabetLen)
  const buf = new Uint32Array(1)
  let pass = ""
  while (pass.length < TEMP_PASSWORD_LENGTH) {
    crypto.getRandomValues(buf)
    const sample = buf[0]
    if (sample !== undefined && sample < maxUnbiased) {
      pass += TEMP_PASSWORD_ALPHABET.charAt(sample % alphabetLen)
    }
  }
  return pass
}

function AddStaffFormBody({
  onCreated,
  onCancel,
}: {
  onCreated: (user: UserAccountData | undefined, email: string) => void
  onCancel: () => void
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newName, setNewName] = useState("")
  const [newEmail, setNewEmail] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [newRole, setNewRole] = useState<"staff" | "super_admin">("staff")

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const res = await createStaffUser({
        name: newName,
        email: newEmail,
        password: newPassword,
        role: newRole,
      })
      if (!res.success) {
        setError(res.error || "Failed to create staff account.")
        return
      }
      onCreated(
        res.data ? (res.data as UserAccountData) : undefined,
        newEmail.trim().toLowerCase()
      )
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create user.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Add Staff Operator</DialogTitle>
        <DialogDescription>
          Provision an authenticated consultant account without interrupting
          your current Super Admin session.
        </DialogDescription>
      </DialogHeader>

      {error && (
        <Alert
          variant="destructive"
          className="border-status-danger-border bg-status-danger-bg text-status-danger"
        >
          <AlertDescription className="text-xs text-status-danger">
            {error}
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleCreateUser} className="space-y-3.5 py-2">
        <div className="space-y-1">
          <Label htmlFor="u-name">Full Name</Label>
          <Input
            id="u-name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Tariq Mehmood"
            required
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="u-email">Work Email</Label>
          <Input
            id="u-email"
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="tariq@alramlahtravels.com"
            required
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <Label htmlFor="u-password">
              Temporary Password (min 10 chars)
            </Label>
            <button
              type="button"
              onClick={() => {
                setNewPassword(createRandomPassword())
                setShowNewPassword(true)
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded text-[11px] font-semibold text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Sparkles className="size-3 text-gold-text" aria-hidden="true" />
              <span>Generate Strong Password</span>
            </button>
          </div>
          <div className="relative">
            <Input
              id="u-password"
              type={showNewPassword ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 10 characters"
              minLength={10}
              required
              className="pr-9 font-mono"
            />
            <button
              type="button"
              aria-label={showNewPassword ? "Hide password" : "Show password"}
              onClick={() => setShowNewPassword((v) => !v)}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {showNewPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor="u-role">Role Assignment</Label>
          <NativeSelect
            id="u-role"
            value={newRole}
            onChange={(e) =>
              setNewRole(e.target.value as "staff" | "super_admin")
            }
            className="w-full [&_select]:h-9 [&_select]:bg-background"
          >
            <NativeSelectOption value="staff">
              Staff Operator (Desk, Quotes &amp; Inquiries)
            </NativeSelectOption>
            <NativeSelectOption value="super_admin">
              Super Admin (Master Rates, Settings &amp; RBAC)
            </NativeSelectOption>
          </NativeSelect>
        </div>

        <DialogFooter className="pt-2">
          <DialogClose
            render={
              <Button variant="outline" type="button" onClick={onCancel} />
            }
          >
            Cancel
          </DialogClose>
          <Button
            type="submit"
            disabled={loading}
            className="cursor-pointer gap-2 bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {loading && (
              <Loader2
                className="size-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            )}
            <span>Create Account</span>
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}

function ResetPasswordFormBody({
  target,
  onSuccess,
}: {
  target: UserAccountData
  onSuccess: (email: string) => void
}) {
  const [resetPasswordVal, setResetPasswordVal] = useState("")
  const [showResetPassword, setShowResetPassword] = useState(false)
  const [resetLoading, setResetLoading] = useState(false)
  const [resetError, setResetError] = useState<string | null>(null)

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault()
    setResetLoading(true)
    setResetError(null)

    try {
      const res = await resetStaffPassword({
        userId: target.id,
        newPassword: resetPasswordVal,
      })
      if (!res.success) {
        setResetError(res.error || "Failed to reset password.")
        return
      }
      onSuccess(target.email)
    } catch (err: unknown) {
      setResetError(
        err instanceof Error ? err.message : "Failed to reset password."
      )
    } finally {
      setResetLoading(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Reset Staff Password</DialogTitle>
        <DialogDescription>
          Set a new temporary password for <strong>{target.email}</strong>. All
          existing active sessions for this user will be immediately terminated.
        </DialogDescription>
      </DialogHeader>

      {resetError && (
        <Alert
          variant="destructive"
          className="border-status-danger-border bg-status-danger-bg text-status-danger"
        >
          <AlertDescription className="text-xs text-status-danger">
            {resetError}
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleResetPassword} className="space-y-4 py-2">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="u-reset-password">
              New Temporary Password (min 10 chars)
            </Label>
            <button
              type="button"
              onClick={() => {
                setResetPasswordVal(createRandomPassword())
                setShowResetPassword(true)
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded text-[11px] font-semibold text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Sparkles className="size-3 text-gold-text" aria-hidden="true" />
              <span>Generate</span>
            </button>
          </div>
          <div className="relative">
            <Input
              id="u-reset-password"
              type={showResetPassword ? "text" : "password"}
              value={resetPasswordVal}
              onChange={(e) => setResetPasswordVal(e.target.value)}
              minLength={10}
              required
              placeholder="Minimum 10 characters"
              className="pr-9 font-mono"
            />
            <button
              type="button"
              aria-label={showResetPassword ? "Hide password" : "Show password"}
              onClick={() => setShowResetPassword((v) => !v)}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {showResetPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <DialogFooter>
          <DialogClose render={<Button variant="outline" type="button" />}>
            Cancel
          </DialogClose>
          <Button
            type="submit"
            disabled={resetLoading}
            className="cursor-pointer gap-2 bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {resetLoading && (
              <Loader2
                className="size-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            )}
            <span>Save &amp; Revoke Sessions</span>
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}

export function UsersClient({
  initialUsers,
  currentUserId,
  currentUserRole,
}: UsersClientProps) {
  const [users, setUsers] = useState<UserAccountData[]>(initialUsers)
  const [prevInitialUsers, setPrevInitialUsers] = useState(initialUsers)
  if (prevInitialUsers !== initialUsers) {
    setPrevInitialUsers(initialUsers)
    setUsers(initialUsers)
  }

  const [openAdd, setOpenAdd] = useState(false)
  const [addFormSession, setAddFormSession] = useState(0)
  const [bannerNotice, setBannerNotice] = useState<{
    type: "error" | "success"
    text: string
  } | null>(null)

  const [resetTarget, setResetTarget] = useState<UserAccountData | null>(null)
  const [, startTransition] = useTransition()

  function handleOpenAddChange(nextOpen: boolean) {
    if (nextOpen) {
      setAddFormSession((prev) => prev + 1)
      setBannerNotice(null)
    }
    setOpenAdd(nextOpen)
  }

  const handleToggleActive = React.useCallback(
    (userId: string, current: boolean) => {
      const next = !current
      setBannerNotice(null)
      startTransition(async () => {
        try {
          const res = await toggleUserActive(userId, next)
          if (!res.success) {
            const msg = res.error || "Could not change account status."
            setBannerNotice({ type: "error", text: msg })
            toast.add({
              title: "Status update failed",
              description: msg,
              type: "error",
            })
            return
          }
          setUsers((prev) =>
            prev.map((u) => (u.id === userId ? { ...u, isActive: next } : u))
          )
          const successMsg = next
            ? "Staff account reactivated."
            : "Staff account deactivated and active sessions revoked."
          setBannerNotice({ type: "success", text: successMsg })
          toast.add({
            title: next ? "Account activated" : "Account deactivated",
            description: successMsg,
            type: "success",
          })
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : "Action failed."
          setBannerNotice({ type: "error", text: msg })
          toast.add({
            title: "Status update failed",
            description: msg,
            type: "error",
          })
        }
      })
    },
    []
  )

  const handleRoleChange = React.useCallback(
    (userId: string, role: "staff" | "super_admin") => {
      setBannerNotice(null)
      startTransition(async () => {
        try {
          const res = await updateUserRole(userId, role)
          if (!res.success) {
            const msg = res.error || "Could not change account role."
            setBannerNotice({ type: "error", text: msg })
            toast.add({
              title: "Role change failed",
              description: msg,
              type: "error",
            })
            return
          }
          setUsers((prev) =>
            prev.map((u) => (u.id === userId ? { ...u, role } : u))
          )
          const successMsg = `Updated role to ${role.replace("_", " ")} and refreshed session permissions.`
          setBannerNotice({ type: "success", text: successMsg })
          toast.add({
            title: "Role updated",
            description: successMsg,
            type: "success",
          })
        } catch (err: unknown) {
          const msg =
            err instanceof Error ? err.message : "Role change failed."
          setBannerNotice({ type: "error", text: msg })
          toast.add({
            title: "Role change failed",
            description: msg,
            type: "error",
          })
        }
      })
    },
    []
  )

  const isSuperAdmin = currentUserRole === "super_admin"

  const columns = React.useMemo<DataTableColumnDef<UserAccountData>[]>(() => {
    const helper = createDataTableColumnHelper<UserAccountData>()
    const baseCols: DataTableColumnDef<UserAccountData>[] = [
      helper.accessor((row): unknown => `${row.name} ${row.email}`, {
        id: "user",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="User & Email" />
        ),
        sortFn: (rowA, rowB) =>
          rowA.original.name.localeCompare(rowB.original.name),
        cell: (info) => {
          const u = info.row.original
          const isSelf = u.id === currentUserId
          return (
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                {u.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate font-semibold text-foreground">
                    {u.name}
                  </span>
                  {isSelf && (
                    <Badge variant="outline" className="text-[10px]">
                      You
                    </Badge>
                  )}
                </div>
                <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                  <Mail className="size-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{u.email}</span>
                </span>
              </div>
            </div>
          )
        },
      }),
      helper.accessor((row): unknown => row.role, {
        id: "role",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Role Privilege" />
        ),
        filterFn: (row, _columnId, filterValue) => {
          if (!filterValue) return true
          return row.original.role === filterValue
        },
        cell: (info) => {
          const u = info.row.original
          const isSelf = u.id === currentUserId
          if (isSuperAdmin && !isSelf) {
            return (
              <NativeSelect
                aria-label={`Role for ${u.name}`}
                size="sm"
                value={u.role}
                onChange={(e) =>
                  handleRoleChange(
                    u.id,
                    e.target.value as "staff" | "super_admin"
                  )
                }
                className="[&_select]:bg-background [&_select]:text-xs [&_select]:font-medium"
              >
                <NativeSelectOption value="staff">
                  Staff Operator
                </NativeSelectOption>
                <NativeSelectOption value="super_admin">
                  Super Administrator
                </NativeSelectOption>
              </NativeSelect>
            )
          }
          return (
            <Badge
              className={`text-xs capitalize ${
                u.role === "super_admin"
                  ? "border-status-warning-border bg-status-warning-bg text-status-warning"
                  : "border-status-success-border bg-status-success-bg text-status-success"
              }`}
            >
              {u.role === "super_admin" ? (
                <Shield className="mr-1 size-3" aria-hidden="true" />
              ) : (
                <UserCheck className="mr-1 size-3" aria-hidden="true" />
              )}
              {u.role.replace("_", " ")}
            </Badge>
          )
        },
      }),
      helper.accessor((row): unknown => (row.isActive ? "active" : "inactive"), {
        id: "status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Account Status" />
        ),
        filterFn: (row, _columnId, filterValue) => {
          if (!filterValue) return true
          return (row.original.isActive ? "active" : "inactive") === filterValue
        },
        cell: (info) => {
          const u = info.row.original
          return u.isActive ? (
            <span className="flex items-center gap-1.5 text-xs font-medium text-status-success">
              <CheckCircle2
                className="size-4 text-status-success"
                aria-hidden="true"
              />
              Active
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <XCircle className="size-4" aria-hidden="true" />
              Deactivated
            </span>
          )
        },
      }),
      helper.accessor((row): unknown => new Date(row.createdAt).getTime(), {
        id: "createdAt",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Joined Date" />
        ),
        cell: (info) => (
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {new Date(info.row.original.createdAt).toLocaleDateString()}
          </span>
        ),
      }),
    ]

    if (isSuperAdmin) {
      baseCols.push(
        helper.display({
          id: "actions",
          header: () => <div className="text-right">Actions</div>,
          enableSorting: false,
          enableHiding: false,
          cell: (info) => {
            const u = info.row.original
            const isSelf = u.id === currentUserId
            return (
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="xs"
                  type="button"
                  onClick={() => setResetTarget(u)}
                  className="cursor-pointer gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <KeyRound className="size-3" aria-hidden="true" />
                  <span>Reset Password</span>
                </Button>
                {!isSelf && (
                  <Button
                    variant="outline"
                    size="xs"
                    type="button"
                    onClick={() => handleToggleActive(u.id, u.isActive)}
                    className={
                      u.isActive
                        ? "cursor-pointer text-status-warning hover:bg-status-warning-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        : "cursor-pointer text-status-success hover:bg-status-success-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    }
                  >
                    {u.isActive ? "Deactivate" : "Activate"}
                  </Button>
                )}
              </div>
            )
          },
        })
      )
    }

    return baseCols
  }, [currentUserId, isSuperAdmin, handleRoleChange, handleToggleActive])

  return (
    <div className="space-y-6">
      {/* Header & Add User */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Staff &amp; Administrative Roles
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage agency consultants, Desk operators, and Super Administrator
            privileges. Deactivating or demoting an account immediately revokes
            its active sessions.
          </p>
        </div>

        {isSuperAdmin && (
          <Dialog open={openAdd} onOpenChange={handleOpenAddChange}>
            <DialogTrigger
              render={
                <Button className="cursor-pointer gap-2 bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                  <UserPlus className="size-4" aria-hidden="true" />
                  <span>Add Staff Account</span>
                </Button>
              }
            />
            <DialogContent className="sm:max-w-md">
              <AddStaffFormBody
                key={`add-staff-${addFormSession}`}
                onCreated={(createdUser, email) => {
                  if (createdUser) {
                    setUsers((prev) => [createdUser, ...prev])
                  }
                  setOpenAdd(false)
                  const msg = `Provisioned staff account for ${email}.`
                  setBannerNotice({ type: "success", text: msg })
                  toast.add({
                    title: "Staff account created",
                    description: msg,
                    type: "success",
                  })
                }}
                onCancel={() => setOpenAdd(false)}
              />
            </DialogContent>
          </Dialog>
        )}
      </div>

      {bannerNotice && (
        <Alert
          variant={bannerNotice.type === "error" ? "destructive" : "default"}
          className={
            bannerNotice.type === "error"
              ? "border-status-danger-border bg-status-danger-bg text-status-danger"
              : "border-status-success-border bg-status-success-bg text-status-success"
          }
        >
          <AlertDescription className="text-xs text-current">
            {bannerNotice.text}
          </AlertDescription>
        </Alert>
      )}

      {/* Users DataTable */}
      <DataTable
        data={users}
        columns={columns}
        getRowId={(row) => row.id}
        searchPlaceholder="Search staff by name or email…"
        defaultPageSize={20}
        pageSizeOptions={[10, 20, 50]}
        facetFilters={[
          {
            columnId: "role",
            label: "Role",
            allLabel: "All Roles",
            options: [
              { value: "super_admin", label: "Super Admin" },
              { value: "staff", label: "Staff Operator" },
            ],
          },
          {
            columnId: "status",
            label: "Status",
            allLabel: "All Statuses",
            options: [
              { value: "active", label: "Active" },
              { value: "inactive", label: "Deactivated" },
            ],
          },
        ]}
        emptyTitle="No staff accounts"
        emptyDescription="Provision a staff or Super Admin operator account."
      />

      {/* Password Reset Modal */}
      <Dialog
        open={Boolean(resetTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setResetTarget(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          {resetTarget ? (
            <ResetPasswordFormBody
              key={resetTarget.id}
              target={resetTarget}
              onSuccess={(email) => {
                setResetTarget(null)
                const msg = `Temporary password set for ${email} and active sessions revoked.`
                setBannerNotice({ type: "success", text: msg })
                toast.add({
                  title: "Password reset",
                  description: msg,
                  type: "success",
                })
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
