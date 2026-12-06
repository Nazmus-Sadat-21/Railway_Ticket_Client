import type { Metadata } from "next"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { StationsManager } from "@/components/dashboard/admin/stations-manager"
import type { AdminStation } from "@/lib/network"
import { serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"

export const metadata: Metadata = { title: "Stations" }

export default async function AdminStationsPage() {
  await requireRole("admin", "/dashboard/admin/stations")

  let stations: AdminStation[]
  try {
    const data = await serverApiFetch<{ stations: AdminStation[] }>("/admin/stations")
    stations = data.stations
  } catch (error) {
    return (
      <ApiErrorCard
        title="Stations could not load"
        message={error instanceof Error ? error.message : "Try again in a minute."}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">Network</p>
        <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">Stations</h1>
        <p className="max-w-2xl text-muted-foreground">
          Every stop a train can call at. Deactivate a station to hide it from booking without
          losing its history.
        </p>
      </header>

      <StationsManager stations={stations} />
    </div>
  )
}
