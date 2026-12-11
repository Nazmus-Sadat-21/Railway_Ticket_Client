"use client"

import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Search,
  UserPlus,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { AdminField } from "@/components/dashboard/admin/admin-field"
import { Button, buttonVariants } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ApiError, apiFetch, type ApiUser } from "@/lib/api"
import { formatAdminDate, type AdminUsersResponse } from "@/lib/admin"
import type { AdminStation } from "@/lib/network"
import { ROLES, roleLabel, type Role } from "@/lib/roles"
import { cn } from "@/lib/utils"

type Filters = { role?: Role; q?: string; active?: "true" | "false" }

const ROLE_STYLES: Record<Role, string> = {
  customer: "bg-coach/10 text-coach",
  operator: "bg-mustard/25 text-ink",
  admin: "bg-ink text-white dark:bg-foreground dark:text-background",
}

export function UsersManager({
  data,
  stations,
  filters,
  currentUserId,
}: {
  data: AdminUsersResponse
  stations: AdminStation[]
  filters: Filters
  currentUserId: string
}) {
  const router = useRouter()
  const [q, setQ] = useState(filters.q ?? "")
  const [role, setRole] = useState(filters.role ?? "")
  const [active, setActive] = useState(filters.active ?? "")
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<ApiUser | null>(null)

  const stationNames = new Map(
    stations.map((station) => [station.id, `${station.name} (${station.code})`])
  )

  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const params = new URLSearchParams()
    if (q.trim()) params.set("q", q.trim())
    if (role) params.set("role", role)
    if (active) params.set("active", active)
    router.push(
      params.size
        ? `/dashboard/admin/users?${params.toString()}`
        : "/dashboard/admin/users"
    )
  }

  function pageHref(page: number) {
    const params = new URLSearchParams()
    if (filters.q) params.set("q", filters.q)
    if (filters.role) params.set("role", filters.role)
    if (filters.active) params.set("active", filters.active)
    if (page > 1) params.set("page", String(page))
    return params.size
      ? `/dashboard/admin/users?${params.toString()}`
      : "/dashboard/admin/users"
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <form
          onSubmit={applyFilters}
          className="flex flex-wrap items-end gap-2"
        >
          <AdminField id="user-filter-q" label="Search" className="w-52">
            <Input
              id="user-filter-q"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Name, email or phone"
              className="h-9"
              maxLength={80}
            />
          </AdminField>
          <AdminField id="user-filter-role" label="Role" className="w-40">
            <NativeSelect
              id="user-filter-role"
              value={role}
              onChange={(event) => setRole(event.target.value as Role | "")}
              className="w-full [&>select]:h-9"
            >
              <NativeSelectOption value="">Any role</NativeSelectOption>
              {ROLES.map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {roleLabel[value]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </AdminField>
          <AdminField id="user-filter-active" label="Access" className="w-36">
            <NativeSelect
              id="user-filter-active"
              value={active}
              onChange={(event) =>
                setActive(event.target.value as "" | "true" | "false")
              }
              className="w-full [&>select]:h-9"
            >
              <NativeSelectOption value="">Any access</NativeSelectOption>
              <NativeSelectOption value="true">Active</NativeSelectOption>
              <NativeSelectOption value="false">Suspended</NativeSelectOption>
            </NativeSelect>
          </AdminField>
          <Button type="submit" variant="outline" className="h-9">
            <Search /> Filter
          </Button>
          {filters.q || filters.role || filters.active ? (
            <Button
              type="button"
              variant="ghost"
              className="h-9"
              onClick={() => {
                setQ("")
                setRole("")
                setActive("")
                router.push("/dashboard/admin/users")
              }}
            >
              Clear
            </Button>
          ) : null}
        </form>

        <Button onClick={() => setCreating(true)}>
          <UserPlus /> Create operator
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10">
        <Table className="min-w-[52rem]">
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Account</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Station</TableHead>
              <TableHead>Access</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="pr-5 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.users.length ? (
              data.users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="pl-5">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-9 shrink-0 ring-1 ring-foreground/10">
                        {user.image ? <AvatarImage src={user.image} alt="" /> : null}
                        <AvatarFallback className="bg-coach/10 font-signage text-sm font-bold text-coach uppercase">
                          {user.username.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 font-medium">
                          {user.username}
                          {user.id === currentUserId ? (
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                              You
                            </span>
                          ) : null}
                        </p>
                        {user.stationId ? (
                          <p className="truncate text-xs text-muted-foreground">
                            {stationNames.get(user.stationId) ??
                              "Unknown station"}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm">{user.email}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {user.phone}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        "border-transparent",
                        ROLE_STYLES[user.role]
                      )}
                    >
                      {roleLabel[user.role]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {user.stationId
                      ? (stationNames.get(user.stationId) ?? "Unknown station")
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        "border-transparent",
                        user.isActive
                          ? "bg-coach/12 text-coach"
                          : "bg-signal/10 text-signal"
                      )}
                    >
                      {user.isActive ? "Active" : "Suspended"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatAdminDate(user.createdAt)}
                  </TableCell>
                  <TableCell className="pr-5 text-right">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit ${user.username}`}
                      title={`Edit ${user.username}`}
                      onClick={() => setEditing(user)}
                    >
                      <Pencil />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="px-5 py-10 text-center text-muted-foreground"
                >
                  No accounts match these filters. Try a different search or
                  clear the filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p>
          {data.total} account{data.total === 1 ? "" : "s"} · {data.limit} per
          page
          {data.pages > 1 ? ` · page ${data.page} of ${data.pages}` : ""}
        </p>
        {data.pages > 1 ? (
          <div className="flex items-center gap-1">
            {data.page > 1 ? (
              <Link
                href={pageHref(data.page - 1)}
                aria-label="Previous page"
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" })
                )}
              >
                <ChevronLeft /> Previous
              </Link>
            ) : (
              <span
                aria-disabled
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "pointer-events-none opacity-50"
                )}
              >
                <ChevronLeft /> Previous
              </span>
            )}
            {data.page < data.pages ? (
              <Link
                href={pageHref(data.page + 1)}
                aria-label="Next page"
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" })
                )}
              >
                Next <ChevronRight />
              </Link>
            ) : (
              <span
                aria-disabled
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "pointer-events-none opacity-50"
                )}
              >
                Next <ChevronRight />
              </span>
            )}
          </div>
        ) : null}
      </div>

      <CreateOperatorDialog
        open={creating}
        onOpenChange={setCreating}
        stations={stations}
      />

      {editing ? (
        <EditUserDialog
          key={editing.id}
          user={editing}
          stations={stations}
          currentUserId={currentUserId}
          open
          onOpenChange={(open) => {
            if (!open) setEditing(null)
          }}
        />
      ) : null}
    </div>
  )
}

function EditUserDialog({
  user,
  stations,
  currentUserId,
  open,
  onOpenChange,
}: {
  user: ApiUser
  stations: AdminStation[]
  currentUserId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const isSelf = user.id === currentUserId
  const [role, setRole] = useState<Role>(user.role)
  const [stationId, setStationId] = useState(user.stationId ?? "")
  const [isActive, setIsActive] = useState(user.isActive)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setFieldErrors({})

    if (role === "operator" && !stationId) {
      setFieldErrors({
        stationId: "Choose the station this operator works at.",
      })
      return
    }

    setPending(true)
    try {
      await apiFetch(`/admin/users/${user.id}`, {
        method: "PATCH",
        json: {
          role,
          isActive,
          ...(role === "operator" ? { stationId } : {}),
        },
      })
      onOpenChange(false)
      router.refresh()
    } catch (caught) {
      if (caught instanceof ApiError && caught.errors)
        setFieldErrors(caught.errors)
      setError(
        caught instanceof ApiError
          ? caught.message
          : "That didn't work. Try again."
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{user.username}</DialogTitle>
          <DialogDescription>
            {user.email} · {user.phone}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="flex flex-col gap-4">
          <AdminField id="edit-user-role" label="Role" error={fieldErrors.role}>
            <NativeSelect
              id="edit-user-role"
              value={role}
              onChange={(event) => {
                const next = event.target.value as Role
                setRole(next)
                if (next !== "operator") setStationId("")
              }}
              className="w-full [&>select]:h-10"
              disabled={isSelf}
            >
              {ROLES.map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {roleLabel[value]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </AdminField>

          {role === "operator" ? (
            <AdminField
              id="edit-user-station"
              label="Station"
              hint="The operator only sees trips that start at this station."
              error={fieldErrors.stationId}
            >
              <NativeSelect
                id="edit-user-station"
                value={stationId}
                onChange={(event) => setStationId(event.target.value)}
                className="w-full [&>select]:h-10"
                disabled={isSelf}
              >
                <NativeSelectOption value="">Choose station</NativeSelectOption>
                {stations.map((station) => (
                  <NativeSelectOption key={station.id} value={station.id}>
                    {station.name} ({station.code})
                    {station.isActive ? "" : " (inactive)"}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </AdminField>
          ) : null}

          <label className="flex items-center gap-2.5 text-sm font-medium">
            <Checkbox
              checked={isActive}
              onCheckedChange={(checked) => setIsActive(checked)}
              disabled={isSelf}
            />
            Account is active
          </label>

          {isSelf ? (
            <p className="text-sm text-muted-foreground">
              You cannot suspend or demote your own administrator account.
            </p>
          ) : null}

          {error ? (
            <p className="rounded-lg border border-signal/30 bg-signal/8 px-3 py-2 text-sm text-signal">
              {error}
            </p>
          ) : null}

          <DialogFooter>
            <DialogClose render={<Button variant="outline" type="button" />}>
              Cancel
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

type OperatorDraft = {
  username: string
  email: string
  phone: string
  password: string
  stationId: string
}

const EMPTY_OPERATOR: OperatorDraft = {
  username: "",
  email: "",
  phone: "",
  password: "",
  stationId: "",
}

function CreateOperatorDialog({
  open,
  onOpenChange,
  stations,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  stations: AdminStation[]
}) {
  const router = useRouter()
  const [draft, setDraft] = useState<OperatorDraft>(EMPTY_OPERATOR)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  function set<K extends keyof OperatorDraft>(key: K, value: OperatorDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
    setFieldErrors((current) => {
      if (!current[key]) return current
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  function close() {
    onOpenChange(false)
    setDraft(EMPTY_OPERATOR)
    setError(null)
    setFieldErrors({})
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setFieldErrors({})

    if (!draft.stationId) {
      setFieldErrors({
        stationId: "Choose the station this operator works at.",
      })
      return
    }

    setPending(true)
    try {
      await apiFetch<{ user: ApiUser; created: boolean }>("/admin/operators", {
        method: "POST",
        json: {
          username: draft.username.trim(),
          email: draft.email.trim(),
          phone: draft.phone.trim(),
          password: draft.password,
          stationId: draft.stationId,
        },
      })
      close()
      router.refresh()
    } catch (caught) {
      if (caught instanceof ApiError && caught.errors)
        setFieldErrors(caught.errors)
      setError(
        caught instanceof ApiError
          ? caught.message
          : "That didn't work. Try again."
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) onOpenChange(true)
        else close()
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create a station operator</DialogTitle>
          <DialogDescription>
            If the email already belongs to a passenger, that account is
            promoted to operator instead of creating a duplicate.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField
              id="operator-username"
              label="Username"
              error={fieldErrors.username}
            >
              <Input
                id="operator-username"
                value={draft.username}
                onChange={(event) => set("username", event.target.value)}
                placeholder="dhaka_desk"
                className="h-10"
                minLength={3}
                maxLength={20}
                required
              />
            </AdminField>
            <AdminField
              id="operator-phone"
              label="Mobile"
              error={fieldErrors.phone}
            >
              <Input
                id="operator-phone"
                value={draft.phone}
                onChange={(event) => set("phone", event.target.value)}
                placeholder="01712345678"
                inputMode="tel"
                className="h-10"
                required
              />
            </AdminField>
          </div>

          <AdminField
            id="operator-email"
            label="Email"
            error={fieldErrors.email}
          >
            <Input
              id="operator-email"
              type="email"
              value={draft.email}
              onChange={(event) => set("email", event.target.value)}
              placeholder="desk@railjatri.example"
              className="h-10"
              required
            />
          </AdminField>

          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField
              id="operator-password"
              label="Temporary password"
              hint="At least 8 characters. Share it securely."
              error={fieldErrors.password}
            >
              <Input
                id="operator-password"
                type="password"
                value={draft.password}
                onChange={(event) => set("password", event.target.value)}
                className="h-10"
                minLength={8}
                maxLength={72}
                required
              />
            </AdminField>
            <AdminField
              id="operator-station"
              label="Station"
              error={fieldErrors.stationId}
            >
              <NativeSelect
                id="operator-station"
                value={draft.stationId}
                onChange={(event) => set("stationId", event.target.value)}
                className="w-full [&>select]:h-10"
                required
              >
                <NativeSelectOption value="">Choose station</NativeSelectOption>
                {stations.map((station) => (
                  <NativeSelectOption key={station.id} value={station.id}>
                    {station.name} ({station.code})
                    {station.isActive ? "" : " (inactive)"}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </AdminField>
          </div>

          {error ? (
            <p className="rounded-lg border border-signal/30 bg-signal/8 px-3 py-2 text-sm text-signal">
              {error}
            </p>
          ) : null}

          <DialogFooter>
            <DialogClose render={<Button variant="outline" type="button" />}>
              Cancel
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Creating…" : "Create operator"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
