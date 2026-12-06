import { ArrowRight, SearchX, TrainFront } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { SearchForm, type SearchFormValues } from "@/components/search/search-form"
import { TripResults } from "@/components/search/trip-results"
import { buttonVariants } from "@/components/ui/button"
import { SEAT_CLASSES, seatClassName, type SeatClass } from "@/lib/data/classes"
import { formatTaka, site } from "@/lib/site"
import { ServerApiError, serverApiFetch } from "@/lib/server-api"
import { addDaysIso, dhakaTodayIso, formatDateLong, formatDateShort } from "@/lib/time"
import type { PublicStation, TripSearchResponse } from "@/lib/trips"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Search trains" }

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function single(value: string | string[] | undefined) {
  return typeof value === "string" && value ? value : undefined
}

function isIsoDate(value: string) {
  return DATE_PATTERN.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string | string[]
    to?: string | string[]
    date?: string | string[]
    class?: string | string[]
  }>
}) {
  const query = await searchParams
  const fromCode = single(query.from)?.toUpperCase()
  const toCode = single(query.to)?.toUpperCase()
  const dateParam = single(query.date)
  const date = dateParam && isIsoDate(dateParam) ? dateParam : undefined
  const classParam = single(query.class)
  const selectedClass = SEAT_CLASSES.find((code) => code === classParam) as
    | SeatClass
    | undefined

  const today = dhakaTodayIso()
  const defaultLastDay = addDaysIso(today, site.rules.advanceBookingDays - 1)

  let stations: PublicStation[]
  try {
    const data = await serverApiFetch<{ stations: PublicStation[] }>("/stations")
    stations = data.stations
  } catch (error) {
    return (
      <Shell>
        <ApiErrorCard
          title="Station list could not load"
          message={
            error instanceof Error ? error.message : "The booking server did not answer. Try again."
          }
        />
      </Shell>
    )
  }

  const fromStation = stations.find((station) => station.code === fromCode) ?? null
  const toStation = stations.find((station) => station.code === toCode) ?? null
  const hasQuery = !!fromCode && !!toCode && !!date

  const initial: SearchFormValues = {
    from: fromStation ?? stations.find((station) => station.code === "DHK") ?? null,
    to: toStation,
    date: date ?? (today <= defaultLastDay ? today : defaultLastDay),
    seatClass: selectedClass ?? "",
  }

  let searchData: TripSearchResponse | null = null
  let searchError: { message: string; status: number } | null = null

  if (hasQuery) {
    const params = new URLSearchParams({ from: fromCode, to: toCode, date })
    if (selectedClass) params.set("class", selectedClass)
    try {
      searchData = await serverApiFetch<TripSearchResponse>(`/trips/search?${params.toString()}`)
    } catch (error) {
      if (error instanceof ServerApiError) {
        searchError = { message: error.message, status: error.status }
      } else {
        searchError = {
          message: error instanceof Error ? error.message : "The search could not run.",
          status: 0,
        }
      }
    }
  }

  if (searchError && searchError.status === 0) {
    return (
      <Shell>
        <ApiErrorCard title="Search could not run" message={searchError.message} />
      </Shell>
    )
  }

  const window = searchData?.query.window ?? { from: today, to: defaultLastDay }
  const rules = searchData?.rules ?? site.rules
  const formKey = `${fromCode ?? ""}-${toCode ?? ""}-${date ?? ""}-${selectedClass ?? ""}`

  return (
    <Shell>
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>
        <span aria-hidden className="mx-2">
          /
        </span>
        <span aria-current="page" className="text-foreground">
          Search
        </span>
      </nav>

      <header className="mt-3 flex flex-col gap-2">
        <h1 className="font-signage flex flex-wrap items-center gap-x-3 text-3xl font-bold tracking-tight sm:text-4xl">
          {hasQuery ? (
            <>
              <span className="truncate">{fromStation?.name ?? fromCode}</span>
              <ArrowRight aria-hidden className="size-6 shrink-0 text-coach" />
              <span className="truncate">{toStation?.name ?? toCode}</span>
            </>
          ) : (
            "Find your train"
          )}
        </h1>
        <p className="text-muted-foreground">
          {hasQuery && date
            ? `${formatDateLong(date)}${selectedClass ? ` · ${seatClassName(selectedClass)}` : ""}`
            : "Pick a boarding station, a destination and a date to see every train that connects them."}
        </p>
        {!hasQuery ? (
          <p className="text-sm text-muted-foreground">
            Tickets open between {formatDateShort(window.from)} and {formatDateShort(window.to)}.
          </p>
        ) : null}
      </header>

      <SearchForm
        key={formKey}
        stations={stations}
        initial={initial}
        today={window.from}
        lastDay={window.to}
        className="mt-6"
      />

      {searchError ? (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-signal/30 bg-signal/5 px-4 py-3 text-sm text-signal"
        >
          <p className="font-medium">That search could not run</p>
          <p className="mt-0.5">{searchError.message}</p>
        </div>
      ) : null}

      {searchData ? (
        <section aria-label="Search results" className="mt-8 flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-signage text-xl font-semibold">
              {searchData.trips.length
                ? `${searchData.trips.length} train${searchData.trips.length === 1 ? "" : "s"} on ${formatDateShort(searchData.query.date)}`
                : "No trains found"}
            </h2>
            <p className="text-sm text-muted-foreground">
              Fares per seat · up to {rules.maxSeatsPerBooking} seats per booking
            </p>
          </div>

          {searchData.trips.length ? (
            <TripResults trips={searchData.trips} selectedClass={selectedClass} />
          ) : (
            <NoTrains
              date={searchData.query.date}
              fromCode={searchData.query.from.code}
              toCode={searchData.query.to.code}
              seatClass={selectedClass}
              window={window}
            />
          )}

          <p className="text-sm text-muted-foreground">
            {searchData.trips.length
              ? `Seats are held for ${rules.holdMinutes} minutes while you pay. `
              : null}
            Fares are per seat and calculated for your segment of the journey; the exact fare for
            your class is shown on each trip.
          </p>
        </section>
      ) : null}
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col px-4 pt-28 pb-20 sm:px-6 lg:px-8">
      {children}
    </div>
  )
}

