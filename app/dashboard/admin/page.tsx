import { BarChart3, CalendarDays, Ticket, UserRound, Wallet } from "lucide-react"
import type { Metadata } from "next"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { StatCard } from "@/components/dashboard/stat-card"
import type { AdminDashboard } from "@/lib/dashboard"
import { serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"
import { formatTaka } from "@/lib/site"
import { addDaysIso, dhakaTodayIso, formatDateLong, formatDateShort } from "@/lib/time"

export const metadata: Metadata = { title: "Admin console" }

const BOOKING_ROWS = [
  { key: "pending", label: "Awaiting payment" },
  { key: "confirmed", label: "Confirmed" },
  { key: "cancelled", label: "Cancelled" },
  { key: "refunded", label: "Refunded" },
  { key: "expired", label: "Expired holds" },
] as const

export default async function AdminOverviewPage() {
  await requireRole("admin", "/dashboard/admin")

  let data: AdminDashboard
  try {
    data = await serverApiFetch<AdminDashboard>("/dashboard/admin")
  } catch (error) {
    return (
      <ApiErrorCard
        title="The admin console is unavailable"
        message={error instanceof Error ? error.message : "Try again in a minute."}
      />
    )
  }

  const { users, bookings, revenue, trips, occupancy, rates, revenueByDay, popularRoutes } = data
  const today = dhakaTodayIso()
  const byDate = new Map(revenueByDay.map((row) => [row.date, row]))
  const days = Array.from({ length: 14 }, (_, index) => addDaysIso(today, index - 13)).map(
    (date) => ({ ...(byDate.get(date) ?? { revenue: 0, refunds: 0, payments: 0 }), date })
  )
  const peak = Math.max(...days.map((day) => day.revenue), 1)
  const maxRouteRevenue = Math.max(...popularRoutes.map((route) => route.revenue), 1)

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">
          {formatDateLong(today)}
        </p>
        <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">
          Admin console
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Network, bookings and money across Rail Jatri. Every number updates as tickets are sold
          and refunded.
        </p>
      </header>

      <section aria-label="Key numbers" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registered passengers"
          value={users.total}
          hint={`${users.customers} passengers · ${users.operators} operators · ${users.admins} admins`}
          icon={UserRound}
        />
        <StatCard
          label="Confirmed bookings"
          value={bookings.confirmed}
          hint={`${bookings.total} bookings in total`}
          icon={Ticket}
          tone="mustard"
        />
        <StatCard
          label="Net revenue"
          value={formatTaka(revenue.net)}
          hint={`${formatTaka(revenue.gross)} collected, ${formatTaka(revenue.refunded)} refunded`}
          icon={Wallet}
          tone="signal"
        />
        <StatCard
          label="Today's occupancy"
          value={`${occupancy.percent}%`}
          hint={`${occupancy.seatsSold} of ${occupancy.capacity} seats on ${trips.today} trip(s)`}
          icon={CalendarDays}
          tone="muted"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <section aria-labelledby="revenue-heading" className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="revenue-heading" className="font-signage text-lg font-semibold">
                Revenue, last 14 days
              </h2>
              <p className="text-sm text-muted-foreground">
                {formatTaka(revenue.today)} collected today.
              </p>
            </div>
            <span className="grid size-9 place-items-center rounded-lg bg-coach/10 text-coach">
              <BarChart3 className="size-4.5" />
            </span>
          </div>

          <div className="mt-6 flex h-40 items-end gap-1.5" role="img" aria-label="Daily revenue for the last 14 days">
            {days.map((day) => {
              const height = Math.max(4, Math.round((day.revenue / peak) * 100))
              return (
                <div key={day.date} className="group flex h-full flex-1 flex-col justify-end gap-1.5">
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

        <section aria-labelledby="breakdown-heading" className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
          <h2 id="breakdown-heading" className="font-signage text-lg font-semibold">
            Accounts and bookings
          </h2>

          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Passengers</dt>
              <dd className="font-semibold tabular-nums">{users.customers}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Operators</dt>
              <dd className="font-semibold tabular-nums">{users.operators}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Suspended</dt>
              <dd className="font-semibold tabular-nums">{users.suspended}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Trips today</dt>
              <dd className="font-semibold tabular-nums">{trips.today}</dd>
            </div>
          </dl>

          <ul className="mt-5 flex flex-col gap-2 border-t border-border/70 pt-4 text-sm">
            {BOOKING_ROWS.map((row) => (
              <li key={row.key} className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">{row.label}</span>
                <span className="font-semibold tabular-nums">{bookings[row.key]}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-border/70 pt-4 text-sm">
            <div>
              <dt className="text-muted-foreground">Cancellation rate</dt>
              <dd className="font-signage text-xl font-bold tabular-nums">
                {rates.cancellationRate}%
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Refund rate</dt>
              <dd className="font-signage text-xl font-bold tabular-nums">{rates.refundRate}%</dd>
            </div>
          </dl>
        </section>
      </div>

      <section aria-labelledby="routes-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="routes-heading" className="font-signage text-lg font-semibold">
            Popular routes
          </h2>
          <p className="text-sm text-muted-foreground">
            {trips.delayedToday} delayed and {trips.cancelledToday} cancelled today
          </p>
        </div>

        {popularRoutes.length ? (
          <div className="overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10">
            <table className="w-full min-w-[36rem] border-collapse text-sm">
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
                  <tr key={route.routeId ?? `route-${index}`} className="border-b border-border/50 last:border-0">
                    <td className="px-5 py-3">
                      <p className="font-medium">{route.name ?? "Removed route"}</p>
                      <p className="text-xs text-muted-foreground">{route.nameBn}</p>
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">{route.bookings}</td>
                    <td className="px-5 py-3 text-right tabular-nums">{route.seats}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <span className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-muted sm:block">
                          <span
                            className="block h-full rounded-full bg-coach"
                            style={{ width: `${Math.round((route.revenue / maxRouteRevenue) * 100)}%` }}
                          />
                        </span>
                        <span className="font-semibold tabular-nums">{formatTaka(route.revenue)}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-input bg-card px-5 py-8 text-center text-sm text-muted-foreground">
            No confirmed bookings yet. Popular routes appear once tickets are sold.
          </p>
        )}
      </section>
    </div>
  )
}
