import { CalendarClock, CircleCheckBig, Ticket, Wallet } from "lucide-react"
import type { Metadata } from "next"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { StatCard } from "@/components/dashboard/stat-card"
import { StatusBadge } from "@/components/dashboard/status-badge"
import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
} from "@/components/ui/progress"
import type { OperatorDashboard } from "@/lib/dashboard"
import { serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"
import { formatTaka } from "@/lib/site"
import { formatDateLong } from "@/lib/time"

export const metadata: Metadata = { title: "Station desk" }

export default async function OperatorOverviewPage() {
  await requireRole("operator", "/dashboard/operator")

  let data: OperatorDashboard
  try {
    data = await serverApiFetch<OperatorDashboard>("/dashboard/operator")
  } catch (error) {
    return (
      <ApiErrorCard
        title="The station desk is unavailable"
        message={error instanceof Error ? error.message : "Try again in a minute."}
      />
    )
  }

  const { station, date, stats, tripsToday, upcomingTrips } = data

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">
          {formatDateLong(date)}
        </p>
        <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">
          {station?.name ?? "Station desk"}
          {station ? (
            <span className="ml-2 align-middle text-base font-semibold text-muted-foreground">
              {station.code}
            </span>
          ) : null}
        </h1>
        <p className="text-muted-foreground">
          {station?.city
            ? `${station.city} · today's departures, check-ins and counter sales.`
            : "Today's departures, check-ins and counter sales."}
        </p>
      </header>

      <section aria-label="Today at a glance" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Trips today"
          value={stats.tripsToday}
          hint={`${stats.tripsDeparted} departed or arrived`}
          icon={CalendarClock}
        />
        <StatCard
          label="Passengers today"
          value={stats.passengersToday}
          hint={`${stats.bookingsToday} confirmed booking(s)`}
          icon={Ticket}
          tone="mustard"
        />
        <StatCard
          label="Checked in"
          value={stats.checkedIn}
          hint={stats.noShows ? `${stats.noShows} no-show seat(s) on departed trips` : "No no-shows"}
          icon={CircleCheckBig}
          tone="muted"
        />
        <StatCard
          label="Counter and online revenue"
          value={formatTaka(stats.revenueToday)}
          hint="Confirmed bookings on today's trips"
          icon={Wallet}
          tone="signal"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <section aria-labelledby="today-trips-heading" className="flex flex-col gap-3">
          <h2 id="today-trips-heading" className="font-signage text-lg font-semibold">
            Today&apos;s trips
          </h2>

          <div className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
            <Progress value={stats.occupancyPercent}>
              <ProgressLabel>Seats sold across today&apos;s trips</ProgressLabel>
              <span className="ml-auto text-sm text-muted-foreground tabular-nums">
                {stats.passengersToday} of {stats.capacity} seats
              </span>
              <ProgressTrack className="h-2">
                <ProgressIndicator className="bg-coach" />
              </ProgressTrack>
            </Progress>
          </div>

          {tripsToday.length ? (
            <ul className="divide-y divide-border/70 overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
              {tripsToday.map((trip) => (
                <li key={trip.id} className="flex items-center gap-3 px-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {trip.train?.name ?? "Train"}{" "}
                      <span className="font-normal text-muted-foreground">
                        {trip.train?.number}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatDateLong(trip.date)}
                      {trip.status === "DELAYED" && trip.delayMinutes
                        ? ` · ${trip.delayMinutes} min late`
                        : ""}
                    </p>
                  </div>
                  <StatusBadge status={trip.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-input bg-card px-5 py-8 text-center text-sm text-muted-foreground">
              No trips depart from this station today.
            </p>
          )}
        </section>

        <section aria-labelledby="upcoming-trips-heading" className="flex flex-col gap-3">
          <h2 id="upcoming-trips-heading" className="font-signage text-lg font-semibold">
            Coming up
          </h2>

          {upcomingTrips.length ? (
            <ul className="divide-y divide-border/70 overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
              {upcomingTrips.map((trip) => (
                <li key={trip.id} className="flex items-center gap-3 px-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {trip.train?.name ?? "Train"}{" "}
                      <span className="font-normal text-muted-foreground">
                        {trip.train?.number}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatDateLong(trip.date)}
                      {trip.route?.name ? ` · ${trip.route.name}` : ""}
                    </p>
                  </div>
                  <StatusBadge status={trip.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-input bg-card px-5 py-8 text-center text-sm text-muted-foreground">
              Nothing scheduled for the next few days.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
