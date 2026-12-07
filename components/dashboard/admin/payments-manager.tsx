"use client"

import { ChevronLeft, ChevronRight, Search } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { AdminField } from "@/components/dashboard/admin/admin-field"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  PAYMENT_STATUSES,
  formatAdminDateTime,
  paymentProviderLabel,
  paymentStatusLabel,
  type AdminPaymentsResponse,
  type PaymentStatus,
} from "@/lib/admin"
import { formatTaka } from "@/lib/site"
import { cn } from "@/lib/utils"

type Filters = { status?: PaymentStatus }

export function PaymentsManager({
  data,
  filters,
}: {
  data: AdminPaymentsResponse
  filters: Filters
}) {
  const router = useRouter()
  const [status, setStatus] = useState(filters.status ?? "")

  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    router.push(
      status
        ? `/dashboard/admin/payments?status=${status}`
        : "/dashboard/admin/payments"
    )
  }

  function pageHref(page: number) {
    const params = new URLSearchParams()
    if (filters.status) params.set("status", filters.status)
    if (page > 1) params.set("page", String(page))
    return params.size
      ? `/dashboard/admin/payments?${params.toString()}`
      : "/dashboard/admin/payments"
  }

  const settled = data.payments.filter(
    (payment) => payment.status === "PAID" || payment.status === "REFUNDED"
  )
  const pageCollected = settled.reduce(
    (sum, payment) => sum + payment.amount,
    0
  )
  const pageRefunded = settled.reduce(
    (sum, payment) => sum + payment.refundAmount,
    0
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <form
          onSubmit={applyFilters}
          className="flex flex-wrap items-end gap-2"
        >
          <AdminField
            id="payment-filter-status"
            label="Status"
            className="w-44"
          >
            <NativeSelect
              id="payment-filter-status"
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as PaymentStatus | "")
              }
              className="w-full [&>select]:h-9"
            >
              <NativeSelectOption value="">Any status</NativeSelectOption>
              {PAYMENT_STATUSES.map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {paymentStatusLabel[value]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </AdminField>
          <Button type="submit" variant="outline" className="h-9">
            <Search /> Filter
          </Button>
          {filters.status ? (
            <Button
              type="button"
              variant="ghost"
              className="h-9"
              onClick={() => {
                setStatus("")
                router.push("/dashboard/admin/payments")
              }}
            >
              Clear
            </Button>
          ) : null}
        </form>

        <p className="text-sm text-muted-foreground">
          This page:{" "}
          <span className="font-semibold text-foreground">
            {formatTaka(pageCollected)}
          </span>{" "}
          collected ·{" "}
          <span className="font-semibold text-foreground">
            {formatTaka(pageRefunded)}
          </span>{" "}
          refunded
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10">
        <Table className="min-w-[58rem]">
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">When</TableHead>
              <TableHead>PNR</TableHead>
              <TableHead>Payer</TableHead>
              <TableHead>Provider</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="pr-5">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.payments.length ? (
              data.payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell className="pl-5 text-sm text-muted-foreground">
                    {formatAdminDateTime(payment.createdAt)}
                  </TableCell>
                  <TableCell>
                    {payment.pnr ? (
                      <Link
                        href={`/dashboard/admin/bookings?q=${encodeURIComponent(payment.pnr)}`}
                        className="font-mono text-sm font-semibold text-coach underline-offset-4 hover:underline"
                      >
                        {payment.pnr}
                      </Link>
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        No PNR
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium">
                      {payment.user?.username ?? "System"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {payment.user?.email ?? "No account"}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm">
                      {paymentProviderLabel[payment.provider] ??
                        payment.provider}
                    </p>
                    <p
                      className="max-w-48 truncate font-mono text-xs text-muted-foreground"
                      title={payment.transactionId}
                    >
                      {payment.transactionId}
                    </p>
                  </TableCell>
                  <TableCell className="text-right">
                    <p className="font-semibold tabular-nums">
                      {formatTaka(payment.amount)}
                    </p>
                    {payment.refundAmount > 0 ? (
                      <p className="text-xs text-signal">
                        −{formatTaka(payment.refundAmount)} refunded
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="pr-5">
                    <StatusBadge status={payment.status} />
                    {payment.status === "FAILED" && payment.failureReason ? (
                      <p className="mt-1 max-w-56 text-xs text-signal">
                        {payment.failureReason}
                      </p>
                    ) : payment.refundedAt ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Refunded {formatAdminDateTime(payment.refundedAt)}
                      </p>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="px-5 py-10 text-center text-muted-foreground"
                >
                  No payments match this filter. Try another status.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p>
          {data.total} payment{data.total === 1 ? "" : "s"} · {data.limit} per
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
    </div>
  )
}
