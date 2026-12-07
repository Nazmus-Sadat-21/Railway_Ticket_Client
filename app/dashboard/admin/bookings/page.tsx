import type { Metadata } from "next"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { BookingsManager } from "@/components/dashboard/admin/bookings-manager"
import {
  BOOKING_STATUSES,
  type AdminBookingsResponse,
  type BookingStatus,
} from "@/lib/admin"
import { serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"

export const metadata: Metadata = { title: "Bookings" }

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function single(value: string | string[] | undefined) {
  return typeof value === "string" && value ? value : undefined
}

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string | string[]
    q?: string | string[]
    date?: string | string[]
    page?: string | string[]
  }>
}) {
  await requireRole("admin", "/dashboard/admin/bookings")

  const query = await searchParams
  const rawStatus = single(query.status)
  const status: BookingStatus | undefined = BOOKING_STATUSES.find(
    (value) => value === rawStatus
  )
  const q = single(query.q)?.trim().slice(0, 80) || undefined
  const rawDate = single(query.date)
  const date = rawDate && DATE_PATTERN.test(rawDate) ? rawDate : undefined
  const page = Math.max(1, Number(single(query.page)) || 1)

  const params = new URLSearchParams({ page: String(page), limit: "20" })
  if (status) params.set("status", status)
  if (q) params.set("q", q)
  if (date) params.set("date", date)

  let data: AdminBookingsResponse
  try {
    data = await serverApiFetch<AdminBookingsResponse>(
      `/admin/bookings?${params.toString()}`
    )
  } catch (error) {
    return (
      <ApiErrorCard
        title="Bookings could not load"
        message={
          error instanceof Error ? error.message : "Try again in a minute."
        }
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">
          Sales
        </p>
        <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">
          Bookings
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Search by PNR, phone or email, filter by date and status, then open a
          booking to see its passengers, payment position and refund history.
        </p>
      </header>

      <BookingsManager data={data} filters={{ status, q, date }} />
    </div>
  )
}
