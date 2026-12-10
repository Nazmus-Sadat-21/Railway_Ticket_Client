import {
  ArrowLeft,
  Ban,
  CircleCheck,
  CreditCard,
  TrainFront,
} from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { DownloadTicketLink } from "@/components/booking/download-ticket-link"
import { HoldCountdown } from "@/components/booking/hold-countdown"
import { PaymentReturn, type PaymentEvent } from "@/components/booking/payment-return"
import { ReleaseHoldButton } from "@/components/booking/release-hold-button"
import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  checkoutHref,
  holdIsActive,
  retrySeatsHref,
  type BookingDetail,
} from "@/lib/booking"
import { seatClassName } from "@/lib/data/classes"
import { ServerApiError, serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"
import { formatTaka } from "@/lib/site"
import { formatDateLong } from "@/lib/time"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Booking" }

const PNR_PATTERN = /^[A-Z0-9]{4,16}$/

async function loadBooking(pnr: string) {
  const { booking } = await serverApiFetch<{ booking: BookingDetail }>(
    `/bookings/${encodeURIComponent(pnr)}`
  )
  // Read the clock after the fetch so the hold check matches what the API just returned.
  return { booking, now: Date.now() }
}

export default async function BookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ pnr: string }>
  searchParams: Promise<{ payment?: string | string[] }>
}) {
  const { pnr: rawPnr } = await params
  const { payment: rawPayment } = await searchParams
  const pnr = decodeURIComponent(rawPnr).toUpperCase()
  await requireRole(
    "customer",
    `/dashboard/customer/bookings/${encodeURIComponent(pnr)}`
  )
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
        title="This booking could not load"
        message={
          error instanceof Error ? error.message : "Try again in a minute."
        }
      />
    )
  }

  const fromStation = booking.route?.stops[0]?.station ?? null
  const toStation = booking.route?.stops[1]?.station ?? null
  const active = holdIsActive(booking, now)
  const holdLapsed = booking.status === "PENDING" && !active
  const retryHref = retrySeatsHref(booking)
  const paymentEvent = parsePaymentEvent(rawPayment)
  // While the provider's webhook is in flight, do not offer a second payment.
  const confirming =
    paymentEvent === "success" && booking.status === "PENDING" && active

  const fareTotal = booking.farePerSeat * booking.seats.length

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/dashboard/customer/bookings"
        className="inline-flex items-center gap-1.5 self-start text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> My bookings
      </Link>

      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">
          PNR <span className="font-mono">{booking.pnr}</span>
        </p>
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">
                {booking.train?.name ?? "Train booking"}
                {booking.train?.number ? (
                  <span className="ml-2 text-lg font-normal text-muted-foreground">
                    {booking.train.number}
                  </span>
                ) : null}
              </h1>
              {confirming ? (
                <Badge
                  variant="outline"
                  className="border-transparent bg-mustard/25 text-ink"
                >
                  Confirming payment
                </Badge>
              ) : (
                <StatusBadge status={holdLapsed ? "EXPIRED" : booking.status} />
              )}
            </div>
            <p className="text-muted-foreground">
              {formatDateLong(booking.date)}
              {booking.route?.name ? ` · ${booking.route.name}` : ""}
            </p>
          </div>
          {booking.status === "CONFIRMED" ? (
            <DownloadTicketLink pnr={booking.pnr} className="shrink-0" />
          ) : null}
        </div>
      </header>

      {paymentEvent ? (
        <PaymentReturn
          pnr={booking.pnr}
          event={paymentEvent}
          status={booking.status}
          paymentStatus={booking.payment?.status ?? null}
          holdExpiresAt={booking.holdExpiresAt}
          serverNow={now}
          retryHref={retryHref}
          checkoutHref={checkoutHref(booking.pnr)}
        />
      ) : null}

      {active && !confirming && booking.holdExpiresAt ? (
        <div className="flex flex-col gap-3">
          <HoldCountdown
            startedAt={booking.createdAt}
            expiresAt={booking.holdExpiresAt}
            serverNow={now}
            retryHref={retryHref}
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              href={checkoutHref(booking.pnr)}
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-11 flex-1 text-base"
              )}
            >
              <CreditCard /> Pay {formatTaka(booking.totalAmount)}
            </Link>
            <ReleaseHoldButton
              bookingId={booking.id}
              seatCount={booking.seats.length}
            />
          </div>
          <p id="pay-note" className="text-xs text-muted-foreground">
            You will finish on the payment provider&apos;s secure page. Your
            seats stay held until the timer ends.
          </p>
        </div>
      ) : confirming && booking.holdExpiresAt ? (
        <HoldCountdown
          startedAt={booking.createdAt}
          expiresAt={booking.holdExpiresAt}
          serverNow={now}
          retryHref={retryHref}
        />
      ) : booking.status === "EXPIRED" || (holdLapsed && !paymentEvent) ? (
        <Notice
          icon={<Ban className="size-5 text-muted-foreground" />}
          title="This hold ran out before payment"
          body="Nothing was charged and the seats are back on sale."
          action={
            retryHref ? (
              <Link
                href={retryHref}
                className={cn(buttonVariants(), "shrink-0")}
              >
                Choose seats again
              </Link>
            ) : null
          }
        />
      ) : booking.status === "CANCELLED" || booking.status === "REFUNDED" ? (
        <Notice
          icon={<Ban className="size-5 text-signal" />}
          title={
            booking.status === "REFUNDED"
              ? "Cancelled and refunded"
              : "This booking was cancelled"
          }
          body={
            [
              booking.cancelReason,
              booking.refundAmount
                ? `Refund: ${formatTaka(booking.refundAmount)}.`
                : null,
            ]
              .filter(Boolean)
              .join(" ") || "The seats are back on sale."
          }
          action={
            retryHref ? (
              <Link
                href={retryHref}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "shrink-0"
                )}
              >
                Book this trip again
              </Link>
            ) : null
          }
        />
      ) : booking.status === "CONFIRMED" && paymentEvent !== "success" ? (
        <Notice
          icon={<CircleCheck className="size-5 text-coach" />}
          title="Your seats are confirmed"
          body="Show this PNR and the passenger's ID on board, or keep the PDF ticket on your phone."
          action={
            <DownloadTicketLink
              pnr={booking.pnr}
              className="shrink-0"
              label="Save e-ticket"
            />
          }
        />
      ) : null}

      <section
        aria-label="Journey"
        className="rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6"
      >
        <div className="grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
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
            <p className="text-xs text-muted-foreground">{fromStation?.code}</p>
          </div>
          <TrainFront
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
            <p className="text-xs text-muted-foreground">{toStation?.code}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <section aria-labelledby="passengers-title" className="min-w-0">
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

        <section aria-labelledby="fare-title">
          <h2 id="fare-title" className="font-signage text-lg font-semibold">
            Fare
          </h2>
          <dl className="mt-3 flex flex-col gap-1.5 rounded-xl bg-card p-4 text-sm ring-1 ring-foreground/10">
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
            <div className="flex justify-between gap-2 border-t border-border/70 pt-2 text-base font-semibold">
              <dt>Total</dt>
              <dd className="font-signage tabular-nums">
                {formatTaka(booking.totalAmount)}
              </dd>
            </div>
          </dl>

          {booking.payment ? (
            <dl className="mt-3 flex flex-col gap-1.5 rounded-xl bg-muted/40 p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Payment</dt>
                <dd className="flex items-center gap-2">
                  <span className="font-medium">
                    {{ bkash: "bKash", nagad: "Nagad", mock: "Demo", sslcommerz: "SSLCommerz", stripe: "Stripe", cash: "Cash" }[booking.payment.provider] ?? booking.payment.provider}
                  </span>
                  <StatusBadge status={booking.payment.status} />
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Transaction</dt>
                <dd
                  className="max-w-[11rem] truncate font-mono text-xs"
                  title={booking.payment.transactionId}
                >
                  {booking.payment.transactionId}
                </dd>
              </div>
              {booking.payment.failureReason ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Reason</dt>
                  <dd className="max-w-[11rem] text-right text-xs text-signal">
                    {booking.payment.failureReason}
                  </dd>
                </div>
              ) : null}
            </dl>
          ) : null}
        </section>
      </div>
    </div>
  )
}

function parsePaymentEvent(
  value: string | string[] | undefined
): PaymentEvent | null {
  return value === "success" || value === "failed" || value === "cancelled"
    ? value
    : null
}

function Notice({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode
  title: string
  body: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 shrink-0">{icon}</span>
        <div>
          <p className="font-semibold">{title}</p>
          <p className="text-sm text-muted-foreground">{body}</p>
        </div>
      </div>
      {action}
    </div>
  )
}