function NoTrains({
  date,
  fromCode,
  toCode,
  seatClass,
  window,
}: {
  date: string
  fromCode: string
  toCode: string
  seatClass?: SeatClass
  window: { from: string; to: string }
}) {
  function dayHref(day: string) {
    const params = new URLSearchParams({ from: fromCode, to: toCode, date: day })
    if (seatClass) params.set("class", seatClass)
    return `/search?${params.toString()}`
  }

  const previous = addDaysIso(date, -1)
  const next = addDaysIso(date, 1)
  const hasPrevious = previous >= window.from
  const hasNext = next <= window.to

  return (
    <div className="rounded-xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
      <span className="mx-auto grid size-11 place-items-center rounded-full bg-muted text-muted-foreground">
        <SearchX className="size-5" />
      </span>
      <p className="mt-4 font-medium">No direct trains on {formatDateLong(date)}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
        Nothing runs between these stations on that day, or every seat class you asked for is sold
        out. Try a nearby date or a different class.
      </p>

      {hasPrevious || hasNext ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {hasPrevious ? (
            <Link
              href={dayHref(previous)}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              {formatDateShort(previous)}
            </Link>
          ) : null}
          {hasNext ? (
            <Link href={dayHref(next)} className={cn(buttonVariants({ size: "sm" }))}>
              <TrainFront /> {formatDateShort(next)}
            </Link>
          ) : null}
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          Tickets open between {formatDateShort(window.from)} and {formatDateShort(window.to)}.
        </p>
      )}
    </div>
  )
}
