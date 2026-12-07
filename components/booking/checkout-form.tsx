"use client"

import {
  ArrowLeft,
  ArrowRight,
  CreditCard,
  LockKeyhole,
  ShieldCheck,
  Ticket,
  TrainFront,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { FormAlert } from "@/components/auth/form-alert"
import { HoldCountdown } from "@/components/booking/hold-countdown"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { ApiError, apiFetch } from "@/lib/api"
import {
  bookingHref,
  checkoutHref,
  type BookingDetail,
  type StartPaymentResponse,
} from "@/lib/booking"
import { seatClassName } from "@/lib/data/classes"
import { formatTaka } from "@/lib/site"
import { formatDateLong } from "@/lib/time"

/** The methods a local gateway such as SSLCommerz can show. The provider picks the final list. */
const PAYMENT_METHODS = [
  "bKash",
  "Nagad",
  "Rocket",
  "Upay",
  "Visa",
  "Mastercard",
]

/**
 * Checkout: reviews the held booking and asks the API to start a payment.
 * The provider's page and its verified webhook do the actual confirmation; this screen
 * never calls a booking "paid" on its own (see docs/PROJECT_PLAN.md, BR-05).
 */
export function CheckoutForm({
  booking,
  serverNow,
  retryHref,
}: {
  booking: BookingDetail
  serverNow: number
  retryHref: string | null
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fromStation = booking.route?.stops[0]?.station ?? null
  const toStation = booking.route?.stops[1]?.station ?? null
  const fareTotal = booking.farePerSeat * booking.seats.length
  const seatClass = booking.seats[0]?.class

  async function startPayment() {
    if (pending) return
    setPending(true)
    setError(null)

    try {
      const response = await apiFetch<StartPaymentResponse>(
        `/bookings/${booking.id}/pay`,
        { method: "POST" }
      )
      // A full navigation, not router.push: the checkout may live on another origin.
      window.location.assign(response.checkoutUrl)
    } catch (caught) {
      setPending(false)

      if (caught instanceof ApiError && caught.status === 401) {
        router.push(
          `/login?next=${encodeURIComponent(checkoutHref(booking.pnr))}`
        )
        return
      }

      // The hold expired, or the booking was already paid in another tab.
      // The booking page has the current state and the next action.
      if (caught instanceof ApiError && caught.status === 409) {
        setError(caught.message)
        router.refresh()
        return
      }

      setError(
        caught instanceof ApiError
          ? caught.message
          : "The payment could not start. Try again."
      )
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <HoldCountdown
        startedAt={booking.createdAt}
        expiresAt={booking.holdExpiresAt ?? booking.createdAt}
        serverNow={serverNow}
        retryHref={retryHref}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <section
            aria-labelledby="journey-title"
            className="rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2
                  id="journey-title"
                  className="font-signage text-lg font-semibold"
                >
                  Your journey
                </h2>
                <p className="text-sm text-muted-foreground">
                  {formatDateLong(booking.date)}
                  {booking.route?.name ? ` · ${booking.route.name}` : ""}
                </p>
              </div>
              <span className="grid size-10 place-items-center rounded-lg bg-coach/10 text-coach">
                <TrainFront className="size-5" />
              </span>
            </div>

            <div className="mt-5 grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
              <div>
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  From
                </p>
                <p className="font-signage text-3xl leading-none font-semibold tabular-nums">
                  {booking.from?.departureTime ?? "--:--"}
                </p>
                <p className="mt-2 font-medium">
                  {fromStation?.name ?? "Boarding station"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {fromStation?.code}
                </p>
              </div>
              <ArrowRight
                aria-hidden
                className="hidden size-5 text-coach sm:block"
              />
              <div className="sm:text-right">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  To
                </p>
                <p className="font-signage text-3xl leading-none font-semibold tabular-nums">
                  {booking.to?.arrivalTime ?? "--:--"}
                </p>
                <p className="mt-2 font-medium">
                  {toStation?.name ?? "Destination"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {toStation?.code}
                </p>
              </div>
            </div>

            <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border/70 pt-4 text-sm">
              <Ticket className="size-4 text-coach" />
              <span className="font-medium">
                {booking.train?.name ?? "Train booking"}
              </span>
              {booking.train?.number ? (
                <span className="text-muted-foreground">
                  · {booking.train.number}
                </span>
              ) : null}
              {seatClass ? (
                <span className="text-muted-foreground">
                  · {seatClassName(seatClass)}
                </span>
              ) : null}
              <span className="font-mono text-muted-foreground">
                · PNR {booking.pnr}
              </span>
            </p>
          </section>

          <section aria-labelledby="passengers-title">
            <h2
              id="passengers-title"
              className="font-signage text-lg font-semibold"
            >
              Passengers
            </h2>
            <div className="mt-3 overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground uppercase">
                  <tr className="border-b border-border/70">
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Seat
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Class
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Name
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Mobile
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {booking.seats.map((seat) => (
                    <tr
                      key={`${seat.coachCode}-${seat.seatNo}`}
                      className="border-b border-border/50 last:border-0"
                    >
                      <td className="px-4 py-3 font-mono font-semibold whitespace-nowrap">
                        {seat.coachCode}-{seat.seatNo}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {seatClassName(seat.class)}
                      </td>
                      <td className="px-4 py-3">{seat.passengerName}</td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        {seat.passengerPhone}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section
            aria-labelledby="payment-title"
            className="rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6"
          >
            <h2
              id="payment-title"
              className="font-signage text-lg font-semibold"
            >
              Payment
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              You will finish on the payment provider&apos;s secure page. The
              methods below depend on the provider.
            </p>

            <ul
              className="mt-4 flex flex-wrap gap-1.5"
              aria-label="Payment methods"
            >
              {PAYMENT_METHODS.map((method) => (
                <li
                  key={method}
                  className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
                >
                  {method}
                </li>
              ))}
            </ul>

            <ul className="mt-5 flex flex-col gap-2.5 border-t border-border/70 pt-4 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-coach" />
                Rail Jatri never asks for your card number or wallet PIN. The
                provider handles them.
              </li>
              <li className="flex items-start gap-2">
                <LockKeyhole className="mt-0.5 size-4 shrink-0 text-coach" />
                Your booking is confirmed only after the provider&apos;s
                verified payment notification reaches our server.
              </li>
              <li className="flex items-start gap-2">
                <CreditCard className="mt-0.5 size-4 shrink-0 text-coach" />
                Do not close the payment page until it returns you to Rail
                Jatri.
              </li>
            </ul>
          </section>
        </div>

        <aside
          aria-labelledby="summary-title"
          className="flex h-fit flex-col gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10 lg:sticky lg:top-24"
        >
          <div>
            <h2
              id="summary-title"
              className="font-signage text-lg font-semibold"
            >
              Payment summary
            </h2>
            <p className="text-sm text-muted-foreground">
              {booking.seats.length} seat
              {booking.seats.length === 1 ? "" : "s"}
              {seatClass ? ` · ${seatClassName(seatClass)}` : ""}
            </p>
          </div>

          <dl className="flex flex-col gap-1.5 border-t border-border/70 pt-3 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">
                {formatTaka(booking.farePerSeat)} × {booking.seats.length}
              </dt>
              <dd className="tabular-nums">{formatTaka(fareTotal)}</dd>
            </div>
            {booking.serviceCharge ? (
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Service charge</dt>
                <dd className="tabular-nums">
                  {formatTaka(booking.serviceCharge)}
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-2 pt-1 text-base font-semibold">
              <dt>To pay</dt>
              <dd className="font-signage tabular-nums">
                {formatTaka(booking.totalAmount)}
              </dd>
            </div>
          </dl>

          <FormAlert message={error} />

          <Button
            size="lg"
            onClick={startPayment}
            disabled={pending}
            className="h-11 w-full text-base"
          >
            {pending ? (
              <>
                <Spinner /> Starting payment…
              </>
            ) : (
              <>
                <CreditCard /> Pay {formatTaka(booking.totalAmount)}
              </>
            )}
          </Button>

          <p className="text-xs text-muted-foreground">
            The service charge is not refundable. If the hold runs out before
            payment finishes, the seats go back on sale and nothing is charged.
          </p>

          <Link
            href={bookingHref(booking.pnr)}
            className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-coach hover:underline"
          >
            <ArrowLeft className="size-4" /> Back to booking
          </Link>
        </aside>
      </div>
    </div>
  )
}
