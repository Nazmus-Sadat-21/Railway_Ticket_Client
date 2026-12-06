import type { Metadata } from "next"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { TripsManager } from "@/components/dashboard/admin/trips-manager"
import type { AdminRoute, AdminTrain, AdminTripsResponse } from "@/lib/network"
import { TRIP_STATUSES } from "@/lib/network"
import { serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"
import { dhakaTodayIso } from "@/lib/time"

export const metadata: Metadata = { title: "Trips" }

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function single(value: string | string[] | undefined) {
  return typeof value === "string" && value ? value : undefined
}

export default async function AdminTripsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[]; status?: string | string[]; page?: string | string[] }>
}) {
  await requireRole("admin", "/dashboard/admin/trips")

  const query = await searchParams
  const rawDate = single(query.date)
  const date = rawDate && DATE_PATTERN.test(rawDate) ? rawDate : undefined
  const rawStatus = single(query.status)
  const status = TRIP_STATUSES.find((value) => value === rawStatus)
  const page = Math.max(1, Number(single(query.page)) || 1)

  const params = new URLSearchParams({ page: String(page), limit: "20" })
  if (date) params.set("date", date)
  if (status) params.set("status", status)

  let data: AdminTripsResponse
  let trains: AdminTrain[]
  let routes: AdminRoute[]
  try {
    const [tripData, trainData, routeData] = await Promise.all([
      serverApiFetch<AdminTripsResponse>(`/admin/trips?${params.toString()}`),
      serverApiFetch<{ trains: AdminTrain[] }>("/admin/trains"),
      serverApiFetch<{ routes: AdminRoute[] }>("/admin/routes"),
    ])
    data = tripData
    trains = trainData.trains
    routes = routeData.routes
  } catch (error) {
    return (
      <ApiErrorCard
        title="Trips could not load"
        message={error instanceof Error ? error.message : "Try again in a minute."}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">Network</p>
        <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">Trips</h1>
        <p className="max-w-2xl text-muted-foreground">
          A trip is one train running one route on one date. Scheduling it creates the seats
          passengers book, including the counter quota.
        </p>
      </header>

      <TripsManager
        data={data}
        trains={trains}
        routes={routes}
        filters={{ date, status }}
        today={dhakaTodayIso()}
      />
    </div>
  )
}
