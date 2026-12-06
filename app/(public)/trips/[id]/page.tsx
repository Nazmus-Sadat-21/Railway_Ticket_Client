import { ArrowLeft, Clock3, MapPin, TicketCheck, TrainFront } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { buttonVariants } from "@/components/ui/button"
import { SEAT_CLASSES, seatClassName, type SeatClass } from "@/lib/data/classes"
import { getSession } from "@/lib/session"
import { formatClock, formatTaka } from "@/lib/site"
import { ServerApiError, serverApiFetch } from "@/lib/server-api"
import { formatDateLong, formatDateShort } from "@/lib/time"
import {
  formatDuration,
  isBookable,
  type BookingRules,
  type SearchTrip,
  type TripClassFare,
  type TripDetail,
  type TripDetailResponse,
  type TripSearchResponse,
} from "@/lib/trips"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Trip details" }

const ID_PATTERN = /^[a-f\d]{24}$/i

function single(value: string | string[] | undefined) {
  return typeof value === "string" && value ? value : undefined
}

export default async function TripPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ from?: string | string[]; to?: string | string[]; class?: string | string[] }>
}) {
  const { id } = await params
  if (!ID_PATTERN.test(id)) notFound()

  const query = await searchParams
  const fromCode = single(query.from)?.toUpperCase()
  const toCode = single(query.to)?.toUpperCase()
  const classParam = single(query.class)
  const requestedClass = SEAT_CLASSES.find((code) => code === classParam) as
    | SeatClass
    | undefined

  let trip: TripDetail
  let rules: BookingRules
  try {
    const data = await serverApiFetch<TripDetailResponse>(`/trips/${id}`)
    trip = data.trip
    rules = data.rules
  } catch (error) {
    if (error instanceof ServerApiError && error.status === 404) notFound()
    return (
      <PageShell>
        <ApiErrorCard
          title="This trip could not load"
          message={
            error instanceof Error ? error.message : "The booking server did not answer. Try again."
          }
        />
      </PageShell>
    )
  }

  const stops = trip.route.stops
  if (stops.length < 2) {
    return (
      <PageShell>
        <ApiErrorCard
          title="This trip has no route"
          message="The route for this trip is incomplete. An administrator needs to fix it."
        />
      </PageShell>
    )
  }

  const lastIdx = stops.length - 1
  let fromIdx = fromCode ? stops.findIndex((stop) => stop.station?.code === fromCode) : 0
  let toIdx = toCode ? stops.findIndex((stop) => stop.station?.code === toCode) : lastIdx
  if (fromIdx < 0 || toIdx < 0 || fromIdx >= toIdx) {
    fromIdx = 0
    toIdx = lastIdx
  }

  const fromStop = stops[fromIdx]
  const toStop = stops[toIdx]
  const bookable = isBookable(trip.status)
  const fullRoute = fromIdx === 0 && toIdx === lastIdx

  // Search gives segment fares and live availability; the detail endpoint quotes the whole route.
  let summary: SearchTrip | null = null
  if (bookable && fromStop.station && toStop.station) {
    const search = new URLSearchParams({
      from: fromStop.station.code,
      to: toStop.station.code,
      date: trip.date,
    })
    try {
      const data = await serverApiFetch<TripSearchResponse>(`/trips/search?${search.toString()}`)
      summary = data.trips.find((entry) => entry.id === trip.id) ?? null
    } catch {
      summary = null
    }
  }

  const distanceKm = summary?.distanceKm ?? Math.max(0, toStop.distanceKm - fromStop.distanceKm)
  const durationMin =
    summary?.durationMin ??
    Math.max(0, toStop.arrivalOffsetMin - fromStop.departureOffsetMin)

  const trainClasses = SEAT_CLASSES.filter((code) =>
    trip.train.coaches.some((coach) => coach.class === code)
  )
  const classes: TripClassFare[] = trainClasses.flatMap((code) => {
    const searched = summary?.classes.find((entry) => entry.code === code)
    const quoted = trip.classes.find((entry) => entry.code === code)
    const fare = searched?.fare ?? quoted?.fare
    if (fare === undefined) return []
    return [
      {
        code,
        name: searched?.name ?? quoted?.name ?? seatClassName(code),
        fare,
        seatsLeft: searched?.seatsLeft,
      },
    ]
  })

  const session = await getSession()
  const segmentCodes = {
    from: fromStop.station?.code ?? "",
    to: toStop.station?.code ?? "",
  }
  const seatParams = new URLSearchParams({ from: segmentCodes.from, to: segmentCodes.to })
  if (requestedClass) seatParams.set("class", requestedClass)
  const seatsHref = `/trips/${trip.id}/seats?${seatParams.toString()}`
  const loginHref = `/login?next=${encodeURIComponent(seatsHref)}`
  const backParams = new URLSearchParams({
    from: segmentCodes.from,
    to: segmentCodes.to,
    date: trip.date,
  })
  if (requestedClass) backParams.set("class", requestedClass)
  const backHref = `/search?${backParams.toString()}`

  return (
    <PageShell>
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>
        <span aria-hidden className="mx-2">
          /
        </span>
        <Link href={backHref} className="hover:text-foreground">
          Search
        </Link>
        <span aria-hidden className="mx-2">
          /
        </span>
        <span aria-current="page" className="text-foreground">
          {trip.train.name}
        </span>
      </nav>

      <header className="mt-3 flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">
          Train {trip.train.number}
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="font-signage text-3xl font-bold tracking-tight sm:text-4xl">
            {trip.train.name}
          </h1>
          <StatusBadge status={trip.status} />
        </div>
        <p className="text-muted-foreground">
          {trip.route.name} · {formatDateLong(trip.date)}
        </p>
        {trip.train.nameBn ? (
          <p lang="bn" className="text-sm text-muted-foreground">
            {trip.train.nameBn}
          </p>
        ) : null}
      </header>

      {trip.status === "CANCELLED" ? (
        <p className="mt-4 rounded-xl border border-signal/30 bg-signal/5 px-4 py-3 text-sm text-signal">
          <span className="font-medium">This trip was cancelled.</span> Every confirmed booking was
          refunded in full, service charge included.
        </p>
      ) : trip.status === "DELAYED" ? (
        <p className="mt-4 rounded-xl border border-mustard/50 bg-mustard/15 px-4 py-3 text-sm">
          <span className="font-medium">
            Running about {trip.delayMinutes || 15} minutes late.
          </span>{" "}
          Times below are the timetable, not the expected arrival.
        </p>
      ) : trip.status === "DEPARTED" || trip.status === "ARRIVED" ? (
        <p className="mt-4 rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          This trip has already {trip.status === "ARRIVED" ? "arrived" : "departed"}.
        </p>
      ) : null}

      <section
        aria-label="Journey summary"
        className="mt-6 rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6"
      >
        <div className="grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
          <div>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Departs
            </p>
            <p className="font-signage text-3xl leading-none font-semibold tabular-nums">
              {formatClock(fromStop.departureOffsetMin)}
            </p>
            <p className="mt-2 font-medium">{fromStop.station?.name}</p>
            <p className="text-xs text-muted-foreground">
              {fromStop.station?.code} · {formatDateShort(trip.date)}
            </p>
          </div>

          <div className="flex flex-row items-center gap-3 text-xs text-muted-foreground sm:min-w-40 sm:flex-col">
            <span className="font-medium text-foreground">{formatDuration(durationMin)}</span>
            <span aria-hidden className="flex items-center gap-1.5 sm:w-full">
              <span className="hidden h-px flex-1 bg-border sm:block" />
              <TrainFront className="size-4 shrink-0 text-coach" />
              <span className="hidden h-px flex-1 bg-border sm:block" />
            </span>
            <span>{distanceKm} km</span>
          </div>

          <div className="sm:text-right">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Arrives
            </p>
            <p className="font-signage text-3xl leading-none font-semibold tabular-nums">
              {formatClock(toStop.arrivalOffsetMin)}
            </p>
            <p className="mt-2 font-medium">{toStop.station?.name}</p>
            <p className="text-xs text-muted-foreground">
              {toStop.station?.code} · {formatDateShort(trip.date)}
            </p>
          </div>
        </div>

        {!fullRoute ? (
          <p className="mt-4 border-t border-border/70 pt-3 text-xs text-muted-foreground">
            Fares and availability are for {fromStop.station?.name} → {toStop.station?.name} on this
            train.{" "}
            <Link
              href={`/trips/${trip.id}`}
              className="underline underline-offset-4 hover:text-foreground"
            >
              See the whole route
            </Link>
          </p>
        ) : null}
      </section>

      <section aria-labelledby="classes-title" className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="classes-title" className="font-signage text-xl font-semibold">
            Choose a class
          </h2>
          <p className="text-sm text-muted-foreground">
            {trip.train.totalSeats} seats across {trip.train.coaches.length} coach
            {trip.train.coaches.length === 1 ? "" : "es"}
          </p>
        </div>

        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((entry) => {
            const soldOut = entry.seatsLeft === 0
            const highlighted = requestedClass === entry.code
            return (
              <li
                key={entry.code}
                className={cn(
                  "flex flex-col rounded-xl bg-card p-4 ring-1",
                  highlighted ? "ring-2 ring-coach/50" : "ring-foreground/10"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{entry.name}</p>
                    <p className="text-xs text-muted-foreground">{entry.code}</p>
                  </div>
                  <p className="font-signage text-xl leading-none font-semibold tabular-nums">
                    {formatTaka(entry.fare)}
                  </p>
                </div>

                <p
                  className={cn(
                    "mt-2 text-xs",
                    soldOut ? "font-medium text-signal" : "text-muted-foreground"
                  )}
                >
                  {soldOut
                    ? "Sold out for this segment"
                    : entry.seatsLeft !== undefined
                      ? `${entry.seatsLeft} seat${entry.seatsLeft === 1 ? "" : "s"} left online`
                      : "Live availability on the seat map"}
                </p>

                {!bookable ? (
                  <span
                    aria-disabled
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "mt-3 w-full justify-center opacity-60"
                    )}
                  >
                    Not open for booking
                  </span>
                ) : soldOut ? (
                  <span
                    aria-disabled
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "mt-3 w-full justify-center opacity-60"
                    )}
                  >
                    Sold out
                  </span>
                ) : (
                  <Link
                    href={session ? seatsHref : loginHref}
                    className={cn(buttonVariants({ size: "sm" }), "mt-3 w-full justify-center")}
                    aria-label={
                      session
                        ? `Choose ${entry.name} seats on ${trip.train.name}`
                        : `Log in to book ${entry.name} on ${trip.train.name}`
                    }
                  >
                    <TicketCheck />
                    {session ? "Choose seats" : "Log in to book"}
                  </Link>
                )}
              </li>
            )
          })}
        </ul>

        {!fullRoute && !summary ? (
          <p className="mt-3 text-sm text-muted-foreground">
            This trip is no longer open for booking, so the fares above are the full-route fares,
            not the {fromStop.station?.name} → {toStop.station?.name} segment.
          </p>
        ) : null}

        <p className="mt-3 text-sm text-muted-foreground">
          Up to {rules.maxSeatsPerBooking} seats per booking. Seats are held for{" "}
          {rules.holdMinutes} minutes while you pay
          {rules.serviceCharge ? `; a ${formatTaka(rules.serviceCharge)} service charge is added` : ""}
          .
        </p>
      </section>

      <section aria-labelledby="route-title" className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="route-title" className="font-signage text-xl font-semibold">
            Route and timings
          </h2>
          <p className="text-sm text-muted-foreground">
            {stops.length} stops · {stops[lastIdx].distanceKm} km total
          </p>
        </div>

        <ol className="mt-5 rounded-xl bg-card px-5 py-6 ring-1 ring-foreground/10">
          {stops.map((stop) => {
            const isFirst = stop.idx === 0
            const isLast = stop.idx === lastIdx
            const inSegment = stop.idx >= fromIdx && stop.idx <= toIdx
            const isEdge = stop.idx === fromIdx || stop.idx === toIdx
            return (
              <li key={stop.idx} className="relative flex gap-4 pb-6 last:pb-0">
                <div className="flex w-3 flex-col items-center">
                  <span
                    aria-hidden
                    className={cn(
                      "mt-1.5 size-3 shrink-0 rounded-full ring-4",
                      isEdge
                        ? "bg-coach ring-coach/15"
                        : inSegment
                          ? "bg-coach/60 ring-transparent"
                          : "bg-border ring-transparent"
                    )}
                  />
                  {!isLast ? (
                    <span
                      aria-hidden
                      className={cn(
                        "mt-1 w-px flex-1",
                        inSegment ? "bg-coach/30" : "bg-border"
                      )}
                    />
                  ) : null}
                </div>

                <div className="flex flex-1 flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                  <div className="min-w-0">
                    <p className={cn("font-medium", !inSegment && "text-muted-foreground")}>
                      {stop.station?.name ?? "Removed station"}
                    </p>
                    <p className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-0.5">
                        <MapPin className="size-3" />
                        {stop.station?.code ?? "—"}
                      </span>
                      <span>{stop.distanceKm} km</span>
                    </p>
                  </div>

                  <div className="text-right text-sm tabular-nums">
                    {!isFirst ? (
                      <p>
                        <span className="text-xs text-muted-foreground">Arr </span>
                        {formatClock(stop.arrivalOffsetMin)}
                      </p>
                    ) : null}
                    {!isLast ? (
                      <p>
                        <span className="text-xs text-muted-foreground">Dep </span>
                        {formatClock(stop.departureOffsetMin)}
                      </p>
                    ) : null}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      </section>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backHref}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          <ArrowLeft /> Back to search
        </Link>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Clock3 className="size-4" /> Departure and arrival in Bangladesh time
        </p>
      </div>
    </PageShell>
  )
}

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col px-4 pt-28 pb-20 sm:px-6 lg:px-8">
      {children}
    </div>
  )
}
