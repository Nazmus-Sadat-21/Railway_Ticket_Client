import type { Metadata } from "next"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { UsersManager } from "@/components/dashboard/admin/users-manager"
import type { AdminUsersResponse } from "@/lib/admin"
import type { AdminStation } from "@/lib/network"
import { ROLES } from "@/lib/roles"
import { serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"

export const metadata: Metadata = { title: "Users" }

function single(value: string | string[] | undefined) {
  return typeof value === "string" && value ? value : undefined
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{
    role?: string | string[]
    q?: string | string[]
    active?: string | string[]
    page?: string | string[]
  }>
}) {
  const session = await requireRole("admin", "/dashboard/admin/users")

  const query = await searchParams
  const rawRole = single(query.role)
  const role = ROLES.find((value) => value === rawRole)
  const q = single(query.q)?.trim().slice(0, 80) || undefined
  const rawActive = single(query.active)
  const active =
    rawActive === "true" || rawActive === "false" ? rawActive : undefined
  const page = Math.max(1, Number(single(query.page)) || 1)

  const params = new URLSearchParams({ page: String(page), limit: "20" })
  if (role) params.set("role", role)
  if (q) params.set("q", q)
  if (active) params.set("active", active)

  let data: AdminUsersResponse
  let stations: AdminStation[]
  try {
    const [userData, stationData] = await Promise.all([
      serverApiFetch<AdminUsersResponse>(`/admin/users?${params.toString()}`),
      serverApiFetch<{ stations: AdminStation[] }>("/admin/stations"),
    ])
    data = userData
    stations = stationData.stations
  } catch (error) {
    return (
      <ApiErrorCard
        title="Users could not load"
        message={
          error instanceof Error ? error.message : "Try again in a minute."
        }
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">
          People
        </p>
        <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">
          Users
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Search every account, change roles, suspend access and create station
          operators. An operator needs a station before they can sell tickets.
        </p>
      </header>

      <UsersManager
        data={data}
        stations={stations}
        filters={{ role, q, active }}
        currentUserId={session.userId}
      />
    </div>
  )
}
