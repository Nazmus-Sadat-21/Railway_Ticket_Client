import type { Metadata } from "next"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { CounterSale } from "@/components/operator/counter-sale"
import type { OperatorDashboard } from "@/lib/dashboard"
import type { OperatorTripsResponse } from "@/lib/operator"
import { serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"

export const metadata: Metadata = { title: "Counter sales" }

function single(value: string | string[] | undefined) {
  return typeof value === "string" && value ? value : undefined
}

export default async function OperatorCounterSalesPage({
  searchParams,
}: {
  searchParams: Promise<{ trip?: string | string[] }>
}) {
  await requireRole("operator", "/dashboard/operator/counter-sales")

  const { trip } = await searchParams
  const initialTripId = single(trip)

  let trips: OperatorTripsResponse["trips"]
  let stationCode: string | undefined
  try {
    const [tripData, dashboard] = await Promise.all([
      serverApiFetch<OperatorTripsResponse>("/operator/trips?scope=upcoming"),
      serverApiFetch<OperatorDashboard>("/dashboard/operator"),
    ])
    trips = tripData.trips
    stationCode = dashboard.station?.code
  } catch (error) {
    return (
      <ApiErrorCard
        title="Counter sales are unavailable"
        message={error instanceof Error ? error.message : "Try again in a minute."}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">
          Station desk
        </p>
        <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">
          Counter sales
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Sell seats from the offline quota and record the cash payment. The booking is confirmed
          and the QR ticket issued straight away.
        </p>
      </header>

      <CounterSale trips={trips} initialTripId={initialTripId} stationCode={stationCode} />
    </div>
  )
}
