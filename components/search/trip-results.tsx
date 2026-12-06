"use client"

import { ArrowRight, SlidersHorizontal, TrainFront } from "lucide-react"
import Link from "next/link"
import { useMemo, useState } from "react"

import { StatusBadge } from "@/components/dashboard/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { formatTaka } from "@/lib/site"
import { formatDuration, lowestFare, type SearchTrip } from "@/lib/trips"
import { cn } from "@/lib/utils"

type SortKey = "departure" | "arrival" | "duration" | "fare"
type TimeBand = "" | "early" | "morning" | "afternoon" | "evening"

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "departure", label: "Departure time" },
  { value: "arrival", label: "Arrival time" },
  { value: "duration", label: "Shortest journey" },
  { value: "fare", label: "Lowest fare" },
]

const TIME_OPTIONS: { value: TimeBand; label: string }[] = [
  { value: "", label: "Any time" },
  { value: "early", label: "Before 06:00" },
  { value: "morning", label: "06:00 – 12:00" },
  { value: "afternoon", label: "12:00 – 18:00" },
  { value: "evening", label: "After 18:00" },
]

function inBand(departureOffsetMin: number, band: TimeBand) {
  if (band === "early") return departureOffsetMin < 6 * 60
  if (band === "morning") return departureOffsetMin >= 6 * 60 && departureOffsetMin < 12 * 60
  if (band === "afternoon") return departureOffsetMin >= 12 * 60 && departureOffsetMin < 18 * 60
  if (band === "evening") return departureOffsetMin >= 18 * 60
  return true
}

