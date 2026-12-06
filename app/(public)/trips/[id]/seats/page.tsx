import { ArrowLeft } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"

import { SeatBooking } from "@/components/booking/seat-booking"
import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { buttonVariants } from "@/components/ui/button"
import type { SeatMapResponse } from "@/lib/booking"
import type { MeResponse } from "@/lib/dashboard"
import { SEAT_CLASSES, type SeatClass } from "@/lib/data/classes"
import { roleHome } from "@/lib/roles"
import { getSession } from "@/lib/session"
import { ServerApiError, serverApiFetch } from "@/lib/server-api"
import { formatClock } from "@/lib/site"
import { formatDateLong } from "@/lib/time"
import type { TripDetailResponse, TripSearchResponse } from "@/lib/trips"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Choose seats" }

const ID_PATTERN = /^[a-f\d]{24}$/i

function single(value: string | string[] | undefined) {
  return typeof value === "string" && value ? value : undefined
}

export default async function SeatsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{
    from?: string | string[]
    to?: string | string[]
    class?: string | string[]
  }>
}) {
  const { id } = await params
  if (!ID_PATTERN.test(id)) notFound()

  const query = await searchParams
  const fromCode = single(query.from)?.toUpperCase()
  const toCode = single(query.to)?.toUpperCase()
  const classParam = single(query.class)
  const requestedClass = SEAT_CLASSES.find((code) => code === classParam)

  // The seat map is per segment, so both ends are needed. The trip page picks them.
  if (!fromCode || !toCode) redirect(`/trips/${id}`)

  const selfParams = new URLSearchParams({ from: fromCode, to: toCode })
  if (requestedClass) selfParams.set("class", requestedClass)
  const selfHref = `/trips/${id}/seats?${selfParams.toString()}`
  const tripHref = `/trips/${id}?${selfParams.toString()}`

  const session = await getSession()
  if (!session) redirect(`/login?next=${encodeURIComponent(selfHref)}`)

  if (session.role !== "customer") {
    return (
      <PageShell backHref={tripHref}>
        <ApiErrorCard
          title="Online booking is for passenger accounts"
          message={
            session.role === "operator"
              ? "Station staff sell tickets from the counter sales screen in the operator dashboard."
              : "Administrators can't hold seats. Log in with a passenger account to book."
          }
        />
        <Link
          href={roleHome[session.role]}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "mt-4 self-start"
          )}
        >
          Go to my dashboard
        </Link>
      </PageShell>
    )
  }

  const segment = new URLSearchParams({ from: fromCode, to: toCode })
  let seatData: SeatMapResponse
  let detail: TripDetailResponse
  let phone = ""
  try {
    const [seats, trip, me] = await Promise.all([
      serverApiFetch<SeatMapResponse>(
        `/trips/${id}/seats?${segment.toString()}`
      ),
      serverApiFetch<TripDetailResponse>(`/trips/${id}`),
      serverApiFetch<MeResponse>("/me").catch(() => null),
    ])
    seatData = seats
    detail = trip
    phone = me?.user.phone ?? ""
  } catch (error) {
    if (error instanceof ServerApiError && error.status === 404) notFound()
    return (
      <PageShell backHref={tripHref}>
        <ApiErrorCard
          title="Seats for this trip could not load"
          message={
            error instanceof Error
              ? error.message
              : "The booking server did not answer. Try again."
          }
        />
      </PageShell>
    )
  }

  const { trip, rules } = detail
  const stops = trip.route.stops
  const fromStop = stops.find((stop) => stop.idx === seatData.seatMap.from.idx)
  const toStop = stops.find((stop) => stop.idx === seatData.seatMap.to.idx)

  // Search quotes the fare for this segment; the trip endpoint only quotes the whole route.
  const fares: Partial<Record<SeatClass, number>> = {}
  for (const entry of trip.classes) fares[entry.code] = entry.fare
  try {
    const search = await serverApiFetch<TripSearchResponse>(
      `/trips/search?${new URLSearchParams({ from: fromCode, to: toCode, date: trip.date }).toString()}`
    )
    const match = search.trips.find((entry) => entry.id === trip.id)
    for (const entry of match?.classes ?? []) fares[entry.code] = entry.fare
  } catch {
    // Keep the full-route fares. The hold step returns the exact amount.
  }

  return (
    <PageShell backHref={tripHref}>
      <header className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">
          Train {seatData.train.number} · {formatDateLong(trip.date)}
        </p>
        <h1 className="font-signage text-3xl font-bold tracking-tight sm:text-4xl">
          Choose your seats
        </h1>
        <p className="text-muted-foreground">
          {seatData.train.name}:{" "}
          <span className="font-medium text-foreground">
            {fromStop?.station?.name ?? fromCode}
          </span>{" "}
          {formatClock(seatData.seatMap.from.departureOffsetMin)} →{" "}
          <span className="font-medium text-foreground">
            {toStop?.station?.name ?? toCode}
          </span>{" "}
          {formatClock(seatData.seatMap.to.arrivalOffsetMin)}
        </p>
      </header>

      <SeatBooking
        tripId={trip.id}
        from={fromCode}
        to={toCode}
        coaches={seatData.seatMap.coaches}
        fares={fares}
        initialClass={requestedClass}
        defaultPhone={phone}
        rules={{
          maxSeatsPerBooking: seatData.rules.maxSeatsPerBooking,
          holdMinutes: seatData.rules.holdMinutes,
          serviceCharge: rules.serviceCharge ?? 0,
        }}
      />
    </PageShell>
  )
}

function PageShell({
  children,
  backHref,
}: {
  children: React.ReactNode
  backHref: string
}) {
  return (
    <div className="mx-auto flex max-w-6xl flex-col px-4 pt-28 pb-20 sm:px-6 lg:px-8">
      <Link
        href={backHref}
        className="mb-4 inline-flex items-center gap-1.5 self-start text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Trip details
      </Link>
      {children}
    </div>
  )
}
