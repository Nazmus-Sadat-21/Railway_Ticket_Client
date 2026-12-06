import type { Metadata } from "next"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { RoutesManager } from "@/components/dashboard/admin/routes-manager"
import type { AdminRoute, AdminStation } from "@/lib/network"
import { serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"

export const metadata: Metadata = { title: "Routes" }

export default async function AdminRoutesPage() {
  await requireRole("admin", "/dashboard/admin/routes")

  let routes: AdminRoute[]
  let stations: AdminStation[]
  try {
    const [routeData, stationData] = await Promise.all([
      serverApiFetch<{ routes: AdminRoute[] }>("/admin/routes"),
      serverApiFetch<{ stations: AdminStation[] }>("/admin/stations"),
    ])
    routes = routeData.routes
    stations = stationData.stations
  } catch (error) {
    return (
      <ApiErrorCard
        title="Routes could not load"
        message={error instanceof Error ? error.message : "Try again in a minute."}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">Network</p>
        <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">Routes</h1>
        <p className="max-w-2xl text-muted-foreground">
          A route is the ordered list of stations a train calls at, with the time and distance from
          the first stop. Fares are calculated between any two stops.
        </p>
      </header>

      <RoutesManager routes={routes} stations={stations} />
    </div>
  )
}
