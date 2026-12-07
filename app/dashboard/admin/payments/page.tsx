import type { Metadata } from "next"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { PaymentsManager } from "@/components/dashboard/admin/payments-manager"
import {
  PAYMENT_STATUSES,
  type AdminPaymentsResponse,
  type PaymentStatus,
} from "@/lib/admin"
import { serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"

export const metadata: Metadata = { title: "Payments" }

function single(value: string | string[] | undefined) {
  return typeof value === "string" && value ? value : undefined
}

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string | string[]
    page?: string | string[]
  }>
}) {
  await requireRole("admin", "/dashboard/admin/payments")

  const query = await searchParams
  const rawStatus = single(query.status)
  const status: PaymentStatus | undefined = PAYMENT_STATUSES.find(
    (value) => value === rawStatus
  )
  const page = Math.max(1, Number(single(query.page)) || 1)

  const params = new URLSearchParams({ page: String(page), limit: "25" })
  if (status) params.set("status", status)

  let data: AdminPaymentsResponse
  try {
    data = await serverApiFetch<AdminPaymentsResponse>(
      `/admin/payments?${params.toString()}`
    )
  } catch (error) {
    return (
      <ApiErrorCard
        title="Payments could not load"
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
          Money
        </p>
        <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">
          Payments
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Every gateway attempt and counter cash sale, newest first. Open a PNR
          to see the booking behind a payment.
        </p>
      </header>

      <PaymentsManager data={data} filters={{ status }} />
    </div>
  )
}
