import { ArrowLeftRight, TrainFront } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { DownloadTicketLink } from "@/components/booking/download-ticket-link"
import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { bookingHref } from "@/lib/booking"
import { seatClassName } from "@/lib/data/classes"
import type { MyBookings } from "@/lib/dashboard"
import { serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"
import { formatTaka } from "@/lib/site"
import { formatDateLong } from "@/lib/time"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "My bookings" }

const SCOPES = [
  { value: "all", label: "All" },
  { value: "upcoming", label: "Upcoming" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled and expired" },
] as const

type Scope = (typeof SCOPES)[number]["value"]

function isScope(value: string | undefined): value is Scope {
  return SCOPES.some((scope) => scope.value === value)
}

export default async function CustomerBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string | string[] }>
}) {
  await requireRole("customer", "/dashboard/customer/bookings")
  const { scope } = await searchParams
  const active: Scope = isScope(typeof scope === "string" ? scope : undefined)
    ? (scope as Scope)
    : "all"

  let data: MyBookings
  try {
    data = await serverApiFetch<MyBookings>(`/bookings/me?scope=${active}`)
  } catch (error) {
    return (
      <ApiErrorCard
        title="Your bookings could not load"
        message={error instanceof Error ? error.message : "Try again in a minute."}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">Tickets</p>
        <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">My bookings</h1>
        <p className="max-w-2xl text-muted-foreground">
          Every paid ticket, cancelled trip and refund on your account.
        </p>
      </header>

      <nav aria-label="Filter bookings" className="flex flex-wrap gap-1.5">
        {SCOPES.map((scopeOption) => (
          <Link
            key={scopeOption.value}
            href={
              scopeOption.value === "all"
                ? "/dashboard/customer/bookings"
                : `/dashboard/customer/bookings?scope=${scopeOption.value}`
            }
            aria-current={active === scopeOption.value ? "page" : undefined}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
              active === scopeOption.value
                ? "bg-coach text-white dark:text-ink"
                : "bg-card text-muted-foreground ring-1 ring-border hover:text-foreground"
            )}
          >
            {scopeOption.label}
          </Link>
        ))}
      </nav>

      {data.bookings.length ? (
        <ul className="flex flex-col gap-3">
          {data.bookings.map((booking) => (
            <li
              key={booking.id}
              className="relative rounded-xl bg-card p-5 ring-1 ring-foreground/10 transition-shadow focus-within:ring-2 focus-within:ring-coach/50 hover:shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-coach/10 text-coach">
                    <TrainFront className="size-4.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-signage truncate text-base font-semibold">
                      {/* The link covers the whole card. */}
                      <Link
                        href={bookingHref(booking.pnr)}
                        className="outline-none after:absolute after:inset-0 after:rounded-xl"
                      >
                        {booking.train?.name ?? "Train"}
                      </Link>
                      {booking.train?.number ? (
                        <span className="ml-2 text-sm font-normal text-muted-foreground">
                          {booking.train.number}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatDateLong(booking.date)}
                      {booking.route?.name ? ` · ${booking.route.name}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {booking.channel === "COUNTER" ? (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                      Counter
                    </span>
                  ) : null}
                  <StatusBadge status={booking.status} />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium">{booking.from?.name ?? "Boarding"}</span>
                <ArrowLeftRight className="size-3.5 text-muted-foreground" />
                <span className="font-medium">{booking.to?.name ?? "Destination"}</span>
                <span className="text-muted-foreground">
                  · PNR <span className="font-mono font-semibold text-foreground">{booking.pnr}</span>
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {booking.seats.map((seat) => (
                    <span
                      key={`${seat.coachCode}-${seat.seatNo}`}
                      className="rounded-md bg-muted px-2 py-1 text-xs"
                    >
                      <span className="font-semibold">
                        {seat.coachCode}-{seat.seatNo}
                      </span>{" "}
                      · {seatClassName(seat.class)} · {seat.passengerName}
                      {seat.used ? (
                        <span className="ml-1 font-semibold text-coach">· checked in</span>
                      ) : null}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  {booking.status === "CONFIRMED" ? (
                    <DownloadTicketLink
                      pnr={booking.pnr}
                      iconOnly
                      className="relative z-10 text-muted-foreground hover:text-coach"
                    />
                  ) : null}
                  <p className="font-signage text-lg font-semibold tabular-nums">
                    {formatTaka(booking.totalAmount)}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-xl border border-dashed border-input bg-card px-6 py-12 text-center">
          <p className="font-signage text-lg font-semibold">Nothing here yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            When you book a train, the ticket and its QR code appear on this page.
          </p>
          <Link href="/#search" className="mt-4 inline-block text-sm font-semibold text-coach hover:underline">
            Search trains
          </Link>
        </div>
      )}
    </div>
  )
}
