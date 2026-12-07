import type { Metadata } from "next"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { OperatorTripsBoard, type OperatorTripScope } from "@/components/operator/trips-board"
import type { OperatorTripsResponse } from "@/lib/operator"
import { serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"

export const metadata: Metadata = { title: "Trips" }

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const SCOPES: OperatorTripScope[] = ["today", "upcoming", "past", "all"]

function single(value: string | string[] | undefined) {
  return typeof value === "string" && value ? value : undefined
}

function isScope(value: string | undefined): value is OperatorTripScope {
  return SCOPES.some((scope) => scope === value)
}

export default async function OperatorTripsPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string | string[]; date?: string | string[] }>
}) {
  await requireRole("operator", "/dashboard/operator/trips")

  const query = await searchParams
  const rawScope = single(query.scope)
  const scope: OperatorTripScope = isScope(rawScope) ? rawScope : "upcoming"
  const rawDate = single(query.date)
  const date = rawDate && DATE_PATTERN.test(rawDate) ? rawDate : undefined

  const params = new URLSearchParams({ scope })
  if (date) params.set("date", date)

  let data: OperatorTripsResponse
  try {
    data = await serverApiFetch<OperatorTripsResponse>(`/operator/trips?${params.toString()}`)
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
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">
          Station desk
        </p>
        <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">Trips</h1>
        <p className="max-w-2xl text-muted-foreground">
          Every trip that departs from your station. Change its status, open the passenger manifest
          or start a counter sale.
        </p>
      </header>

      <OperatorTripsBoard trips={data.trips} scope={scope} date={date} />
    </div>
  )
}
