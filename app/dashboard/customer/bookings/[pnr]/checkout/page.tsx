import { ArrowLeft, LockKeyhole } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"

import { CheckoutForm } from "@/components/booking/checkout-form"
import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import {
  bookingHref,
  checkoutHref,
  holdIsActive,
  retrySeatsHref,
  type BookingDetail,
} from "@/lib/booking"
import { seatClassName } from "@/lib/data/classes"
import { ServerApiError, serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"
import { formatDateLong } from "@/lib/time"

export const metadata: Metadata = { title: "Checkout" }

const PNR_PATTERN = /^[A-Z0-9]{4,16}$/

async function loadBooking(pnr: string) {
  const { booking } = await serverApiFetch<{ booking: BookingDetail }>(
    `/bookings/${encodeURIComponent(pnr)}`
  )
  // Read the clock after the fetch so the hold check matches what the API just returned.
  return { booking, now: Date.now() }
}

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ pnr: string }>
}) {
  const { pnr: rawPnr } = await params
  const pnr = decodeURIComponent(rawPnr).toUpperCase()
  await requireRole("customer", checkoutHref(pnr))
  if (!PNR_PATTERN.test(pnr)) notFound()

  let booking: BookingDetail
  let now: number
  try {
    ;({ booking, now } = await loadBooking(pnr))
  } catch (error) {
    if (
      error instanceof ServerApiError &&
      (error.status === 404 || error.status === 403)
    )
      notFound()
    return (
      <ApiErrorCard
        title="Checkout could not load"
        message={
          error instanceof Error ? error.message : "Try again in a minute."
        }
      />
    )
  }

  // Only a live hold can be paid. Everything else belongs on the booking page,
  // which explains what happened and what to do next.
  if (booking.status !== "PENDING" || !holdIsActive(booking, now)) {
    redirect(bookingHref(booking.pnr))
  }

  const fromStation = booking.route?.stops[0]?.station ?? null
  const toStation = booking.route?.stops[1]?.station ?? null
  const retryHref = retrySeatsHref(booking)

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={bookingHref(booking.pnr)}
        className="inline-flex items-center gap-1.5 self-start text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to booking
      </Link>

      <header className="flex flex-col gap-1.5">
        <p className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.16em] text-coach uppercase">
          <LockKeyhole className="size-3.5" /> Secure checkout
        </p>
        <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">
          Pay for your seats
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          {booking.train?.name ?? "Your train"} · {formatDateLong(booking.date)}
          {fromStation && toStation
            ? ` · ${fromStation.name} to ${toStation.name}`
            : ""}
          {booking.seats[0]?.class
            ? ` · ${seatClassName(booking.seats[0].class)}`
            : ""}
        </p>
      </header>

      <CheckoutForm booking={booking} serverNow={now} retryHref={retryHref} />
    </div>
  )
}
