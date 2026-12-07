"use client"

import { CalendarClock, ClipboardList, Search, Settings2, Store } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { TripStatusDialog } from "@/components/operator/trip-status-dialog"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { counterSaleHref, operatorManifestHref, type OperatorTrip } from "@/lib/operator"
import { formatDateLong } from "@/lib/time"
import { isBookable } from "@/lib/trips"
import { cn } from "@/lib/utils"

export type OperatorTripScope = "today" | "upcoming" | "past" | "all"

const SCOPES: { value: OperatorTripScope; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "all", label: "All" },
]

export function OperatorTripsBoard({
  trips,
  scope,
  date,
}: {
  trips: OperatorTrip[]
  scope: OperatorTripScope
  date?: string
}) {
  const router = useRouter()
  const [nextScope, setNextScope] = useState<OperatorTripScope>(scope)
  const [nextDate, setNextDate] = useState(date ?? "")
  const [managing, setManaging] = useState<OperatorTrip | null>(null)

  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const params = new URLSearchParams()
    if (nextDate) params.set("date", nextDate)
    if (nextScope !== "upcoming") params.set("scope", nextScope)
    router.push(
      params.size ? `/dashboard/operator/trips?${params.toString()}` : "/dashboard/operator/trips"
    )
  }

  const filtered = !!date || scope !== "upcoming"

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={applyFilters} className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="operator-trip-scope" className="text-sm font-medium">
            Show
          </label>
          <NativeSelect
            id="operator-trip-scope"
            value={nextScope}
            onChange={(event) => setNextScope(event.target.value as OperatorTripScope)}
            className="w-40 [&>select]:h-9"
          >
            {SCOPES.map((entry) => (
              <NativeSelectOption key={entry.value} value={entry.value}>
                {entry.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="operator-trip-date" className="text-sm font-medium">
            A single date
          </label>
          <Input
            id="operator-trip-date"
            type="date"
            value={nextDate}
            onChange={(event) => setNextDate(event.target.value)}
            className="h-9 w-40"
          />
        </div>

        <Button type="submit" variant="outline" className="h-9">
          <Search /> Filter
        </Button>
        {filtered ? (
          <Button
            type="button"
            variant="ghost"
            className="h-9"
            onClick={() => {
              setNextScope("upcoming")
              setNextDate("")
              router.push("/dashboard/operator/trips")
            }}
          >
            Clear
          </Button>
        ) : null}

        <p className="ml-auto hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
          <CalendarClock className="size-3.5" />
          {date ? "Showing one date." : "Dates follow Bangladesh time."}
        </p>
      </form>

      <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Date</TableHead>
              <TableHead>Train</TableHead>
              <TableHead>Route</TableHead>
              <TableHead className="text-right">Seats sold</TableHead>
              <TableHead className="text-right">Checked in</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="pr-5 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {trips.length ? (
              trips.map((trip) => {
                const saleOpen = isBookable(trip.status) && trip.offlineQuota > 0
                return (
                  <TableRow key={trip.id}>
                    <TableCell className="pl-5 font-medium whitespace-nowrap">
                      {formatDateLong(trip.date)}
                    </TableCell>
                    <TableCell>
                      <p className="font-medium">{trip.train?.name ?? "Removed train"}</p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {trip.train?.number ?? "—"}
                      </p>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {trip.route?.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      <span className="font-semibold tabular-nums">
                        {trip.seatsSold}
                        {trip.train?.totalSeats ? (
                          <span className="font-normal text-muted-foreground">
                            /{trip.train.totalSeats}
                          </span>
                        ) : null}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {trip.bookings} booking{trip.bookings === 1 ? "" : "s"}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      <span className="font-semibold tabular-nums">{trip.checkedIn}</span>
                      <span className="block text-xs text-muted-foreground">
                        {trip.seatsSold - trip.checkedIn} to go
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={trip.status} />
                        {trip.status === "DELAYED" && trip.delayMinutes ? (
                          <span className="text-xs text-muted-foreground">
                            {trip.delayMinutes} min late
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="pr-5">
                      <div className="flex justify-end gap-1">
                        <Link
                          href={operatorManifestHref(trip.id)}
                          aria-label={`Open the manifest for ${trip.date}`}
                          title="Passenger manifest"
                          className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }))}
                        >
                          <ClipboardList />
                        </Link>
                        {saleOpen ? (
                          <Link
                            href={counterSaleHref(trip.id)}
                            aria-label={`Sell counter seats for ${trip.date}`}
                            title="Counter sale"
                            className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }))}
                          >
                            <Store />
                          </Link>
                        ) : null}
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Change the status of the trip on ${trip.date}`}
                          title="Change status"
                          onClick={() => setManaging(trip)}
                        >
                          <Settings2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="px-5 py-10 text-center text-muted-foreground">
                  No trips match this filter. A station operator only sees trips assigned to their
                  station.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <p className="text-sm text-muted-foreground">
        {trips.length} trip{trips.length === 1 ? "" : "s"} shown. Opening the manifest also lets you
        check who has boarded.
      </p>

      {managing ? (
        <TripStatusDialog
          key={managing.id}
          tripId={managing.id}
          date={managing.date}
          status={managing.status}
          delayMinutes={managing.delayMinutes}
          trainLabel={managing.train ? `${managing.train.name} (${managing.train.number})` : "Train"}
          open
          onOpenChange={(open) => {
            if (!open) setManaging(null)
          }}
        />
      ) : null}
    </div>
  )
}