export function TripResults({
  trips,
  selectedClass,
}: {
  trips: SearchTrip[]
  selectedClass?: string
}) {
  const [sort, setSort] = useState<SortKey>("departure")
  const [band, setBand] = useState<TimeBand>("")
  const [maxFare, setMaxFare] = useState("")

  const fareCap = Number(maxFare) > 0 ? Number(maxFare) : null
  const filtered = trips.filter(
    (trip) =>
      inBand(trip.from.departureOffsetMin, band) &&
      (fareCap === null || (lowestFare(trip) ?? Infinity) <= fareCap)
  )

  const sorted = useMemo(() => {
    const list = [...filtered]
    list.sort((a, b) => {
      if (sort === "arrival") return a.to.arrivalOffsetMin - b.to.arrivalOffsetMin
      if (sort === "duration") return a.durationMin - b.durationMin
      if (sort === "fare") return (lowestFare(a) ?? Infinity) - (lowestFare(b) ?? Infinity)
      return a.from.departureOffsetMin - b.from.departureOffsetMin
    })
    return list
  }, [filtered, sort])

  const filtersActive = band !== "" || fareCap !== null || sort !== "departure"

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <div className="mr-auto flex items-center gap-2 text-sm font-medium">
          <SlidersHorizontal className="size-4 text-coach" />
          <span aria-live="polite">
            {sorted.length} of {trips.length} train{trips.length === 1 ? "" : "s"}
          </span>
        </div>

        <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
          Sort by
          <NativeSelect
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            className="w-44 [&>select]:h-10"
            aria-label="Sort results"
          >
            {SORT_OPTIONS.map((option) => (
              <NativeSelectOption key={option.value} value={option.value}>
                {option.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
          Departure
          <NativeSelect
            value={band}
            onChange={(event) => setBand(event.target.value as TimeBand)}
            className="w-40 [&>select]:h-10"
            aria-label="Filter by departure time"
          >
            {TIME_OPTIONS.map((option) => (
              <NativeSelectOption key={option.value} value={option.value}>
                {option.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
          Fare up to (৳)
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            step={50}
            value={maxFare}
            onChange={(event) => setMaxFare(event.target.value)}
            placeholder="Any"
            className="h-10 w-28"
          />
        </label>

        {filtersActive ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-10"
            onClick={() => {
              setBand("")
              setMaxFare("")
              setSort("departure")
            }}
          >
            Clear filters
          </Button>
        ) : null}
      </div>

      {sorted.length ? (
        <ul className="flex flex-col gap-4">
          {sorted.map((trip) => (
            <li key={trip.id}>
              <TripCard trip={trip} selectedClass={selectedClass} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
          <p className="font-medium">No trains match these filters</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Widen the departure window or raise the fare limit to see the {trips.length} train
            {trips.length === 1 ? "" : "s"} on this route.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setBand("")
              setMaxFare("")
              setSort("departure")
            }}
          >
            Clear filters
          </Button>
        </div>
      )}
    </div>
  )
}

function TripCard({ trip, selectedClass }: { trip: SearchTrip; selectedClass?: string }) {
  const params = new URLSearchParams({
    from: trip.from.station.code,
    to: trip.to.station.code,
  })
  if (selectedClass) params.set("class", selectedClass)
  const href = `/trips/${trip.id}?${params.toString()}`
  const fromFare = lowestFare(trip)

  return (
    <article className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10 transition-shadow hover:shadow-[0_10px_30px_-18px_rgb(4_30_18/0.5)]">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-8">
        <div className="flex flex-1 items-center gap-3">
          <div className="min-w-0">
            <p className="font-signage text-2xl leading-none font-semibold tabular-nums">
              {trip.from.departureTime}
            </p>
            <p className="mt-1.5 truncate text-sm font-medium">{trip.from.station.name}</p>
            <p className="text-xs text-muted-foreground">{trip.from.station.code}</p>
          </div>

          <div className="flex min-w-0 flex-1 flex-col items-center gap-1 px-1 text-[0.7rem] text-muted-foreground">
            <span className="font-medium">{formatDuration(trip.durationMin)}</span>
            <span aria-hidden className="flex w-full items-center gap-1.5">
              <span className="h-px flex-1 bg-border" />
              <TrainFront className="size-3.5 shrink-0 text-coach" />
              <span className="h-px flex-1 bg-border" />
            </span>
            <span>{trip.distanceKm} km</span>
          </div>

          <div className="min-w-0 text-right">
            <p className="font-signage text-2xl leading-none font-semibold tabular-nums">
              {trip.to.arrivalTime}
            </p>
            <p className="mt-1.5 truncate text-sm font-medium">{trip.to.station.name}</p>
            <p className="text-xs text-muted-foreground">{trip.to.station.code}</p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-start gap-1 border-t border-border/70 pt-3 sm:items-end sm:border-t-0 sm:pt-0">
          {fromFare !== null ? (
            <>
              <p className="text-xs text-muted-foreground">From</p>
              <p className="font-signage text-xl leading-none font-semibold text-coach tabular-nums">
                {formatTaka(fromFare)}
              </p>
            </>
          ) : null}
          <Link
            href={href}
            className={cn(buttonVariants({ size: "sm" }), "mt-2")}
            aria-label={`View ${trip.train.name} on ${trip.date}`}
          >
            View trip <ArrowRight />
          </Link>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-border/70 bg-muted/20 px-5 py-4">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="font-medium">{trip.train.name}</p>
          <Badge variant="outline" className="border-border font-mono text-[0.7rem]">
            {trip.train.number}
          </Badge>
          {trip.status !== "SCHEDULED" ? <StatusBadge status={trip.status} /> : null}
          {trip.status === "DELAYED" && trip.delayMinutes ? (
            <span className="text-xs text-muted-foreground">{trip.delayMinutes} min late</span>
          ) : null}
          <span className="text-xs text-muted-foreground">{trip.route.name}</span>
        </div>

        <ul className="flex flex-wrap gap-2">
          {trip.classes.map((entry) => {
            const isSelected = selectedClass === entry.code
            const soldOut = entry.seatsLeft === 0
            return (
              <li
                key={entry.code}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs",
                  isSelected
                    ? "border-coach/60 bg-coach/5"
                    : "border-border/70 bg-background/60"
                )}
              >
                <span className="font-medium">{entry.name}</span>
                <span className="tabular-nums">{formatTaka(entry.fare)}</span>
                <span aria-hidden className="text-border">
                  |
                </span>
                <span
                  className={cn(
                    "tabular-nums",
                    soldOut ? "font-medium text-signal" : "text-coach"
                  )}
                >
                  {soldOut
                    ? "Sold out"
                    : entry.seatsLeft === undefined
                      ? "Check seats"
                      : `${entry.seatsLeft} left`}
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </article>
  )
}
