"use client"

import { ChevronLeft, ChevronRight, Eye, Search } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { AdminField } from "@/components/dashboard/admin/admin-field"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import {
  BOOKING_STATUSES,
  bookingStatusLabel,
  formatAdminDateTime,
  type AdminBooking,
  type AdminBookingsResponse,
  type AdminRefundResponse,
  type BookingStatus,
} from "@/lib/admin"
import { seatClassName } from "@/lib/data/classes"
import { formatTaka } from "@/lib/site"
import { formatDateLong } from "@/lib/time"
import { cn } from "@/lib/utils"

type Filters = { status?: BookingStatus; q?: string; date?: string }

export function BookingsManager({
  data,
  filters,
}: {
  data: AdminBookingsResponse
  filters: Filters
}) {
  const router = useRouter()
  const [q, setQ] = useState(filters.q ?? "")
  const [status, setStatus] = useState(filters.status ?? "")
  const [date, setDate] = useState(filters.date ?? "")
  const [opening, setOpening] = useState<AdminBooking | null>(null)

  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const params = new URLSearchParams()
    if (q.trim()) params.set("q", q.trim())
    if (status) params.set("status", status)
    if (date) params.set("date", date)
    router.push(
      params.size
        ? `/dashboard/admin/bookings?${params.toString()}`
        : "/dashboard/admin/bookings"
    )
  }

  function pageHref(page: number) {
    const params = new URLSearchParams()
    if (filters.q) params.set("q", filters.q)
    if (filters.status) params.set("status", filters.status)
    if (filters.date) params.set("date", filters.date)
    if (page > 1) params.set("page", String(page))
    return params.size
      ? `/dashboard/admin/bookings?${params.toString()}`
      : "/dashboard/admin/bookings"
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={applyFilters} className="flex flex-wrap items-end gap-2">
        <AdminField id="booking-filter-q" label="Search" className="w-52">
          <Input
            id="booking-filter-q"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="PNR, phone or email"
            className="h-9"
            maxLength={80}
          />
        </AdminField>
        <AdminField id="booking-filter-status" label="Status" className="w-44">
          <NativeSelect
            id="booking-filter-status"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as BookingStatus | "")
            }
            className="w-full [&>select]:h-9"
          >
            <NativeSelectOption value="">Any status</NativeSelectOption>
            {BOOKING_STATUSES.map((value) => (
              <NativeSelectOption key={value} value={value}>
                {bookingStatusLabel[value]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </AdminField>
        <AdminField
          id="booking-filter-date"
          label="Travel date"
          className="w-40"
        >
          <Input
            id="booking-filter-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="h-9"
          />
        </AdminField>
        <Button type="submit" variant="outline" className="h-9">
          <Search /> Filter
        </Button>
        {filters.q || filters.status || filters.date ? (
          <Button
            type="button"
            variant="ghost"
            className="h-9"
            onClick={() => {
              setQ("")
              setStatus("")
              setDate("")
              router.push("/dashboard/admin/bookings")
            }}
          >
            Clear
          </Button>
        ) : null}
      </form>

      <div className="overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10">
        <Table className="min-w-[62rem]">
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">PNR</TableHead>
              <TableHead>Passenger</TableHead>
              <TableHead>Journey</TableHead>
              <TableHead>Seats</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="pr-5 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.bookings.length ? (
              data.bookings.map((booking) => (
                <TableRow key={booking.id}>
                  <TableCell className="pl-5">
                    <p className="font-mono text-sm font-semibold">
                      {booking.pnr}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateLong(booking.date)}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium">
                      {booking.user?.username ?? "Guest"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {booking.contactPhone ??
                        booking.user?.phone ??
                        "No phone"}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm font-medium">
                      {booking.from?.code ?? "?"} → {booking.to?.code ?? "?"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {booking.train?.name ?? "Removed train"}
                      {booking.route ? ` · ${booking.route.name}` : ""}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm font-semibold tabular-nums">
                      {booking.seats.length}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {[
                        ...new Set(
                          booking.seats.map((seat) => seatClassName(seat.class))
                        ),
                      ].join(", ")}
                    </p>
                  </TableCell>
                  <TableCell className="text-right">
                    <p className="font-semibold tabular-nums">
                      {formatTaka(booking.totalAmount)}
                    </p>
                    {booking.refundAmount > 0 ? (
                      <p className="text-xs text-signal">
                        −{formatTaka(booking.refundAmount)} refunded
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <StatusBadge status={booking.status} />
                      <span className="text-xs text-muted-foreground">
                        {booking.channel === "COUNTER"
                          ? "Counter sale"
                          : "Online"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="pr-5 text-right">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Open booking ${booking.pnr}`}
                      title={`Open ${booking.pnr}`}
                      onClick={() => setOpening(booking)}
                    >
                      <Eye />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="px-5 py-10 text-center text-muted-foreground"
                >
                  No bookings match these filters. Try another PNR, date or
                  status.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p>
          {data.total} booking{data.total === 1 ? "" : "s"} · {data.limit} per
          page
          {data.pages > 1 ? ` · page ${data.page} of ${data.pages}` : ""}
        </p>
        {data.pages > 1 ? (
          <div className="flex items-center gap-1">
            {data.page > 1 ? (
              <Link
                href={pageHref(data.page - 1)}
                aria-label="Previous page"
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" })
                )}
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
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" })
                )}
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

      {opening ? (
        <BookingDialog
          key={opening.id}
          booking={opening}
          open
          onOpenChange={(open) => {
            if (!open) setOpening(null)
          }}
        />
      ) : null}
    </div>
  )
}

function BookingDialog({
  booking,
  open,
  onOpenChange,
}: {
  booking: AdminBooking
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const [current, setCurrent] = useState<AdminBooking>(booking)
  const [amount, setAmount] = useState(() =>
    String(Math.max(0, booking.totalAmount - booking.refundAmount))
  )
  const [reason, setReason] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const remaining = Math.max(0, current.totalAmount - current.refundAmount)
  const refundable =
    remaining > 0 &&
    (current.status === "CONFIRMED" || current.status === "CANCELLED")
  const fareTotal = current.farePerSeat * current.seats.length

  async function refund(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError(null)
    setNotice(null)

    const refundAmount = Number(amount)
    if (!refundAmount || refundAmount <= 0) {
      setError("Enter a refund amount greater than zero.")
      setPending(false)
      return
    }
    if (refundAmount > remaining) {
      setError(`The most you can refund now is ${formatTaka(remaining)}.`)
      setPending(false)
      return
    }

    try {
      const result = await apiFetch<AdminRefundResponse>(
        `/admin/bookings/${current.id}/refund`,
        {
          method: "POST",
          json: {
            amount: refundAmount,
            ...(reason.trim() ? { reason: reason.trim() } : {}),
          },
        }
      )
      const updated = result.booking
      setCurrent((previous) => ({ ...previous, ...updated }))
      setAmount(String(Math.max(0, updated.totalAmount - updated.refundAmount)))
      setReason("")
      setNotice(
        `Refund of ${formatTaka(result.refundedAmount)} accepted` +
          (result.refundId ? ` · reference ${result.refundId}` : "") +
          ". The customer has been emailed."
      )
      router.refresh()
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "That didn't work. Try again."
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            <span className="font-mono">{current.pnr}</span>
            <StatusBadge status={current.status} />
            <Badge
              variant="outline"
              className="border-transparent bg-muted text-muted-foreground"
            >
              {current.channel === "COUNTER" ? "Counter sale" : "Online"}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            {formatDateLong(current.date)} ·{" "}
            {current.train?.name ?? "Removed train"}
            {current.train ? ` (${current.train.number})` : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <Detail label="Journey">
            {current.from ? `${current.from.name} (${current.from.code})` : "—"}{" "}
            → {current.to ? `${current.to.name} (${current.to.code})` : "—"}
          </Detail>
          <Detail label="Route">{current.route?.name ?? "—"}</Detail>
          <Detail label="Booked by">
            {current.user
              ? `${current.user.username} · ${current.user.email}`
              : "No account recorded"}
          </Detail>
          <Detail label="Contact">
            {current.contactPhone ?? current.user?.phone ?? "No phone"}
            {current.contactEmail ? ` · ${current.contactEmail}` : ""}
          </Detail>
          <Detail label="Booked at">
            {formatAdminDateTime(current.createdAt)}
          </Detail>
          <Detail label="Seats">
            {current.seats.length} passenger
            {current.seats.length === 1 ? "" : "s"}
          </Detail>
        </div>

        <div className="overflow-x-auto rounded-lg ring-1 ring-foreground/10">
          <Table className="min-w-[34rem]">
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Passenger</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Seat</TableHead>
                <TableHead className="pr-4 text-right">Boarded</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {current.seats.map((seat) => (
                <TableRow key={`${seat.coachCode}-${seat.seatNo}`}>
                  <TableCell className="pl-4">
                    <p className="font-medium">{seat.passengerName}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {seat.passengerPhone}
                    </p>
                  </TableCell>
                  <TableCell className="text-sm">
                    {seatClassName(seat.class)}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {seat.coachCode}-{seat.seatNo}
                  </TableCell>
                  <TableCell className="pr-4 text-right text-xs text-muted-foreground">
                    {seat.used ? formatAdminDateTime(seat.usedAt) : "Not yet"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="rounded-lg border border-border/70 p-4 text-sm">
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">
                Fare ({current.seats.length} × {formatTaka(current.farePerSeat)}
                )
              </dt>
              <dd className="font-semibold tabular-nums">
                {formatTaka(fareTotal)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Service charge</dt>
              <dd className="font-semibold tabular-nums">
                {formatTaka(current.serviceCharge)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-2">
              <dt className="font-medium">Total paid</dt>
              <dd className="font-signage text-base font-bold tabular-nums">
                {formatTaka(current.totalAmount)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-2">
              <dt className="text-muted-foreground">Refunded so far</dt>
              <dd className="font-semibold text-signal tabular-nums">
                {formatTaka(current.refundAmount)}
              </dd>
            </div>
          </dl>
          {current.cancelReason ? (
            <p className="mt-3 border-t border-border/70 pt-3 text-muted-foreground">
              Note: {current.cancelReason}
            </p>
          ) : null}
          {current.refundedAt ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Last refund {formatAdminDateTime(current.refundedAt)}.
            </p>
          ) : null}
        </div>

        {refundable ? (
          <form
            onSubmit={refund}
            className="flex flex-col gap-3 rounded-lg border border-border/70 p-4"
          >
            <div>
              <h3 className="font-signage font-semibold">Manual refund</h3>
              <p className="text-sm text-muted-foreground">
                Refund part or all of the remaining {formatTaka(remaining)}. The
                booking only becomes refunded when the whole total is returned.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
              <AdminField id="refund-amount" label="Amount (BDT)">
                <Input
                  id="refund-amount"
                  type="number"
                  min={0.01}
                  max={remaining}
                  step="0.01"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  className="h-9"
                  required
                />
              </AdminField>
              <AdminField
                id="refund-reason"
                label="Reason"
                hint="Optional, kept on the booking."
              >
                <Textarea
                  id="refund-reason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  rows={2}
                  maxLength={300}
                  placeholder="Goodwill, service failure, duplicate payment…"
                />
              </AdminField>
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="outline" disabled={pending}>
                {pending
                  ? "Refunding…"
                  : `Refund ${formatTaka(Number(amount) || 0)}`}
              </Button>
            </div>
          </form>
        ) : remaining <= 0 ? (
          <p className="rounded-lg border border-coach/25 bg-coach/5 px-3 py-2 text-sm text-coach">
            This booking has been fully refunded.
          </p>
        ) : (
          <p className="rounded-lg border border-dashed border-input px-3 py-2 text-sm text-muted-foreground">
            Refunds are available for confirmed or cancelled bookings with a
            paid payment.
          </p>
        )}

        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-signal/30 bg-signal/8 px-3 py-2 text-sm text-signal"
          >
            {error}
          </p>
        ) : null}
        {notice ? (
          <p
            role="status"
            className="rounded-lg border border-coach/25 bg-coach/5 px-3 py-2 text-sm text-coach"
          >
            {notice}
          </p>
        ) : null}

        <DialogFooter>
          <DialogClose render={<Button variant="outline" type="button" />}>
            Close
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Detail({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-lg bg-muted/50 px-3 py-2">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </p>
      <p className="mt-0.5">{children}</p>
    </div>
  )
}
