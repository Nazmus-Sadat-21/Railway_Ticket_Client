import { ArrowLeft, CircleCheckBig, Ticket, Users } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { StatCard } from "@/components/dashboard/stat-card"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { ManifestTable } from "@/components/operator/manifest-table"
import { buttonVariants } from "@/components/ui/button"
import type { OperatorManifest } from "@/lib/operator"
import { ServerApiError, serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"
import { formatDateLong } from "@/lib/time"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Passenger manifest" }

const ID_PATTERN = /^[a-f\d]{24}$/i

export default async function OperatorTripManifestPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  await requireRole("operator", `/dashboard/operator/trips/${encodeURIComponent(id)}`)
  if (!ID_PATTERN.test(id)) notFound()

  let data: OperatorManifest
  try {
    data = await serverApiFetch<OperatorManifest>(
      `/operator/trips/${encodeURIComponent(id)}/manifest`
    )
  } catch (error) {
    if (
      error instanceof ServerApiError &&
      (error.status === 404 || error.status === 400)
    )
      notFound()
    return (
      <ApiErrorCard
        title="The manifest could not load"
        message={error instanceof Error ? error.message : "Try again in a minute."}
      />
    )
  }

  const { trip, passengers, counts } = data

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Link
          href="/dashboard/operator/trips"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-2 self-start")}
        >
          <ArrowLeft /> All trips
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">
              {formatDateLong(trip.date)}
            </p>
            <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">
              {trip.train?.name ?? "Passenger manifest"}
              {trip.train ? (
                <span className="ml-2 align-middle text-base font-semibold text-muted-foreground">
                  {trip.train.number}
                </span>
              ) : null}
            </h1>
            <p className="text-muted-foreground">
              Everyone holding a confirmed seat on this trip. Scanning a ticket at the gate marks
              the passenger as boarded.
            </p>
          </div>

          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <StatusBadge status={trip.status} />
            {trip.status === "DELAYED" && trip.delayMinutes ? (
              <span className="text-sm text-muted-foreground">{trip.delayMinutes} min late</span>
            ) : null}
          </div>
        </div>
      </header>

      <section aria-label="Manifest totals" className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Passengers" value={counts.seats} hint="Confirmed seats" icon={Users} />
        <StatCard
          label="Checked in"
          value={counts.checkedIn}
          hint="Tickets scanned at the gate"
          icon={CircleCheckBig}
          tone="mustard"
        />
        <StatCard
          label="Still to board"
          value={counts.pending}
          hint="Not yet checked in"
          icon={Ticket}
          tone="muted"
        />
      </section>

      <ManifestTable passengers={passengers} />
    </div>
  )
}
