import {
  BarChart3,
  CalendarDays,
  Percent,
  TicketCheck,
  TrendingUp,
  UserRound,
  Wallet,
} from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { StatCard } from "@/components/dashboard/stat-card"
import { ReportsExport } from "@/components/dashboard/admin/reports-export"
import type { AdminDashboard } from "@/lib/dashboard"
import { serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"
import { formatTaka } from "@/lib/site"
import {
  addDaysIso,
  dhakaTodayIso,
  formatDateLong,
  formatDateShort,
} from "@/lib/time"

export const metadata: Metadata = { title: "Reports" }

const BOOKING_ROWS = [
  {
    key: "pending",
    label: "Awaiting payment",
    href: "/dashboard/admin/bookings?status=PENDING",
  },
  {
    key: "confirmed",
    label: "Confirmed",
    href: "/dashboard/admin/bookings?status=CONFIRMED",
  },
  {
    key: "cancelled",
    label: "Cancelled",
    href: "/dashboard/admin/bookings?status=CANCELLED",
  },
  {
    key: "refunded",
    label: "Refunded",
    href: "/dashboard/admin/bookings?status=REFUNDED",
  },
  {
    key: "expired",
    label: "Expired holds",
    href: "/dashboard/admin/bookings?status=EXPIRED",
  },
] as const

export default async function AdminReportsPage() {
  await requireRole("admin", "/dashboard/admin/reports")

  let data: AdminDashboard
  try {
    data = await serverApiFetch<AdminDashboard>("/dashboard/admin")
  } catch (error) {
    return (
      <ApiErrorCard
        title="Reports could not load"
        message={
          error instanceof Error ? error.message : "Try again in a minute."
        }
      />
    )
  }

  const {
    users,
    bookings,
    revenue,
    trips,
    occupancy,
    rates,
    revenueByDay,
    popularRoutes,
  } = data
  const today = dhakaTodayIso()
  const byDate = new Map(revenueByDay.map((row) => [row.date, row]))
  const days = Array.from({ length: 14 }, (_, index) =>
    addDaysIso(today, index - 13)
  ).map((date) => ({
    ...(byDate.get(date) ?? { revenue: 0, refunds: 0, payments: 0 }),
    date,
  }))
  const peak = Math.max(...days.map((day) => day.revenue), 1)
  const maxRouteRevenue = Math.max(
    ...popularRoutes.map((route) => route.revenue),
    1
  )

  const lastWeek = days.slice(0, 7)
  const thisWeek = days.slice(7)
  const sum = (rows: typeof days, key: "revenue" | "refunds" | "payments") =>
    rows.reduce((total, row) => total + row[key], 0)

  const previousRevenue = sum(lastWeek, "revenue")
  const currentRevenue = sum(thisWeek, "revenue")
  const revenueChange = previousRevenue
    ? Math.round(
        ((currentRevenue - previousRevenue) / previousRevenue) * 1000
      ) / 10
    : null

  const bookingTotal = Math.max(bookings.total, 1)
  const userTotal = Math.max(users.total, 1)

  return (
    <div className="flex flex-col gap-7">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">
            {formatDateLong(today)}
          </p>
          <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">
            Reports
          </h1>
          <p className="max-w-2xl text-muted-foreground">
            Sales, refunds, occupancy and route performance across the network.
            Revenue is counted in Bangladesh time and updates as payments
            settle.
          </p>
        </div>
        <ReportsExport days={days} routes={popularRoutes} />
      </header>

      <section
        aria-label="Revenue summary"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Gross revenue"
          value={formatTaka(revenue.gross)}
          hint={`${formatTaka(revenue.today)} collected today`}
          icon={Wallet}
          tone="signal"
        />
        <StatCard
          label="Net revenue"
          value={formatTaka(revenue.net)}
          hint={`${formatTaka(revenue.refunded)} refunded in total`}
          icon={TrendingUp}
          tone="mustard"
        />
        <StatCard
          label="Confirmed bookings"
          value={bookings.confirmed}
          hint={`${bookings.total} bookings across every status`}
          icon={TicketCheck}
        />
        <StatCard
          label="Today's occupancy"
          value={`${occupancy.percent}%`}
          hint={`${occupancy.seatsSold} of ${occupancy.capacity} seats on ${trips.today} trip(s)`}
          icon={CalendarDays}
          tone="muted"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section
          aria-labelledby="revenue-chart-heading"
          className="rounded-xl bg-card p-5 ring-1 ring-foreground/10"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="revenue-chart-heading"
                className="font-signage text-lg font-semibold"
              >
                Revenue, last 14 days
              </h2>
              <p className="text-sm text-muted-foreground">
                {formatTaka(currentRevenue)} in the last 7 days
                {revenueChange !== null ? (
                  <>
                    {" · "}
                    <span
                      className={
                        revenueChange >= 0 ? "text-coach" : "text-signal"
                      }
                    >
                      {revenueChange >= 0 ? "+" : ""}
                      {revenueChange}% vs the week before
                    </span>
                  </>
                ) : null}
              </p>
            </div>
            <span className="grid size-9 place-items-center rounded-lg bg-coach/10 text-coach">
              <BarChart3 className="size-4.5" />
            </span>
          </div>

          <div
            className="mt-6 flex h-48 items-end gap-1.5"
            role="img"
            aria-label="Daily revenue for the last 14 days"
          >
            {days.map((day) => {
              const height = Math.max(4, Math.round((day.revenue / peak) * 100))
              return (
                <div
                  key={day.date}
                  className="group flex h-full flex-1 flex-col justify-end gap-1.5"
                >
                  <span
                    title={`${formatDateShort(day.date)}: ${formatTaka(day.revenue)}`}
                    className="block w-full rounded-t bg-coach/80 transition-colors group-hover:bg-coach"
                    style={{ height: `${height}%` }}
                  />
                </div>
              )
            })}
          </div>
          <div className="mt-2 flex justify-between text-xs text-muted-foreground">
            <span>{formatDateShort(days[0].date)}</span>
            <span>Today</span>
          </div>
        </section>

        <section
          aria-labelledby="week-heading"
          className="rounded-xl bg-card p-5 ring-1 ring-foreground/10"
        >
          <h2 id="week-heading" className="font-signage text-lg font-semibold">
            Week on week
          </h2>
          <p className="text-sm text-muted-foreground">
            The last seven days compared with the seven before.
          </p>

          <dl className="mt-4 flex flex-col gap-3 text-sm">
            <div className="grid grid-cols-[1fr_auto_auto] items-center gap-3 border-b border-border/60 pb-2">
              <dt className="text-muted-foreground">Measure</dt>
              <dd className="text-right text-xs font-medium tracking-wide text-muted-foreground uppercase">
                This week
              </dd>
              <dd className="text-right text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Before
              </dd>
            </div>
            {[
              { label: "Collected", key: "revenue" as const },
              { label: "Refunded", key: "refunds" as const },
              { label: "Payments", key: "payments" as const },
            ].map((row) => (
              <div
                key={row.key}
                className="grid grid-cols-[1fr_auto_auto] items-center gap-3 text-sm"
              >
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd className="text-right font-semibold tabular-nums">
                  {row.key === "payments"
                    ? sum(thisWeek, row.key)
                    : formatTaka(sum(thisWeek, row.key))}
                </dd>
                <dd className="text-right text-muted-foreground tabular-nums">
                  {row.key === "payments"
                    ? sum(lastWeek, row.key)
                    : formatTaka(sum(lastWeek, row.key))}
                </dd>
              </div>
            ))}
          </dl>

          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-border/70 pt-4 text-sm">
            <div>
              <dt className="text-muted-foreground">Cancellation rate</dt>
              <dd className="font-signage text-xl font-bold tabular-nums">
                {rates.cancellationRate}%
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Refund rate</dt>
              <dd className="font-signage text-xl font-bold tabular-nums">
                {rates.refundRate}%
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="bookings-heading"
          className="rounded-xl bg-card p-5 ring-1 ring-foreground/10"
        >
          <h2
            id="bookings-heading"
            className="font-signage text-lg font-semibold"
          >
            Booking mix
          </h2>
          <p className="text-sm text-muted-foreground">
            {bookings.total} booking{bookings.total === 1 ? "" : "s"} by current
            status. Open a row in the bookings list.
          </p>

          <ul className="mt-4 flex flex-col gap-3">
            {BOOKING_ROWS.map((row) => {
              const value = bookings[row.key]
              const percent = Math.round((value / bookingTotal) * 100)
              return (
                <li key={row.key}>
                  <Link
                    href={row.href}
                    className="group flex flex-col gap-1.5 rounded-lg p-1 transition-colors hover:bg-muted/60"
                  >
                    <span className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-medium group-hover:text-coach">
                        {row.label}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {value} · {percent}%
                      </span>
                    </span>
                    <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full bg-coach"
                        style={{ width: `${percent}%` }}
                      />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>

        <section
          aria-labelledby="accounts-heading"
          className="rounded-xl bg-card p-5 ring-1 ring-foreground/10"
        >
          <h2
            id="accounts-heading"
            className="font-signage text-lg font-semibold"
          >
            Accounts
          </h2>
          <p className="text-sm text-muted-foreground">
            {users.total} registered account{users.total === 1 ? "" : "s"},{" "}
            {users.suspended} suspended.
          </p>

          <ul className="mt-4 flex flex-col gap-3">
            {[
              { label: "Passengers", value: users.customers },
              { label: "Station operators", value: users.operators },
              { label: "Administrators", value: users.admins },
            ].map((row) => {
              const percent = Math.round((row.value / userTotal) * 100)
              return (
                <li key={row.label} className="flex flex-col gap-1.5">
                  <span className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium">{row.label}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {row.value} · {percent}%
                    </span>
                  </span>
                  <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
                    <span
                      className="block h-full rounded-full bg-mustard"
                      style={{ width: `${percent}%` }}
                    />
                  </span>
                </li>
              )
            })}
          </ul>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/70 pt-4 text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <UserRound className="size-4" /> Suspended accounts
            </span>
            <span className="font-semibold tabular-nums">
              {users.suspended}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <Percent className="size-4" /> Delayed today
            </span>
            <span className="font-semibold tabular-nums">
              {trips.delayedToday}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <CalendarDays className="size-4" /> Cancelled today
            </span>
            <span className="font-semibold tabular-nums">
              {trips.cancelledToday}
            </span>
          </div>
        </section>
      </div>

      <section aria-labelledby="daily-heading" className="flex flex-col gap-3">
        <h2 id="daily-heading" className="font-signage text-lg font-semibold">
          Daily revenue
        </h2>
        <div className="overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10">
          <table className="w-full min-w-[34rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border/70 text-left text-xs tracking-wide text-muted-foreground uppercase">
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 text-right font-medium">Payments</th>
                <th className="px-5 py-3 text-right font-medium">Collected</th>
                <th className="px-5 py-3 text-right font-medium">Refunded</th>
                <th className="px-5 py-3 text-right font-medium">Net</th>
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr
                  key={day.date}
                  className="border-b border-border/50 last:border-0"
                >
                  <td className="px-5 py-2.5">{formatDateLong(day.date)}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums">
                    {day.payments}
                  </td>
                  <td className="px-5 py-2.5 text-right tabular-nums">
                    {formatTaka(day.revenue)}
                  </td>
                  <td className="px-5 py-2.5 text-right text-signal tabular-nums">
                    {day.refunds ? formatTaka(day.refunds) : "—"}
                  </td>
                  <td className="px-5 py-2.5 text-right font-semibold tabular-nums">
                    {formatTaka(day.revenue - day.refunds)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border/70 bg-muted/40 text-sm">
                <td className="px-5 py-3 font-semibold">14-day total</td>
                <td className="px-5 py-3 text-right font-semibold tabular-nums">
                  {sum(days, "payments")}
                </td>
                <td className="px-5 py-3 text-right font-semibold tabular-nums">
                  {formatTaka(sum(days, "revenue"))}
                </td>
                <td className="px-5 py-3 text-right font-semibold tabular-nums">
                  {formatTaka(sum(days, "refunds"))}
                </td>
                <td className="px-5 py-3 text-right font-semibold tabular-nums">
                  {formatTaka(sum(days, "revenue") - sum(days, "refunds"))}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section aria-labelledby="routes-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="routes-heading"
            className="font-signage text-lg font-semibold"
          >
            Route performance
          </h2>
          <p className="text-sm text-muted-foreground">
            Confirmed bookings only.
          </p>
        </div>

        {popularRoutes.length ? (
          <div className="overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10">
            <table className="w-full min-w-[38rem] border-collapse text-sm">
              <thead>
                <tr className="border-b border-border/70 text-left text-xs tracking-wide text-muted-foreground uppercase">
                  <th className="px-5 py-3 font-medium">Route</th>
                  <th className="px-5 py-3 text-right font-medium">Bookings</th>
                  <th className="px-5 py-3 text-right font-medium">Seats</th>
                  <th className="px-5 py-3 text-right font-medium">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {popularRoutes.map((route, index) => (
                  <tr
                    key={route.routeId ?? `route-${index}`}
                    className="border-b border-border/50 last:border-0"
                  >
                    <td className="px-5 py-3">
                      <p className="font-medium">
                        {route.name ?? "Removed route"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {route.nameBn}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">
                      {route.bookings}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">
                      {route.seats}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <span className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-muted sm:block">
                          <span
                            className="block h-full rounded-full bg-coach"
                            style={{
                              width: `${Math.round((route.revenue / maxRouteRevenue) * 100)}%`,
                            }}
                          />
                        </span>
                        <span className="font-semibold tabular-nums">
                          {formatTaka(route.revenue)}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-input bg-card px-5 py-8 text-center text-sm text-muted-foreground">
            No confirmed bookings yet. Route performance appears once tickets
            are sold.
          </p>
        )}
      </section>
    </div>
  )
}
