import {
  ArrowRight,
  CalendarCheck2,
  CircleCheckBig,
  Ticket,
  Undo2,
  Wallet,
} from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { StatCard } from "@/components/dashboard/stat-card"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { buttonVariants } from "@/components/ui/button"
import { bookingHref } from "@/lib/booking"
import type { CustomerDashboard } from "@/lib/dashboard"
import { serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"
import { formatTaka } from "@/lib/site"
import { formatDateLong } from "@/lib/time"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "My dashboard" }

export default async function CustomerOverviewPage() {
  const session = await requireRole("customer", "/dashboard/customer")

  let data: CustomerDashboard
  try {
    data = await serverApiFetch<CustomerDashboard>("/dashboard/customer")
  } catch (error) {
    return (
      <ApiErrorCard
        title="Your dashboard is unavailable"
        message={error instanceof Error ? error.message : "Try again in a minute."}
      />
    )
  }

  const { stats, nextTrip, recentBookings } = data

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">Your travel</p>
        <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">
          Welcome back, {session.username}
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Everything you have booked, paid and refunded, in one place.
        </p>
      </header>

      <section
        aria-label="Your travel at a glance"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Upcoming journeys"
          value={stats.upcoming}
          hint={stats.pending ? `${stats.pending} booking awaiting payment` : "Paid and confirmed"}
          icon={CalendarCheck2}
        />
        <StatCard
          label="Completed journeys"
          value={stats.completed}
          hint="Trips you have already taken"
          icon={CircleCheckBig}
          tone="muted"
        />
        <StatCard
          label="Spent on tickets"
          value={formatTaka(stats.netSpent)}
          hint={`${formatTaka(stats.grossSpent)} paid, ${formatTaka(stats.refundedAmount)} refunded`}
          icon={Wallet}
        />
        <StatCard
          label="Refunds received"
          value={formatTaka(stats.refundedAmount)}
          hint={stats.refunded ? `${stats.refunded} refunded booking(s)` : "No refunds yet"}
          icon={Undo2}
          tone="signal"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
        <section aria-labelledby="next-trip-heading" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 id="next-trip-heading" className="font-signage text-lg font-semibold">
              Next journey
            </h2>
            <Link
              href="/dashboard/customer/bookings"
              className="inline-flex items-center gap-1 text-sm font-semibold text-coach hover:underline"
            >
              All bookings <ArrowRight className="size-3.5" />
            </Link>
          </div>

          {nextTrip ? (
            <div className="relative overflow-hidden rounded-xl bg-coach p-6 text-white shadow-sm dark:bg-coach-deep">
              <span aria-hidden className="livery-stripe absolute inset-x-0 top-0 h-1.5" />
              <p className="text-xs font-semibold tracking-[0.16em] text-white/70 uppercase">
                {formatDateLong(nextTrip.date)}
              </p>
              <p className="font-signage mt-2 text-2xl font-bold">
                {nextTrip.train?.name ?? "Your train"}
                {nextTrip.train?.number ? (
                  <span className="ml-2 text-base font-medium text-white/70">
                    {nextTrip.train.number}
                  </span>
                ) : null}
              </p>
              <p className="mt-1 text-sm text-white/70">{nextTrip.route?.name}</p>

              <div className="mt-5 flex flex-wrap items-center gap-2 text-sm font-medium">
                <span>{nextTrip.from?.name ?? "Boarding"}</span>
                <ArrowRight className="size-4 text-mustard" />
                <span>{nextTrip.to?.name ?? "Destination"}</span>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {nextTrip.seats.map((seat) => (
                  <span
                    key={`${seat.coachCode}-${seat.seatNo}`}
                    className="rounded-md bg-white/12 px-2 py-1 text-xs font-medium text-white"
                  >
                    {seat.coachCode}-{seat.seatNo} · {seat.passengerName}
                  </span>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4">
                <p className="text-sm text-white/75">
                  PNR <span className="font-mono font-semibold text-white">{nextTrip.pnr}</span>
                </p>
                <Link
                  href={bookingHref(nextTrip.pnr)}
                  className={cn(
                    buttonVariants({ size: "sm" }),
                    "bg-mustard text-ink hover:bg-mustard/90"
                  )}
                >
                  <Ticket className="size-4" />
                  Open ticket
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-input bg-card p-6">
              <span className="grid size-10 place-items-center rounded-full bg-coach/10 text-coach">
                <Ticket className="size-5" />
              </span>
              <div>
                <p className="font-signage text-lg font-semibold">No journey booked yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Search a route, pick a seat on the coach map and your e-ticket will appear here.
                </p>
              </div>
              <Link href="/#search" className={cn(buttonVariants({ size: "lg" }), "mt-1")}>
                Find a train
              </Link>
            </div>
          )}
        </section>

        <section aria-labelledby="recent-bookings-heading" className="flex flex-col gap-3">
          <h2 id="recent-bookings-heading" className="font-signage text-lg font-semibold">
            Recent bookings
          </h2>

          {recentBookings.length ? (
            <ul className="divide-y divide-border/70 overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
              {recentBookings.map((booking) => (
                <li
                  key={booking.id}
                  className="relative flex items-center gap-3 px-4 py-3.5 transition-colors focus-within:bg-muted/50 hover:bg-muted/40"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      <Link
                        href={bookingHref(booking.pnr)}
                        className="outline-none after:absolute after:inset-0"
                      >
                        {booking.train?.name ?? "Train"}
                      </Link>{" "}
                      <span className="font-normal text-muted-foreground">
                        {booking.from?.code}
                        {booking.from && booking.to ? " → " : null}
                        {booking.to?.code}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatDateLong(booking.date)} · {booking.seatCount} seat
                      {booking.seatCount === 1 ? "" : "s"} · {formatTaka(booking.totalAmount)}
                    </p>
                  </div>
                  <StatusBadge status={booking.status} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-xl border border-dashed border-input bg-card px-5 py-8 text-center">
              <p className="text-sm text-muted-foreground">
                Your first booking will show up here once you pay.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
