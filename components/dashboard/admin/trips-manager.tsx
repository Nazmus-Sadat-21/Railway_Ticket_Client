"use client"

import { Ban, CalendarPlus, ChevronLeft, ChevronRight, Pencil, Search } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { AdminField } from "@/components/dashboard/admin/admin-field"
import { DeleteButton } from "@/components/dashboard/admin/delete-button"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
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
import { Textarea } from "@/components/ui/textarea"
import { ApiError, apiFetch } from "@/lib/api"
import type { AdminRoute, AdminTrain, AdminTrip, AdminTripsResponse } from "@/lib/network"
import { TRIP_STATUSES, tripStatusLabel } from "@/lib/network"
import { addDaysIso, formatDateLong } from "@/lib/time"
import { cn } from "@/lib/utils"

type Filters = { date?: string; status?: string }

type TripPatchStatus = Exclude<(typeof TRIP_STATUSES)[number], "CANCELLED">

const MANAGEABLE_STATUSES = TRIP_STATUSES.filter(
  (status): status is TripPatchStatus => status !== "CANCELLED"
)

export function TripsManager({
  data,
  trains,
  routes,
  filters,
  today,
}: {
  data: AdminTripsResponse
  trains: AdminTrain[]
  routes: AdminRoute[]
  filters: Filters
  today: string
}) {
  const router = useRouter()
  const [date, setDate] = useState(filters.date ?? "")
  const [status, setStatus] = useState(filters.status ?? "")
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [managing, setManaging] = useState<AdminTrip | null>(null)

  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const params = new URLSearchParams()
    if (date) params.set("date", date)
    if (status) params.set("status", status)
    router.push(
      params.size ? `/dashboard/admin/trips?${params.toString()}` : "/dashboard/admin/trips"
    )
  }

  function pageHref(page: number) {
    const params = new URLSearchParams()
    if (filters.date) params.set("date", filters.date)
    if (filters.status) params.set("status", filters.status)
    if (page > 1) params.set("page", String(page))
    return params.size ? `/dashboard/admin/trips?${params.toString()}` : "/dashboard/admin/trips"
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <form onSubmit={applyFilters} className="flex flex-wrap items-end gap-2">
          <AdminField id="trip-filter-date" label="Date" className="w-40">
            <Input
              id="trip-filter-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="h-9"
            />
          </AdminField>
          <AdminField id="trip-filter-status" label="Status" className="w-40">
            <NativeSelect
              id="trip-filter-status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="w-full [&>select]:h-9"
            >
              <NativeSelectOption value="">Any status</NativeSelectOption>
              {TRIP_STATUSES.map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {tripStatusLabel[value]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </AdminField>
          <Button type="submit" variant="outline" className="h-9">
            <Search /> Filter
          </Button>
          {filters.date || filters.status ? (
            <Button
              type="button"
              variant="ghost"
              className="h-9"
              onClick={() => router.push("/dashboard/admin/trips")}
            >
              Clear
            </Button>
          ) : null}
        </form>

        <Button onClick={() => setScheduleOpen(true)}>
          <CalendarPlus /> Schedule trips
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Date</TableHead>
              <TableHead>Train</TableHead>
              <TableHead>Route</TableHead>
              <TableHead>From</TableHead>
              <TableHead className="text-right">Sold</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="pr-5 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.trips.length ? (
              data.trips.map((trip) => (
                <TableRow key={trip.id}>
                  <TableCell className="pl-5 font-medium">{formatDateLong(trip.date)}</TableCell>
                  <TableCell>
                    <p className="font-medium">{trip.train?.name ?? "Removed train"}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {trip.train?.number ?? "—"}
                    </p>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{trip.route?.name ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {trip.station ? `${trip.station.name} (${trip.station.code})` : "—"}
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
                  <TableCell className="pr-5 text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Manage trip on ${trip.date}`}
                        title="Change status or counter quota"
                        onClick={() => setManaging(trip)}
                      >
                        <Pencil />
                      </Button>
                      {trip.status !== "CANCELLED" ? (
                        <CancelTripButton trip={trip} />
                      ) : null}
                      {trip.bookings === 0 ? (
                        <DeleteButton
                          path={`/admin/trips/${trip.id}`}
                          title="Delete this trip?"
                          description={`The ${trip.date} departure and its seat inventory will be removed. This cannot be undone.`}
                        />
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="px-5 py-10 text-center text-muted-foreground">
                  No trips match these filters. Schedule one or clear the filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p>
          {data.total} trip{data.total === 1 ? "" : "s"}
          {data.pages > 1 ? ` · page ${data.page} of ${data.pages}` : ""}
        </p>
        {data.pages > 1 ? (
          <div className="flex items-center gap-1">
            {data.page > 1 ? (
              <Link
                href={pageHref(data.page - 1)}
                aria-label="Previous page"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                <ChevronLeft /> Previous
              </Link>
            ) : (
              <span
                aria-disabled
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "pointer-events-none opacity-50"
                )}
              >
                <ChevronLeft /> Previous
              </span>
            )}
            {data.page < data.pages ? (
              <Link
                href={pageHref(data.page + 1)}
                aria-label="Next page"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                Next <ChevronRight />
              </Link>
            ) : (
              <span
                aria-disabled
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "pointer-events-none opacity-50"
                )}
              >
                Next <ChevronRight />
              </span>
            )}
          </div>
        ) : null}
      </div>

      <ScheduleTripsDialog
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        trains={trains}
        routes={routes}
        today={today}
      />

      {managing ? (
        <ManageTripDialog
          key={managing.id}
          trip={managing}
          open={!!managing}
          onOpenChange={(open) => {
            if (!open) setManaging(null)
          }}
        />
      ) : null}
    </div>
  )
}

function ScheduleTripsDialog({
  open,
  onOpenChange,
  trains,
  routes,
  today,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  trains: AdminTrain[]
  routes: AdminRoute[]
  today: string
}) {
  const router = useRouter()
  const [trainId, setTrainId] = useState("")
  const [routeId, setRouteId] = useState("")
  const [startDate, setStartDate] = useState(today)
  const [endDate, setEndDate] = useState("")
  const [quota, setQuota] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  function reset() {
    setTrainId("")
    setRouteId("")
    setStartDate(today)
    setEndDate("")
    setQuota("")
    setError(null)
    setNotice(null)
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setNotice(null)

    if (!trainId || !routeId) {
      setError("Choose a train and a route.")
      return
    }
    if (endDate && endDate < startDate) {
      setError("The last date cannot be before the first date.")
      return
    }

    const dates: string[] = []
    let cursor = startDate
    while (true) {
      dates.push(cursor)
      if (!endDate || cursor >= endDate) break
      cursor = addDaysIso(cursor, 1)
      if (dates.length >= 60) {
        setError("Schedule at most 60 days at a time.")
        return
      }
    }

    setPending(true)
    try {
      const result = await apiFetch<{
        trips: AdminTrip[]
        skipped: { date: string; reason: string }[]
      }>("/admin/trips", {
        method: "POST",
        json: {
          trainId,
          routeId,
          dates,
          ...(quota !== "" ? { offlineQuota: Number(quota) } : {}),
        },
      })
      router.refresh()
      if (result.skipped.length) {
        setNotice(
          `Scheduled ${result.trips.length} trip${result.trips.length === 1 ? "" : "s"}. ` +
            `${result.skipped.length} date${result.skipped.length === 1 ? " was" : "s were"} skipped because the train already runs that route.`
        )
      } else {
        onOpenChange(false)
        reset()
      }
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "That didn't work. Try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) reset()
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Schedule trips</DialogTitle>
          <DialogDescription>
            Each date gets its own seat inventory. Scheduling the same train and route twice on a
            date is skipped.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="flex flex-col gap-4">
          <AdminField id="schedule-train" label="Train">
            <NativeSelect
              id="schedule-train"
              value={trainId}
              onChange={(event) => setTrainId(event.target.value)}
              className="w-full [&>select]:h-10"
              required
            >
              <NativeSelectOption value="">Choose train</NativeSelectOption>
              {trains.map((train) => (
                <NativeSelectOption key={train.id} value={train.id} disabled={!train.isActive}>
                  {train.number} · {train.name}
                  {train.isActive ? "" : " (inactive)"}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </AdminField>

          <AdminField id="schedule-route" label="Route">
            <NativeSelect
              id="schedule-route"
              value={routeId}
              onChange={(event) => setRouteId(event.target.value)}
              className="w-full [&>select]:h-10"
              required
            >
              <NativeSelectOption value="">Choose route</NativeSelectOption>
              {routes.map((route) => (
                <NativeSelectOption key={route.id} value={route.id} disabled={!route.isActive}>
                  {route.name}
                  {route.isActive ? "" : " (inactive)"}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </AdminField>

          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField id="schedule-start" label="First date">
              <Input
                id="schedule-start"
                type="date"
                min={today}
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                className="h-10"
                required
              />
            </AdminField>
            <AdminField id="schedule-end" label="Last date" hint="Leave empty for one day only.">
              <Input
                id="schedule-end"
                type="date"
                min={startDate || today}
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                className="h-10"
              />
            </AdminField>
          </div>

          <AdminField
            id="schedule-quota"
            label="Counter quota (%)"
            hint="Seats kept for station counter sales. Leave empty for the network default."
          >
            <Input
              id="schedule-quota"
              type="number"
              min={0}
              max={50}
              value={quota}
              onChange={(event) => setQuota(event.target.value)}
              placeholder="Default"
              className="h-10"
            />
          </AdminField>

          {error ? (
            <p className="rounded-lg border border-signal/30 bg-signal/8 px-3 py-2 text-sm text-signal">
              {error}
            </p>
          ) : null}
          {notice ? (
            <p className="rounded-lg border border-coach/25 bg-coach/5 px-3 py-2 text-sm text-coach">
              {notice}
            </p>
          ) : null}

          <DialogFooter>
            <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Scheduling…" : "Schedule trips"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ManageTripDialog({
  trip,
  open,
  onOpenChange,
}: {
  trip: AdminTrip
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const [status, setStatus] = useState<TripPatchStatus>(
    trip.status === "CANCELLED" ? "SCHEDULED" : trip.status
  )
  const [delay, setDelay] = useState(String(trip.delayMinutes || 0))
  const [quota, setQuota] = useState(String(trip.offlineQuota))
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const cancelled = trip.status === "CANCELLED"

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      await apiFetch(`/admin/trips/${trip.id}`, {
        method: "PATCH",
        json: {
          status,
          delayMinutes: status === "DELAYED" ? Number(delay) || 15 : 0,
          ...(Number(quota) !== trip.offlineQuota ? { offlineQuota: Number(quota) } : {}),
        },
      })
      onOpenChange(false)
      router.refresh()
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "That didn't work. Try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Trip on {formatDateLong(trip.date)}</DialogTitle>
          <DialogDescription>
            {trip.train?.name ?? "Train"} · {trip.route?.name ?? "Route"} ·{" "}
            {trip.seatsSold} seat{trip.seatsSold === 1 ? "" : "s"} sold
          </DialogDescription>
        </DialogHeader>

        {cancelled ? (
          <p className="rounded-lg border border-signal/25 bg-signal/5 px-3 py-2 text-sm text-signal">
            This trip was cancelled and its confirmed bookings were refunded. It cannot be reopened.
          </p>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <AdminField
                id="manage-status"
                label="Status"
                hint="Marking a trip delayed emails confirmed passengers."
              >
                <NativeSelect
                  id="manage-status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value as TripPatchStatus)}
                  className="w-full [&>select]:h-10"
                >
                  {MANAGEABLE_STATUSES.map((value) => (
                    <NativeSelectOption key={value} value={value}>
                      {tripStatusLabel[value]}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </AdminField>
              <AdminField
                id="manage-delay"
                label="Delay (minutes)"
                hint="Used when the status is Delayed."
              >
                <Input
                  id="manage-delay"
                  type="number"
                  min={0}
                  max={1440}
                  value={delay}
                  onChange={(event) => setDelay(event.target.value)}
                  className="h-10"
                  disabled={status !== "DELAYED"}
                />
              </AdminField>
            </div>

            <AdminField
              id="manage-quota"
              label="Counter quota (%)"
              hint="Changing this rebuilds the seat inventory. It cannot change once seats are booked."
            >
              <Input
                id="manage-quota"
                type="number"
                min={0}
                max={50}
                value={quota}
                onChange={(event) => setQuota(event.target.value)}
                className="h-10"
                required
              />
            </AdminField>

            {error ? (
              <p className="rounded-lg border border-signal/30 bg-signal/8 px-3 py-2 text-sm text-signal">
                {error}
              </p>
            ) : null}

            <DialogFooter>
              <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
              <Button type="submit" disabled={pending}>
                {pending ? "Saving…" : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

function CancelTripButton({ trip }: { trip: AdminTrip }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function cancel() {
    setPending(true)
    setError(null)
    try {
      await apiFetch(`/admin/trips/${trip.id}/cancel`, {
        method: "POST",
        json: reason.trim() ? { reason: reason.trim() } : {},
      })
      setOpen(false)
      router.refresh()
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "That didn't work. Try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return
        setOpen(next)
        if (!next) {
          setReason("")
          setError(null)
        }
      }}
    >
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Cancel the trip on ${trip.date}`}
            title="Cancel trip and refund everyone"
            className="text-muted-foreground hover:text-signal"
          />
        }
      >
        <Ban />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel this trip?</AlertDialogTitle>
          <AlertDialogDescription>
            {trip.train?.name ?? "The train"} on {formatDateLong(trip.date)} will stop selling.
            Every confirmed booking is refunded in full, service charge included.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <Textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Reason (optional, sent in the refund note)"
          rows={3}
          maxLength={300}
        />

        {error ? (
          <p className="rounded-lg border border-signal/30 bg-signal/8 px-3 py-2 text-sm text-signal">
            {error}
          </p>
        ) : null}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep the trip</AlertDialogCancel>
          <Button variant="destructive" onClick={cancel} disabled={pending}>
            {pending ? "Cancelling…" : "Cancel and refund"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
